import { expect, it } from "vitest";
import { brandStyle } from "@/components/layout/school-brand";
import { whiteContrast } from "@/features/school/branding";

it("rates white text on a school colour", () => {
  expect(whiteContrast("#000000")).toBeCloseTo(21, 0);
  expect(whiteContrast("#ffffff")).toBeCloseTo(1, 1);
  expect(whiteContrast("#1d9669")).toBeGreaterThan(3); // the ZAQSA green passes the picker
  expect(whiteContrast("#f6d89a")).toBeLessThan(3); // a pale gold is refused
});

it("only turns a #rrggbb colour into CSS variables", () => {
  expect(brandStyle(null)).toBeUndefined();
  expect(brandStyle("red; background:url(x)")).toBeUndefined();
  expect(brandStyle("#12AB34")).toMatchObject({ "--brand": "#12AB34" });
});
