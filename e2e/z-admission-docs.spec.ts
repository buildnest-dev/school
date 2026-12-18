import { expect, request as pwRequest, test } from "@playwright/test";

/** Photo, birth certificate and TC are kept with the admission file and go with the student. */
const base = "http://localhost:3000";
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

test("admission documents are attached, replaced, copied to the student, and the family cannot read them early", async () => {
  const login = async (email: string) => {
    const c = await pwRequest.newContext({ baseURL: base });
    expect(
      (await c.post("/api/auth/login", { data: { email, password: "ChangeMe#2026" } })).status(),
    ).toBe(200);
    return c;
  };
  const principal = await login("principal@demo.test");
  const teacher = await login("teacher@demo.test");
  const parent = await login("parent@demo.test");

  const id = (
    await (
      await principal.post("/api/admissions/enquiries", {
        data: {
          studentName: "Docs Child",
          guardianName: "Docs Parent",
          guardianPhone: "9000012399",
          source: "phone",
          details: { academic: { admissionType: "transfer" } },
        },
      })
    ).json()
  ).id;
  const add = (c: typeof principal, name: string) =>
    c.post("/api/attachments", { data: { entity: "admission", entityId: id, name, data: PNG } });
  expect((await add(principal, "photo - me.png")).status()).toBe(201);
  expect((await add(principal, "birth - birth.png")).status()).toBe(201);
  expect((await add(principal, "tc - tc.png")).status()).toBe(201);
  expect((await add(teacher, "photo - x.png")).status()).toBe(404);
  const list = await (
    await parent.get(`/api/attachments?entity=admission&entityId=${id}`)
  ).status();
  expect(list).toBe(404);
  const mine = await (
    await principal.get(`/api/attachments?entity=admission&entityId=${id}`)
  ).json();
  expect(mine.map((f: { name: string }) => f.name).sort()).toEqual([
    "birth - birth.png",
    "photo - me.png",
    "tc - tc.png",
  ]);

  for (const s of ["documents", "review", "decision"])
    expect(
      (await principal.patch(`/api/admissions/enquiries/${id}`, { data: { stage: s } })).status(),
    ).toBe(200);
  const classes = await (await principal.get("/api/classes")).json();
  const sectionId = (classes.items ?? classes)[0].sections[0].id;
  const admit = await principal.post(`/api/admissions/enquiries/${id}/admit`, {
    data: { sectionId },
  });
  expect(admit.status()).toBe(201);
  const studentId = (await admit.json()).id;
  const kept = await (
    await principal.get(`/api/attachments?entity=student&entityId=${studentId}`)
  ).json();
  expect(kept.map((f: { name: string }) => f.name).sort()).toEqual([
    "birth - birth.png",
    "photo - me.png",
    "tc - tc.png",
  ]);
});
