import { expect, request as pwRequest, test } from "@playwright/test";

/** The demo request keeps phone and address, and the team's setup form starts with them filled in. */
const base = "http://localhost:3000";
const run = Date.now().toString(36);

test("a demo request keeps phone and address, and the team sees them on the enquiry", async ({
  page,
}) => {
  const anon = await pwRequest.newContext({
    baseURL: base,
    extraHTTPHeaders: { "x-forwarded-for": `10.8.${Date.now() % 250}.${process.pid % 250}` },
  });
  const email = `lead.${run}@school-test.example`;
  expect(
    (
      await anon.post("/api/public/leads", {
        data: {
          name: "Meera Rao",
          email,
          organisation: "Lotus School",
          phone: "9876543210",
          address: "12 Park Road, Pune",
          productKey: "school",
          consent: true,
        },
      })
    ).status(),
  ).toBe(201);

  const sales = await pwRequest.newContext({ baseURL: base });
  expect(
    (
      await sales.post("/api/auth/login", {
        data: { email: "platform@demo.test", password: "ChangeMe#2026" },
      })
    ).status(),
  ).toBe(200);
  const list = await (await sales.get(`/api/platform/leads?q=lead.${run}`)).json();
  expect(list.items[0].address).toBe("12 Park Road, Pune");
  expect(list.items[0].phone).toBe("+91 9876543210");

  // the website form asks for both
  await page.goto("/get-started");
  await expect(page.getByLabel(/Mobile number/)).toBeVisible();
  await expect(page.getByLabel(/School address/)).toBeVisible();
});

test("an enquiry keeps its history: stage changes and notes, with who and when", async () => {
  const anon = await pwRequest.newContext({
    baseURL: base,
    extraHTTPHeaders: { "x-forwarded-for": `10.7.${Date.now() % 250}.${process.pid % 250}` },
  });
  const email = `hist.${run}@school-test.example`;
  await anon.post("/api/public/leads", {
    data: {
      name: "Hari Om",
      email,
      organisation: "Hist School",
      productKey: "school",
      consent: true,
    },
  });
  const sales = await pwRequest.newContext({ baseURL: base });
  await sales.post("/api/auth/login", {
    data: { email: "platform@demo.test", password: "ChangeMe#2026" },
  });
  const id = (await (await sales.get(`/api/platform/leads?q=hist.${run}`)).json()).items[0].id;
  expect(
    (await sales.patch(`/api/platform/leads/${id}`, { data: { stage: "demo" } })).status(),
  ).toBe(200);
  expect(
    (
      await sales.patch(`/api/platform/leads/${id}`, { data: { note: "Demo given on 20 Dec" } })
    ).status(),
  ).toBe(200);
  const ev = (await (await sales.get(`/api/platform/leads?q=hist.${run}`)).json()).items[0].events;
  expect(ev).toHaveLength(3);
  expect(ev[0].note).toBe("Demo given on 20 Dec");
  expect(ev[1].stage).toBe("demo");
  expect(ev[2].byName).toBe("Website");
});
