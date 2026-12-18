import { Lines, netOf, type PayLine } from "./payroll";

/** One line of the school's pay-rule file. */
export interface RuleRow {
  who: string; // an employee number, or * for everyone
  type: "earning" | "deduction";
  label: string;
  /** Rupees, or a percentage of Basic (of all earnings when there is no Basic line). */
  amount: { rupees: number } | { percent: number };
  line: number;
}

/** Reads CSV text, with quotes, a byte-order mark and Windows line ends. */
export function readCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const amountOf = (raw: string): RuleRow["amount"] | null => {
  const t = raw.replace(/[₹,\s]|rs\.?/gi, "");
  const p = /^(\d{1,3}(?:\.\d+)?)%$/.exec(t);
  if (p) return { percent: Number(p[1]) };
  return /^\d{1,8}$/.test(t) ? { rupees: Number(t) } : null;
};

/** Turns the file into rules. A line that cannot be read is reported, never guessed. */
export function parseRules(text: string): { rules: RuleRow[]; problems: string[] } {
  const table = readCsv(text);
  const rules: RuleRow[] = [];
  const problems: string[] = [];
  const first = table[0]?.[0]?.trim().toLowerCase() ?? "";
  const body = first.startsWith("employee") ? table.slice(1) : table;
  body.forEach((r, i) => {
    const line = i + (body === table ? 1 : 2);
    const [who = "", kind = "", label = "", amt = ""] = r.map((x) => x.trim());
    const type = /^earn/i.test(kind)
      ? "earning"
      : /^deduct|^less|^cut/i.test(kind)
        ? "deduction"
        : null;
    const amount = amountOf(amt);
    if (!who || !type || !label || label.length > 60 || !amount)
      return void problems.push(
        `Line ${line}: write it as Employee no., earning or deduction, name, amount (like 12%).`,
      );
    rules.push({ who, type, label, amount, line });
  });
  if (!rules.length && !problems.length) problems.push("The file has no rules in it.");
  return { rules, problems };
}

export interface StaffPay {
  staffId: string;
  name: string;
  employeeNo: string;
  earnings: PayLine[];
  deductions: PayLine[];
}
export interface RuleResult extends StaffPay {
  net: number;
  changed: boolean;
}

const same = (a: PayLine[], b: PayLine[]) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Works out each person's pay from the rules. A line for "*" applies to everyone; a line for one
 * employee number replaces the "*" line of the same name. A side (earnings or deductions) the file
 * says nothing about for a person keeps what they already have.
 */
export function applyRules(
  rules: RuleRow[],
  staff: StaffPay[],
): { people: RuleResult[]; problems: string[] } {
  const problems: string[] = [];
  const known = new Set(staff.map((s) => s.employeeNo.toLowerCase()));
  for (const r of rules)
    if (r.who !== "*" && !known.has(r.who.toLowerCase()))
      problems.push(`Line ${r.line}: no staff member has employee no. ${r.who}.`);
  const people: RuleResult[] = [];
  let noSalary = 0;
  for (const s of staff) {
    const mine = (type: RuleRow["type"]) => {
      const byLabel = new Map<string, RuleRow>();
      for (const r of rules)
        if (
          r.type === type &&
          (r.who === "*" || r.who.toLowerCase() === s.employeeNo.toLowerCase())
        )
          if (r.who !== "*" || !byLabel.has(r.label.toLowerCase()))
            byLabel.set(r.label.toLowerCase(), r);
      // A line for this person wins over a line for everyone, whatever the order in the file.
      for (const r of rules)
        if (r.type === type && r.who !== "*" && r.who.toLowerCase() === s.employeeNo.toLowerCase())
          byLabel.set(r.label.toLowerCase(), r);
      return [...byLabel.values()];
    };
    const e = mine("earning");
    const d = mine("deduction");
    if (!e.length && !d.length) continue;
    const earnings: PayLine[] = e.length
      ? e
          .filter((r) => "rupees" in r.amount)
          .map((r) => ({ label: r.label, rupees: (r.amount as { rupees: number }).rupees }))
      : s.earnings;
    if (e.length) {
      const gross = () => earnings.reduce((t, x) => t + x.rupees, 0);
      const basic = () => earnings.find((x) => /^basic/i.test(x.label))?.rupees ?? gross();
      for (const r of e)
        if ("percent" in r.amount)
          earnings.push({ label: r.label, rupees: Math.round((basic() * r.amount.percent) / 100) });
    }
    const basic =
      earnings.find((x) => /^basic/i.test(x.label))?.rupees ??
      earnings.reduce((t, x) => t + x.rupees, 0);
    const deductions: PayLine[] = d.length
      ? d.map((r) => ({
          label: r.label,
          rupees:
            "rupees" in r.amount ? r.amount.rupees : Math.round((basic * r.amount.percent) / 100),
        }))
      : s.deductions;
    if (!earnings.length) {
      noSalary++;
      continue;
    }
    const ok = Lines.min(1).safeParse(earnings).success && Lines.safeParse(deductions).success;
    if (!ok || netOf(earnings, deductions) < 0) {
      problems.push(
        `${s.name} (${s.employeeNo}): ${ok ? "deductions are more than the earnings" : "a line is too long or an amount is too big"}.`,
      );
      continue;
    }
    people.push({
      ...s,
      earnings,
      deductions,
      net: netOf(earnings, deductions),
      changed: !same(earnings, s.earnings) || !same(deductions, s.deductions),
    });
  }
  if (noSalary)
    problems.push(
      `${noSalary} staff have no salary yet, so the rules for everyone were not applied to them. Add an earning line for them.`,
    );
  return { people, problems };
}

export const SAMPLE_RULES = [
  ["Employee no.", "Type", "Name", "Amount"],
  ["*", "deduction", "Provident fund", "12%"],
  ["EMP-001", "earning", "Basic", "28000"],
  ["EMP-001", "earning", "Allowance", "6000"],
  ["EMP-002", "earning", "Basic", "22000"],
  ["EMP-002", "deduction", "Advance", "1000"],
];
