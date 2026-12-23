import { describe, expect, it } from "vitest";
import { invoiceStatus } from "@/server/fees";

describe("fee due dates are India days", () => {
  const due = new Date("2026-04-10T00:00:00Z");
  const at = (iso: string) => invoiceStatus(100, 0, due, new Date(iso));

  it("is not overdue at any time on the due date", () => {
    expect(at("2026-04-10T06:00:00+05:30")).toBe("pending");
    expect(at("2026-04-10T23:59:00+05:30")).toBe("pending");
  });
  it("is overdue from the next midnight in India", () => {
    expect(at("2026-04-11T00:01:00+05:30")).toBe("overdue");
  });
});
