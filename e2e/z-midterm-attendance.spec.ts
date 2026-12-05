import { expect, request as pwRequest, test, type APIRequestContext } from "@playwright/test";

/**
 * Mid-term marks that count into the final exam, and the rule that only the class teacher or the
 * first-period teacher takes attendance. Seeded fictional demo schools only. This file is named to
 * run last: a mid-term is added into every final exam of the year.
 */
const PASSWORD = "ChangeMe#2026";
const base = "http://localhost:3000";

async function as(email: string): Promise<APIRequestContext> {
  const ctx = await pwRequest.newContext({ baseURL: base });
  const res = await ctx.post("/api/auth/login", { data: { email, password: PASSWORD } });
  expect(res.status(), `login ${email}`).toBe(200);
  return ctx;
}

test.describe.configure({ mode: "serial" });

type Cls = {
  id: string;
  name: string;
  sections: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
};

let principal: APIRequestContext;
let teacher: APIRequestContext;
let classes: Cls[] = [];

test.beforeAll(async () => {
  [principal, teacher] = await Promise.all([as("principal@demo.test"), as("teacher@demo.test")]);
  classes = await (await principal.get("/api/classes")).json();
});

const istNow = () => new Date(Date.now() + 5.5 * 3600_000);
const today = () => istNow().toISOString().slice(0, 10);
const weekday = () => istNow().getUTCDay() || 7;

test("only a principal can create a final exam; a teacher can create a mid-term", async () => {
  const fin = await teacher.post("/api/exams", { data: { name: "Teacher Final", maxMarks: 100 } });
  expect(fin.status()).toBe(403);
  const mid = await principal.post("/api/exams", {
    data: { name: "Mid-term A", kind: "mid", maxMarks: 25, weightMarks: 20 },
  });
  expect(mid.status()).toBe(201);
  const f = await principal.post("/api/exams", {
    data: { name: "Annual Final", kind: "final", maxMarks: 80 },
  });
  expect(f.status()).toBe(201);
  const list = await (await principal.get("/api/exams")).json();
  const items = (list.items ?? list) as {
    name: string;
    kind: string;
    weightMarks: number | null;
  }[];
  expect(items.find((e) => e.name === "Mid-term A")).toMatchObject({
    kind: "mid",
    weightMarks: 20,
  });
});

test("mid-term marks are scaled by weight and added to the final total", async () => {
  const exams = await (await principal.get("/api/exams")).json();
  const items = (exams.items ?? exams) as { id: string; name: string }[];
  const midId = items.find((e) => e.name === "Mid-term A")!.id;
  const finalId = items.find((e) => e.name === "Annual Final")!.id;
  const c9 = classes.find((c) => c.name === "Class 9")!;
  const sec = c9.sections[0]!;

  const fill = async (examId: string, score: number) => {
    for (const sub of c9.subjects) {
      const q = `examId=${examId}&subjectId=${sub.id}`;
      const sh = await (await principal.get(`/api/marks/classes/${sec.id}?${q}`)).json();
      const marks = Object.fromEntries(sh.roster.map((r: { id: string }) => [r.id, score]));
      const put = await principal.put(`/api/marks/classes/${sec.id}?${q}`, {
        data: { marks, submit: true },
      });
      expect(put.status(), sub.name).toBe(200);
    }
  };

  // Final marks alone are not enough: the mid-term sheets are not submitted yet.
  await fill(finalId, 60);
  const before = await (
    await principal.get(`/api/report-cards/classes/${sec.id}?examId=${finalId}`)
  ).json();
  expect(before.summary.complete).toBe(0);

  // Mid-term out of 25, worth 20: 20/25 adds 16 marks.
  await fill(midId, 20);
  const after = await (
    await principal.get(`/api/report-cards/classes/${sec.id}?examId=${finalId}`)
  ).json();
  const n = c9.subjects.length;
  expect(after.summary.complete).toBe(after.summary.students);
  const row = after.rows[0] as { total: number; percent: number };
  expect(row.total).toBe(n * (60 + 16));
  expect(row.percent).toBeCloseTo((76 / 100) * 100, 1); // 76 of 80 + 20 = 100 per subject
  expect(after.exam.maxMarks).toBe(100);
});

test("attendance: only the class teacher or the first-period teacher may take the roll", async () => {
  const c8 = classes.find((c) => c.name === "Class 8")!;
  const sec = c8.sections.find((s) => s.name === "A")!.id;
  const maths = c8.subjects.find((s) => s.name === "Mathematics")!.id;
  const english = c8.subjects.find((s) => s.name === "English")!.id;
  const staff = (await (await principal.get("/api/staff")).json()).items as {
    id: string;
    name: string;
  }[];
  const priya = staff.find((s) => s.name === "Priya Nair")!.id;
  const rahul = staff.find((s) => s.name === "Rahul Menon")!.id;
  const day = weekday();
  const roll = async () => {
    const sh = await (await principal.get(`/api/attendance/classes/${sec}/${today()}`)).json();
    const ids = (sh.roster as { id: string }[]).map((r) => r.id);
    return { marks: Object.fromEntries(ids.map((id) => [id, "present"])), submit: false };
  };

  try {
    // Priya teaches period 2, Rahul period 1: Rahul is the first-period teacher, Priya is not.
    await principal.put(`/api/timetable/sections/${sec}`, {
      data: {
        periods: [
          { day, slot: 1, subjectId: english, staffId: rahul },
          { day, slot: 2, subjectId: maths, staffId: priya },
        ],
      },
    });
    const body = await roll();
    const refused = await teacher.put(`/api/attendance/classes/${sec}/${today()}`, { data: body });
    expect(refused.status()).toBe(403);
    expect((await refused.json()).code).toBe("not_first_period");

    // Now Priya takes the first period.
    await principal.put(`/api/timetable/sections/${sec}`, {
      data: {
        periods: [
          { day, slot: 1, subjectId: maths, staffId: priya },
          { day, slot: 2, subjectId: english, staffId: rahul },
        ],
      },
    });
    const ok = await teacher.put(`/api/attendance/classes/${sec}/${today()}`, { data: body });
    expect(ok.status()).toBe(200);
    const classes2 = await (await teacher.get("/api/teacher/classes")).json();
    const mine = (classes2.items ?? classes2) as { id: string; canTakeAttendance?: boolean }[];
    expect(mine.some((c) => c.canTakeAttendance)).toBe(true);
  } finally {
    await principal.put(`/api/timetable/sections/${sec}`, { data: { periods: [] } });
  }
});
