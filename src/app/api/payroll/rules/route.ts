import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { todayIST } from "@/server/homework";
import { assertSameOrigin, handle } from "@/server/http";
import { linesOf, PAY_ROLES } from "@/server/payroll";
import { generatePayslips } from "@/server/payroll-auto";
import { applyRules, parseRules } from "@/server/payroll-rules";

const Body = z.object({
  csv: z.string().min(1).max(300_000),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  apply: z.boolean().default(false),
});

/**
 * The school's own pay rules, uploaded as a file. Without `apply` it only shows what would change;
 * with it, each person's salary is saved and the month's unpaid drafts are worked out again from
 * the new rules (paid payslips are never touched).
 */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...PAY_ROLES]);
  const b = Body.parse(await req.json());
  const { rules, problems } = parseRules(b.csv);
  const [staff, structures] = await Promise.all([
    prisma.staff.findMany({ where: { tenantId, status: "active" }, orderBy: { name: "asc" } }),
    prisma.salaryStructure.findMany({ where: { tenantId } }),
  ]);
  const { people, problems: more } = applyRules(
    rules,
    staff.map((s) => {
      const st = structures.find((x) => x.staffId === s.id);
      return {
        staffId: s.id,
        name: s.name,
        employeeNo: s.employeeNo,
        earnings: st ? linesOf(st.earnings) : [],
        deductions: st ? linesOf(st.deductions) : [],
      };
    }),
  );
  const all = [...problems, ...more];
  const changed = people.filter((p) => p.changed);
  if (!b.apply) return NextResponse.json({ people, problems: all, applied: false });
  if (all.length && !people.length)
    throw new HttpError(422, "bad_rules", "None of the rules could be used. Check the file.");
  await prisma.$transaction([
    ...changed.map((p) => {
      const data = {
        earnings: JSON.stringify(p.earnings),
        deductions: JSON.stringify(p.deductions),
      };
      return prisma.salaryStructure.upsert({
        where: { staffId: p.staffId },
        create: { tenantId, staffId: p.staffId, ...data },
        update: data,
      });
    }),
    prisma.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: "payroll.rules",
        entity: "month",
        entityId: b.month,
      },
    }),
  ]);
  const redone =
    b.month <= todayIST().slice(0, 7) ? await generatePayslips(tenantId, b.month, true) : 0;
  return NextResponse.json({
    ok: true,
    applied: true,
    people,
    problems: all,
    message: `Salary updated for ${changed.length} staff; ${redone} unpaid payslip(s) worked out again.`,
  });
});
