import { expect, request as pwRequest, test } from "@playwright/test";

/** Stamps, signatures (including each class teacher's) and designs can be uploaded and removed. */
const base = "http://localhost:3000";
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

test("principal uploads stamps, signatures, class teacher signs and designs; a teacher cannot", async () => {
  const login = async (email: string) => {
    const c = await pwRequest.newContext({ baseURL: base });
    expect(
      (await c.post("/api/auth/login", { data: { email, password: "ChangeMe#2026" } })).status(),
    ).toBe(200);
    return c;
  };
  const principal = await login("principal@demo.test");
  const teacher = await login("teacher@demo.test");
  const put = (c: typeof principal, slot: string, data = PNG) =>
    c.put("/api/school/branding", { data: { slot, data } });

  for (const slot of [
    "school-stamp",
    "accountant-sign",
    "librarian-stamp",
    "other-stamp",
    "tpl-report-card",
    "tpl-letterhead",
  ])
    expect((await put(principal, slot)).status(), slot).toBe(200);

  const classes = await (await principal.get("/api/classes")).json();
  const sec = (classes.items ?? classes)[0].sections[0].id;
  expect((await put(principal, `class-sign-${sec}`)).status()).toBe(200);
  expect((await put(principal, "class-sign-doesnotexist1")).status()).toBe(404);
  expect((await put(principal, "not-a-slot")).status()).toBe(422);
  expect((await put(teacher, "school-stamp")).status()).toBe(403);

  const files = (await (await principal.get("/api/school/branding?extras=1")).json()).files;
  expect(Object.keys(files)).toEqual(
    expect.arrayContaining([
      "school-stamp",
      "accountant-sign",
      "tpl-report-card",
      `class-sign-${sec}`,
    ]),
  );
  expect((await put(principal, "school-stamp", "")).status()).toBe(200);
  const after = (await (await principal.get("/api/school/branding?extras=1")).json()).files;
  expect(after["school-stamp"]).toBeUndefined();
});
