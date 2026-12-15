import { z } from "zod";
import { parseCsv } from "./importer";
import { prisma } from "./db";
import { STAFF_ROLES, staffFields } from "./staff";

export const MAX_PEOPLE_ROWS = 300;

/** Which login each kind of staff member gets (the owner login is never made here). */
export const LOGIN_ROLE_FOR_STAFF: Record<string, string> = {
  principal: "principal",
  teacher: "teacher",
  accountant: "accountant",
  librarian: "librarian",
  admin: "transport",
  vice_principal: "vice_principal",
  admission_officer: "admission_officer",
  hr: "hr",
  reception: "reception",
  helper: "bus_helper",
};

export type PersonRow = z.infer<typeof staffFields> & { line: number };
export type PersonError = { line: number; problems: string[] };

const HEADERS = ["name", "role", "email", "phone", "designation", "department", "qualification"];

/**
 * Reads a staff list (CSV with the headings name, role and, if you like, email, phone, designation,
 * department, qualification) and checks every row: the role must be one we know, e-mails and phones
 * must be new to this school and not repeated in the file. Nothing is saved here.
 */
export async function checkPeopleCsv(tenantId: string, csv: string, byRole: string) {
  const rows = parseCsv(csv);
  if (rows.length < 2) return { fatal: "The file needs a heading line and at least one person." };
  const head = rows[0]!.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  for (const need of ["name", "role"])
    if (!head.includes(need)) return { fatal: `The heading line must include "${need}".` };
  if (rows.length - 1 > MAX_PEOPLE_ROWS)
    return { fatal: `Add up to ${MAX_PEOPLE_ROWS} people at a time.` };
  const col = (r: string[], k: string) => {
    const i = head.indexOf(k);
    return i >= 0 ? (r[i] ?? "").trim() : "";
  };

  const [staff] = await Promise.all([
    prisma.staff.findMany({ where: { tenantId }, select: { email: true, phone: true } }),
  ]);
  const haveMail = new Set(staff.flatMap((s) => (s.email ? [s.email.toLowerCase()] : [])));
  const havePhone = new Set(staff.flatMap((s) => (s.phone ? [s.phone] : [])));
  const seenMail = new Set<string>();
  const seenPhone = new Set<string>();

  const good: PersonRow[] = [];
  const errors: PersonError[] = [];
  rows.slice(1).forEach((r, i) => {
    const line = i + 2;
    const raw: Record<string, string> = {};
    for (const k of HEADERS) {
      const v = col(r, k);
      if (v) raw[k] = k === "role" ? v.toLowerCase().replace(/[\s-]+/g, "_") : v;
    }
    const parsed = staffFields.safeParse(raw);
    const problems: string[] = [];
    if (!parsed.success)
      for (const issue of parsed.error.issues)
        problems.push(`${String(issue.path[0] ?? "row")}: ${issue.message}`);
    else {
      const p = parsed.data;
      if (byRole === "hr" && p.role === "principal")
        problems.push("role: HR cannot add a principal.");
      if (p.email) {
        if (haveMail.has(p.email) || seenMail.has(p.email)) problems.push("email: already used.");
        seenMail.add(p.email);
      }
      if (p.phone) {
        if (havePhone.has(p.phone) || seenPhone.has(p.phone)) problems.push("phone: already used.");
        seenPhone.add(p.phone);
      }
      if (!problems.length) good.push({ ...p, line });
    }
    if (problems.length) errors.push({ line, problems });
  });
  return { total: rows.length - 1, rows: good, errors };
}

export const ROLE_HELP = STAFF_ROLES.join(", ");
