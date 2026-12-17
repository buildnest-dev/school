import { expect, request as pwRequest, test, type APIRequestContext } from "@playwright/test";

/** Names at each school, and choosing, adding and removing classes. */
const PASSWORD = "ChangeMe#2026";
const base = "http://localhost:3000";
test.describe.configure({ mode: "serial" });

const run = Date.now().toString(36);
let platform: APIRequestContext;
let anon: APIRequestContext;

async function as(email: string, password = PASSWORD, school?: string) {
  const ctx = await pwRequest.newContext({ baseURL: base });
  const res = await ctx.post("/api/auth/login", { data: { email, password, school } });
  expect(res.status(), `login ${email}`).toBe(200);
  return ctx;
}
const setPassword = async (mail: string) => {
  const out = await (await anon.get(`/api/dev/outbox?to=${encodeURIComponent(mail)}`)).json();
  const token = /token=([\w-]+)/.exec(out.items[0]?.body ?? "")?.[1] ?? "";
  expect(token).not.toBe("");
  expect(
    (
      await anon.post("/api/auth/reset-password", { data: { token, password: "Sunrise2026Blue" } })
    ).status(),
  ).toBe(200);
  return as(mail, "Sunrise2026Blue");
};

test.beforeAll(async () => {
  platform = await as("platform@demo.test");
  anon = await pwRequest.newContext({ baseURL: base });
});

test("an existing login is shown by the name entered at the new school, and keeps the old name elsewhere", async () => {
  const slug = `nm${run}`;
  const r = await platform.post("/api/platform/schools", {
    data: {
      name: "Names School",
      slug,
      ownerName: "Surajit Entered",
      ownerEmail: "principal@demo.test",
      boardCodes: ["CBSE"],
      yearLabel: "2026-27",
    },
  });
  expect(r.status()).toBe(201);
  const here = await (await as("principal@demo.test", PASSWORD, slug)).get("/api/me");
  expect((await here.json()).name).toBe("Surajit Entered");
  const elsewhere = await (await as("principal@demo.test")).get("/api/me");
  expect((await elsewhere.json()).name).not.toBe("Surajit Entered");
});

test("a new person is shown by the name entered", async () => {
  const email = `fresh.${run}@school-test.example`;
  await platform.post("/api/platform/schools", {
    data: {
      name: "Fresh School",
      slug: `fr${run}`,
      ownerName: "Samprikta Fresh",
      ownerEmail: email,
      boardCodes: ["CBSE"],
      yearLabel: "2026-27",
    },
  });
  const me = await (await (await setPassword(email)).get("/api/me")).json();
  expect(me.name).toBe("Samprikta Fresh");
});

test("owner or principal picks which classes exist, adds one, and removes empty ones", async () => {
  const email = `cls.${run}@school-test.example`;
  const slug = `cl${run}`;
  await platform.post("/api/platform/schools", {
    data: {
      name: "Class School",
      slug,
      ownerName: "Cora Owner",
      ownerEmail: email,
      principalName: "Pia Principal",
      principalEmail: `pia.${run}@school-test.example`,
      boardCodes: ["CBSE"],
      yearLabel: "2026-27",
    },
  });
  const owner = await setPassword(email);
  const principal = await setPassword(`pia.${run}@school-test.example`);
  // A school with LKG and Classes 1 to 3 only, sections A and B.
  const made = await principal.post("/api/classes/standard", {
    data: { includePrePrimary: true, prePrimary: ["LKG"], upTo: 3, sections: ["A", "B"] },
  });
  expect(made.status()).toBe(200);
  expect((await made.json()).classesCreated).toBe(4);
  const list = async () =>
    (await (await owner.get("/api/classes")).json()) as {
      id: string;
      name: string;
      sections: { id: string; name: string }[];
    }[];
  expect((await list()).map((c) => c.name).sort()).toEqual([
    "Class 1",
    "Class 2",
    "Class 3",
    "LKG",
  ]);
  // Nothing chosen is refused.
  expect(
    (
      await owner.post("/api/classes/standard", { data: { includePrePrimary: false, upTo: 0 } })
    ).status(),
  ).toBe(422);
  // The school's own class, a second one with the same name, and a new section.
  const own = await owner.post("/api/classes", { data: { name: "Montessori", sections: ["A"] } });
  expect(own.status()).toBe(201);
  expect((await owner.post("/api/classes", { data: { name: "Montessori" } })).status()).toBe(409);
  const cls = await list();
  const mont = cls.find((c) => c.name === "Montessori")!;
  expect(
    (await principal.post(`/api/classes/${mont.id}/sections`, { data: { names: ["B"] } })).status(),
  ).toBe(201);
  // An empty section and an empty class can be removed.
  const sec = (await list())
    .find((c) => c.name === "Montessori")!
    .sections.find((s) => s.name === "B")!;
  expect((await owner.delete(`/api/classes/${mont.id}/sections/${sec.id}`)).status()).toBe(200);
  expect((await principal.delete(`/api/classes/${mont.id}`)).status()).toBe(200);
  expect((await list()).some((c) => c.name === "Montessori")).toBe(false);
  // A teacher cannot.
  const teacher = await as("teacher@demo.test");
  expect((await teacher.post("/api/classes", { data: { name: "Nope" } })).status()).toBe(403);
});

test("a class with students cannot be removed", async () => {
  const principal = await as("principal@demo.test", PASSWORD, "demoschool");
  const classes = (await (await principal.get("/api/classes")).json()) as {
    id: string;
    sections: { students: number }[];
  }[];
  const used = classes.find((c) => c.sections.some((s) => s.students > 0));
  expect(used).toBeTruthy();
  const res = await principal.delete(`/api/classes/${used!.id}`);
  expect(res.status()).toBe(409);
});
