import { expect, request as pwRequest, test, type APIRequestContext } from "@playwright/test";

/** School setup flow: dated plan, owner and principal invites, plan pause, Add people. */
const PASSWORD = "ChangeMe#2026";
const base = "http://localhost:3000";
test.describe.configure({ mode: "serial" });

const run = Date.now().toString(36);
const ymd = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10);
let platform: APIRequestContext;
let anon: APIRequestContext;
let schoolId = "";

async function as(email: string, password = PASSWORD) {
  const ctx = await pwRequest.newContext({ baseURL: base });
  const res = await ctx.post("/api/auth/login", { data: { email, password } });
  expect(res.status(), `login ${email}`).toBe(200);
  return ctx;
}
const linkFor = async (to: string) => {
  const out = await (await anon.get(`/api/dev/outbox?to=${encodeURIComponent(to)}`)).json();
  return /token=([\w-]+)/.exec(out.items[0]?.body ?? "")?.[1] ?? "";
};
const setPassword = async (mail: string) => {
  const token = await linkFor(mail);
  expect(token).not.toBe("");
  const r = await anon.post("/api/auth/reset-password", {
    data: { token, password: "Sunrise2026Blue" },
  });
  expect(r.status()).toBe(200);
  return as(mail, "Sunrise2026Blue");
};
const body = (over: object = {}) => ({
  name: "Setup Flow School",
  slug: `sf${run}`,
  ownerName: "Olive Owner",
  ownerEmail: `owner.${run}@school-test.example`,
  principalName: "Paul Principal",
  principalEmail: `principal.${run}@school-test.example`,
  boardCodes: ["CBSE"],
  yearLabel: "2026-27",
  startsOn: ymd(0),
  planDays: 10,
  ...over,
});

test.beforeAll(async () => {
  platform = await as("platform@demo.test");
  anon = await pwRequest.newContext({ baseURL: base });
});

test("a school is added once with a dated plan and two separate invites", async () => {
  const same = await platform.post("/api/platform/schools", {
    data: body({ principalEmail: body().ownerEmail }),
  });
  expect(same.status()).toBe(422);
  const r = await platform.post("/api/platform/schools", { data: body() });
  expect(r.status()).toBe(201);
  const s = (await r.json()).school;
  schoolId = s.id;
  // A 10-day plan starting today ends on the ninth day after today.
  expect(s.periodEnd).toBe(ymd(9));
  expect(s.graceDays).toBe(0);
  expect(await linkFor(body().ownerEmail)).not.toBe("");
  expect(await linkFor(body().principalEmail)).not.toBe("");
  expect(await linkFor(body().ownerEmail)).not.toBe(await linkFor(body().principalEmail));
  // The owner's e-mail names both of the school's addresses; the parents one waits for go-live.
  const mail = await (await anon.get(`/api/dev/outbox?to=${encodeURIComponent(body().ownerEmail)}`)).json();
  expect(mail.items[0].body).toContain(`${body().slug}.school.`);
  expect(mail.items[0].body).toContain(`${body().slug}.parents.`);
  expect(mail.items[0].body).toContain("makes your school live");
});

test("an owner who already has a ZAQSA login is still told by e-mail that a school was added", async () => {
  const data: Record<string, unknown> = body({
    name: "Second School",
    slug: `sx${run}`,
    ownerEmail: "principal@demo.test",
    ownerName: "Existing Person",
  });
  delete data.principalName;
  delete data.principalEmail;
  const r = await platform.post("/api/platform/schools", { data });
  expect(r.status()).toBe(201);
  const out = await (await anon.get(`/api/dev/outbox?to=${encodeURIComponent("principal@demo.test")}`)).json();
  const mail = out.items.find((m: { subject: string }) => m.subject.includes("Second School"));
  expect(mail).toBeTruthy();
  expect(mail.body).toContain(`sx${run}.school.`);
  expect(mail.body).toContain(`sx${run}.parents.`);
});

test("owner adds people from a file: rows are checked, saved and invited", async () => {
  const owner = await setPassword(body().ownerEmail);
  const st = await (await owner.get("/api/school/status")).json();
  expect(st.checklist.length).toBeGreaterThan(3);
  const csv = [
    "name,role,email,phone,designation",
    `Tara Teacher,teacher,tara.${run}@school-test.example,9876500001,Maths`,
    `Bad Role,wizard,,,`,
    `Tara Again,teacher,tara.${run}@school-test.example,,`,
    `Asha Accounts,accountant,asha.${run}@school-test.example,9876500002,`,
  ].join("\n");
  const check = await (await owner.post("/api/people/import", { data: { csv } })).json();
  expect(check.valid).toBe(2);
  expect(check.invalid).toBe(2);
  const done = await owner.post("/api/people/import", {
    data: { csv, commit: true, invite: true },
  });
  expect(done.status()).toBe(201);
  const d = await done.json();
  expect(d.created).toBe(2);
  expect(d.invited).toBe(2);
  expect(await linkFor(`tara.${run}@school-test.example`)).not.toBe("");
  const again = await (await owner.post("/api/people/import", { data: { csv } })).json();
  expect(again.valid).toBe(0);
});

test("when the plan's last day has passed, access pauses but the export stays open", async () => {
  const owner = await as(body().ownerEmail, "Sunrise2026Blue");
  expect((await owner.get("/api/staff")).status()).toBe(200);
  const p = await platform.patch(`/api/platform/schools/${schoolId}`, {
    data: { startsOn: ymd(-10), planDays: 10 },
  });
  expect(p.status()).toBe(200);
  expect((await p.json()).school.periodEnd).toBe(ymd(-1));
  const paused = await owner.get("/api/staff");
  expect(paused.status()).toBe(402);
  expect((await paused.json()).code).toBe("plan_paused");
  expect((await owner.get("/api/school/status")).status()).toBe(200);
  expect((await owner.get("/api/school/export")).status()).toBe(200);
  // Only ZAQSA can extend it.
  await platform.patch(`/api/platform/schools/${schoolId}`, {
    data: { startsOn: ymd(-10), planDays: 40 },
  });
  expect((await owner.get("/api/staff")).status()).toBe(200);
});
