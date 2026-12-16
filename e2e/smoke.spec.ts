import { expect, test } from "@playwright/test";

test("home page renders the hero and key sections without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every class");
  for (const id of ["features", "roles", "showcase", "demo"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  expect(errors).toEqual([]);
});

test("placeholder destinations resolve instead of 404ing", async ({ page }) => {
  for (const path of ["/sign-in", "/get-started", "/info/privacy"]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
  }
});

test("reduced motion keeps all content visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#show-title")).toBeVisible();
});

test("teacher signs in, opens attendance and is kept out of school admin", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel(/E-mail/).fill("teacher@demo.test");
  await page.getByLabel(/Password/).fill("ChangeMe#2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/teacher");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Priya");
  // Marking itself is covered by the API specs; here the screen must open for the teacher.
  await page.goto("/teacher/attendance");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Attendance");
  await page.goto("/school");
  // A page the role may not use is not shown: the person is sent to their own home.
  await page.waitForURL("**/teacher");
});

test("signed-out visitors are sent to sign-in", async ({ page }) => {
  await page.goto("/teacher");
  await page.waitForURL("**/sign-in");
});
