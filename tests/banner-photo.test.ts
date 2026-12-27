import { expect, it } from "vitest";
import { bannerProblem } from "@/features/school/branding";

it("accepts any landscape photo big enough to stay sharp", () => {
  expect(bannerProblem(1920, 1080)).toBeNull(); // 16:9
  expect(bannerProblem(1600, 1200)).toBeNull(); // 4:3 from a phone
  expect(bannerProblem(3000, 1000)).toBeNull(); // panorama
});

it("refuses tall, square and small photos", () => {
  expect(bannerProblem(1080, 1920)).toMatch(/landscape/); // portrait
  expect(bannerProblem(1500, 1500)).toMatch(/landscape/); // square
  expect(bannerProblem(800, 450)).toMatch(/1200 × 400/); // too small
});
