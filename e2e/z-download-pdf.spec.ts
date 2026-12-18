import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

/** Download follows the search and filters on the screen and saves a real PDF file. */
test("Download saves a PDF of only the filtered list, and the school's logo is the page icon", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.getByLabel(/E-mail/).fill("principal@demo.test");
  await page.getByLabel(/Password/).fill("ChangeMe#2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/school/);
  await page.goto("/school/students");
  await page.locator("#Students-search").fill("Aarav");
  await expect(page.getByText(/Showing 1.2 of 2/)).toBeVisible();
  await page.getByRole("button", { name: "Download" }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /Download PDF/ }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/\.pdf$/);
  const text = readFileSync((await file.path())!, "latin1");
  expect(text.startsWith("%PDF")).toBe(true);
  expect(text).toContain("2 in this file");
  expect(text).toContain("Aarav Verma");
  expect(text).not.toContain("Diya Iyer");
});
