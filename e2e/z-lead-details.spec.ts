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
        },
      })
    ).status(),
  ).toBe(201);

  const sales = await pwRequest.newContext({ baseURL: base });
  expect(
    (await sales.post("/api/auth/login", { data: { email: "platform@demo.test", password: "ChangeMe#2026" } }))
      .status(),
  ).toBe(200);
  const list = await (await sales.get(`/api/platform/leads?q=lead.${run}`)).json();
  expect(list.items[0].address).toBe("12 Park Road, Pune");
  expect(list.items[0].phone).toBe("+91 9876543210");

  // the website form asks for both
  await page.goto("/get-started");
  await expect(page.getByLabel(/Mobile number/)).toBeVisible();
  await expect(page.getByLabel(/School address/)).toBeVisible();
});
