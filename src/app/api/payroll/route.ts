import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { todayIST } from "@/server/homework";
import { assertSameOrigin, handle } from "@/server/http";
import { Lines, linesOf, netOf, PAY_ROLES } from "@/server/payroll";
import { attendanceSummaries, withAbsenceDeduction } from "@/server/payroll-auto";

const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

export const GET = handle(async (req: Request) => {
  const { tenantId } = await requireTenant([...PAY_ROLES]);
  const month = Month.parse(new URL(req.url).searchParams.get("month") || todayIST().slice(0, 7));
  const [staff, structures, slips] = await Promise.all([
    prisma.staff.findMany({ where: { tenantId, status: "active" }, orderBy: { name: "asc" } }),
    prisma.salaryStructure.findMany({ where: { tenantId } }),
    prisma.payslip.findMany({ where: { tenantId, month } }),
  ]);
  const att = await attendanceSummaries(
    tenantId,
    month,
    staff.map((s) => s.id),
  );
  return NextResponse.json({
    month,
    rows: staff.map((s) => {
      const structure = structures.find((x) => x.staffId === s.id);
      const slip = slips.find((x) => x.staffId === s.id);
      const earnings = structure ? linesOf(structure.earnings) : [];
      const deductions = structure ? linesOf(structure.deductions) : [];
      return {
        staffId: s.id,
        name: s.name,
        employeeNo: s.employeeNo,
        earnings,
        deductions,
        net: netOf(earnings, deductions),
        attendance: att.get(s.id) ?? null,
        autoNet: att.get(s.id)
          ? netOf(earnings, withAbsenceDeduction(earnings, deductions, att.get(s.id)!))
          : netOf(earnings, deductions),
        slip: slip
          ? {
              id: slip.id,
              status: slip.status,
              net: slip.netPaise / 100,
              earnings: linesOf(slip.earnings),
              deductions: linesOf(slip.deductions),
            }
          : null,
      };
    }),
  });
});

const Structure = z.object({
  staffId: z.string().min(1),
  earnings: Lines.min(1),
  deductions: Lines,
});

/** Sets one person's usual monthly pay. */
export const PUT = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...PAY_ROLES]);
  const b = Structure.parse(await req.json());
  if (!(await prisma.staff.findFirst({ where: { id: b.staffId, tenantId } })))
    throw new HttpError(404, "not_found", "Staff member not found.");
  if (netOf(b.earnings, b.deductions) < 0)
    throw new HttpError(422, "negative", "Deductions are more than the earnings.");
  const data = {
    earnings: JSON.stringify(b.earnings),
    deductions: JSON.stringify(b.deductions),
  };
  await prisma.$transaction([
    prisma.salaryStructure.upsert({
      where: { staffId: b.staffId },
      create: { tenantId, staffId: b.staffId, ...data },
      update: data,
    }),
    prisma.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: "payroll.structure",
        entity: "staff",
        entityId: b.staffId,
      },
    }),
  ]);
  return NextResponse.json({ ok: true, message: "Salary saved." });
});

/**
 * Makes the month's payslips from each person's salary and their attendance: days not paid are
 * worked out and deducted automatically. With `refresh`, unpaid drafts are worked out again (for
 * example after attendance was corrected); paid payslips are never touched.
 */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...PAY_ROLES]);
  const { month, refresh } = z
    .object({ month: Month, refresh: z.boolean().default(false) })
    .parse(await req.json());
  if (month > todayIST().slice(0, 7))
    throw new HttpError(422, "future", "Payslips cannot be made for a future month.");
  const [structures, slips, staff] = await Promise.all([
    prisma.salaryStructure.findMany({ where: { tenantId } }),
    prisma.payslip.findMany({
      where: { tenantId, month },
      select: { staffId: true, status: true },
    }),
    prisma.staff.findMany({ where: { tenantId, status: "active" }, select: { id: true } }),
  ]);
  const state = new Map(slips.map((s) => [s.staffId, s.status]));
  const active = new Set(staff.map((s) => s.id));
  const todo = structures.filter(
    (s) =>
      active.has(s.staffId) &&
      (!state.has(s.staffId) || (refresh && state.get(s.staffId) === "draft")),
  );
  const att = await attendanceSummaries(
    tenantId,
    month,
    todo.map((s) => s.staffId),
  );
  const build = (s: (typeof todo)[number]) => {
    const earnings = linesOf(s.earnings);
    const a = att.get(s.staffId)!;
    const deductions = withAbsenceDeduction(earnings, linesOf(s.deductions), a);
    return {
      earnings: s.earnings,
      deductions: JSON.stringify(deductions),
      netPaise: Math.max(0, netOf(earnings, deductions)) * 100,
      attendance: JSON.stringify(a),
    };
  };
  await prisma.$transaction([
    ...todo.map((s) =>
      state.has(s.staffId)
        ? prisma.payslip.update({
            where: { staffId_month: { staffId: s.staffId, month } },
            data: build(s),
          })
        : prisma.payslip.create({ data: { tenantId, staffId: s.staffId, month, ...build(s) } }),
    ),
    prisma.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: refresh ? "payroll.refresh" : "payroll.generate",
        entity: "month",
        entityId: month,
      },
    }),
  ]);
  return NextResponse.json({
    ok: true,
    count: todo.length,
    message: `${todo.length} payslip(s) made from attendance.`,
  });
});
