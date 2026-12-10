import { expect, request as pwRequest, test, type APIRequestContext } from "@playwright/test";

/** Merit certificates, a student's whole record, bulk uploads, pay from attendance, owner home. */
const PASSWORD = "ChangeMe#2026";
const base = "http://localhost:3000";

async function as(email: string): Promise<APIRequestContext> {
  const ctx = await pwRequest.newContext({ baseURL: base });
  const res = await ctx.post("/api/auth/login", { data: { email, password: PASSWORD } });
  expect(res.status(), `login ${email}`).toBe(200);
  return ctx;
}

test.describe.configure({ mode: "serial" });

let teacher: APIRequestContext;
let principal: APIRequestContext;
let vp: APIRequestContext;
let owner: APIRequestContext;
let hr: APIRequestContext;
let accountant: APIRequestContext;
let parent: APIRequestContext;
let studentId = "";

test.beforeAll(async () => {
  [teacher, principal, vp, owner, hr, accountant, parent] = await Promise.all([
    as("teacher@demo.test"),
    as("principal@demo.test"),
    as("vp@demo.test"),
    as("owner@demo.test"),
    as("hr@demo.test"),
    as("accountant@demo.test"),
    as("parent@demo.test"),
  ]);
});

test("a teacher gives a sports certificate; it shows in the student's record for everyone senior", async () => {
  // Make the demo teacher the class teacher of a class, so they have students to give certificates to.
  const classes = (await (await principal.get("/api/classes")).json()) as {
    sections: { id: string; students: number }[];
  }[];
  const sectionId = classes.flatMap((c) => c.sections).find((x) => x.students > 0)!.id;
  const staff = (await (await principal.get("/api/staff?pageSize=100")).json()).items as {
    id: string;
    name: string;
  }[];
  const priya = staff.find((s) => s.name === "Priya Nair")!;
  expect(priya).toBeTruthy();
  await principal.put(`/api/sections/${sectionId}/class-teacher`, { data: { staffId: priya.id } });
  const list = await (await teacher.get("/api/certificates/merit")).json();
  expect(list.students.length).toBeGreaterThan(0);
  studentId = list.students[0].id;
  const res = await teacher.post("/api/certificates/merit", {
    data: {
      studentId,
      kind: "sports",
      title: "First place, 100 m race",
      awardedOn: "2026-12-01",
      note: "Annual sports day",
    },
  });
  expect(res.status()).toBe(201);
  const cert = (await res.json()).certificate;
  expect(cert.serialNo).toMatch(/^SPT\/\d{4}\/\d{4}$/);
  expect(cert.document.statement).toContain("First place, 100 m race");

  for (const who of [principal, vp, owner, teacher]) {
    const rec = await (await who.get(`/api/student-record/${studentId}`)).json();
    expect(rec.achievements.some((a: { title: string }) => a.title.startsWith("First place"))).toBe(
      true,
    );
    expect(rec.certificates.some((c: { serialNo: string }) => c.serialNo === cert.serialNo)).toBe(
      true,
    );
  }
  expect((await parent.get(`/api/student-record/${studentId}`)).status()).toBe(403);
  expect(
    (
      await parent.post("/api/certificates/merit", {
        data: { studentId, kind: "sports", title: "Nope nope", awardedOn: "2026-12-01" },
      })
    ).status(),
  ).toBe(403);
});

test("the vice principal can see the certificate requests list", async () => {
  expect((await vp.get("/api/certificates")).status()).toBe(200);
});

test("bulk files: Excel/CSV/PDF accepted, anything else refused, parents and teachers kept out", async () => {
  const csv = Buffer.from("name,dob\nAarav,2015-01-01\n").toString("base64");
  const ok = await principal.post("/api/onboarding/files", {
    data: { category: "students", name: "sheet.csv", data: csv },
  });
  expect(ok.status()).toBe(201);
  const exe = Buffer.from("MZ\u0000\u0000binary").toString("base64");
  expect(
    (
      await principal.post("/api/onboarding/files", {
        data: { category: "other", name: "tool.exe", data: exe },
      })
    ).status(),
  ).toBe(422);
  // a file renamed to look like a spreadsheet is refused by its content
  expect(
    (
      await principal.post("/api/onboarding/files", {
        data: { category: "other", name: "fake.xlsx", data: csv },
      })
    ).status(),
  ).toBe(422);
  const items = (await (await principal.get("/api/onboarding/files")).json()).items as {
    id: string;
    name: string;
  }[];
  const mine = items.find((i) => i.name === "sheet.csv")!;
  expect((await principal.get(`/api/onboarding/files/${mine.id}`)).status()).toBe(200);
  expect((await teacher.get("/api/onboarding/files")).status()).toBe(403);
  expect((await parent.get(`/api/onboarding/files/${mine.id}`)).status()).toBe(403);
  expect((await principal.delete(`/api/onboarding/files/${mine.id}`)).status()).toBe(200);
});

test("payslips are worked out from staff attendance", async () => {
  const month = "2026-11";
  const before = await (await hr.get(`/api/payroll?month=${month}`)).json();
  const person = before.rows.find((r: { slip: unknown }) => !r.slip) ?? before.rows[0];
  expect(person).toBeTruthy();
  const set = await hr.put("/api/payroll", {
    data: {
      staffId: person.staffId,
      earnings: [{ label: "Basic", rupees: 30000 }],
      deductions: [{ label: "Advance", rupees: 500 }],
    },
  });
  expect(set.status()).toBe(200);
  const mark = await hr.put("/api/staff-attendance", {
    data: {
      date: "2026-11-03",
      rows: [{ staffId: person.staffId, status: "absent" }],
    },
  });
  expect(mark.status()).toBe(200);
  await hr.put("/api/staff-attendance", {
    data: { date: "2026-11-04", rows: [{ staffId: person.staffId, status: "half_day" }] },
  });
  const gen = await accountant.post("/api/payroll", { data: { month, refresh: true } });
  expect(gen.status()).toBe(200);
  const after = await (await hr.get(`/api/payroll?month=${month}`)).json();
  const row = after.rows.find((r: { staffId: string }) => r.staffId === person.staffId);
  expect(row.attendance.absent).toBe(1);
  expect(row.attendance.unpaidDays).toBe(1.5);
  const slip = await (await hr.get(`/api/payroll/${row.slip.id}`)).json();
  const cut = slip.deductions.find((d: { label: string }) => d.label.startsWith("Unpaid days"));
  expect(cut.rupees).toBe(Math.round((30000 / row.attendance.workingDays) * 1.5));
  expect(slip.net).toBe(30000 - 500 - cut.rupees);
  expect(slip.attendance.workingDays).toBe(row.attendance.workingDays);
  // a teacher cannot open payroll
  expect((await teacher.get(`/api/payroll?month=${month}`)).status()).toBe(403);
});

test("the owner's home shows the whole school; nobody else gets it", async () => {
  const r = await owner.get("/api/dashboards/owner");
  expect(r.status()).toBe(200);
  const o = await r.json();
  expect(o.students.total).toBeGreaterThan(0);
  expect(o.staff.total).toBeGreaterThan(0);
  expect(o.staff.leaders.some((l: { role: string }) => l.role === "Principal")).toBe(true);
  expect(o.pay.monthlyBill).toBeGreaterThan(0);
  expect((await principal.get("/api/dashboards/owner")).status()).toBe(403);
  expect((await teacher.get("/api/dashboards/owner")).status()).toBe(403);
});
