import { describe, expect, it } from "vitest";
import { applyRules, parseRules } from "@/server/payroll-rules";

const staff = [
  { staffId: "a", name: "Kavita", employeeNo: "EMP-001", earnings: [], deductions: [] },
  {
    staffId: "b",
    name: "Arjun",
    employeeNo: "EMP-002",
    earnings: [{ label: "Basic", rupees: 10000 }],
    deductions: [{ label: "Old", rupees: 5 }],
  },
];

describe("pay rules file", () => {
  it("works out percent rules and lets a personal line beat the line for everyone", () => {
    const { rules, problems } = parseRules(
      'Employee no.,Type,Name,Amount\r\n*,deduction,PF,12%\r\nEMP-001,earning,Basic,28000\r\nEMP-001,earning,Allowance,"6,000"\r\nEMP-002,deduction,PF,500\r\n',
    );
    expect(problems).toEqual([]);
    const { people } = applyRules(rules, staff);
    const a = people.find((p) => p.staffId === "a")!;
    expect(a.earnings).toEqual([
      { label: "Basic", rupees: 28000 },
      { label: "Allowance", rupees: 6000 },
    ]);
    expect(a.deductions).toEqual([{ label: "PF", rupees: 3360 }]);
    expect(a.net).toBe(30640);
    const b = people.find((p) => p.staffId === "b")!;
    expect(b.earnings).toEqual([{ label: "Basic", rupees: 10000 }]);
    expect(b.deductions).toEqual([{ label: "PF", rupees: 500 }]);
  });

  it("reports unreadable lines and unknown employees instead of guessing", () => {
    const { rules, problems } = parseRules("*,bonus?,X,10\nEMP-9,earning,Basic,100\n");
    expect(problems).toHaveLength(1);
    expect(applyRules(rules, staff).problems[0]).toMatch(/EMP-9/);
  });
});
