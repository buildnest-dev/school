import { expect, request as pwRequest, test } from "@playwright/test";

/** Admission form numbers continue from the number the school set; boards on the demo form. */
const base = "http://localhost:3000";
const run = Date.now().toString(36);
const login = async (email: string) => {
  const c = await pwRequest.newContext({ baseURL: base });
  expect(
    (await c.post("/api/auth/login", { data: { email, password: "ChangeMe#2026" } })).status(),
  ).toBe(200);
  return c;
};

test("form numbers continue from the set number, can be edited, and never repeat", async () => {
  const principal = await login("principal@demo.test");
  const teacher = await login("teacher@demo.test");
  expect(
    (await teacher.put("/api/admissions/settings", { data: { lastFormNo: 5 } })).status(),
  ).toBe(403);
  const set = await (
    await principal.put("/api/admissions/settings", { data: { lastFormNo: 5000 } })
  ).json();
  expect(set.nextFormNo).toBeGreaterThanOrEqual(5001);
  const first = set.nextFormNo as number;
  const make = async (name: string, extra: object = {}) =>
    principal.post("/api/admissions/enquiries", {
      data: {
        studentName: name,
        guardianName: "Parent One",
        guardianPhone: "9000012311",
        source: "phone",
        ...extra,
      },
    });
  const a = await (await make("Number One")).json();
  const b = await (await make("Number Two")).json();
  expect(a.formNo).toBe(first);
  expect(b.formNo).toBe(first + 1);
  // a paper form numbered by hand: the next one follows it
  const manual = first + 9;
  expect((await make("Offline Form", { formNo: manual })).status()).toBe(201);
  expect((await make("Duplicate", { formNo: manual })).status()).toBe(409);
  const c = await (await make("After Offline")).json();
  expect(c.formNo).toBe(manual + 1);
  // changing the number of one file
  expect(
    (
      await principal.patch(`/api/admissions/enquiries/${b.id}`, { data: { formNo: manual } })
    ).status(),
  ).toBe(409);
  expect(
    (
      await principal.patch(`/api/admissions/enquiries/${b.id}`, { data: { formNo: first + 50 } })
    ).status(),
  ).toBe(200);
  expect((await (await principal.get(`/api/admissions/enquiries/${b.id}`)).json()).formNo).toBe(
    first + 50,
  );
});

test("a demo request keeps the board, and an Other board is created at setup", async () => {
  const anon = await pwRequest.newContext({
    baseURL: base,
    extraHTTPHeaders: { "x-forwarded-for": `10.6.${Date.now() % 250}.${process.pid % 250}` },
  });
  const boards = await (await anon.get("/api/public/boards")).json();
  expect(boards.boards.some((b: { code: string }) => b.code === "CBSE")).toBe(true);
  const email = `board.${run}@school-test.example`;
  expect(
    (
      await anon.post("/api/public/leads", {
        data: {
          name: "Board Person",
          email,
          organisation: "Board School",
          board: "Other: Tagore Board",
          productKey: "school",
          consent: true,
        },
      })
    ).status(),
  ).toBe(201);
  const team = await login("platform@demo.test");
  const lead = (await (await team.get(`/api/platform/leads?q=board.${run}`)).json()).items[0];
  expect(lead.board).toBe("Other: Tagore Board");
  const res = await team.post("/api/platform/schools", {
    data: {
      name: "Board School",
      slug: `bs${run}`,
      ownerName: "Board Owner",
      ownerEmail: email,
      otherBoard: "Tagore Board",
      yearLabel: "2026-27",
    },
  });
  expect(res.status(), await res.text()).toBe(201);
  const noBoard = await team.post("/api/platform/schools", {
    data: {
      name: "No Board School",
      slug: `nb${run}`,
      ownerName: "Owner Two",
      ownerEmail: `nb.${run}@school-test.example`,
      yearLabel: "2026-27",
    },
  });
  expect(noBoard.status()).toBe(422);
});
