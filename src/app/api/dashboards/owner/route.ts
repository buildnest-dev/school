import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { paidOf } from "@/server/fees";
import { handle } from "@/server/http";
import { parseDay } from "@/server/lib";
import { linesOf, netOf } from "@/server/payroll";

const istToday = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
const LEADERS = ["principal", "vice_principal"] as const;
const ROLE_LABEL: Record<string, string> = {
  principal: "Principal",
  vice_principal: "Vice principal",
  teacher: "Teacher",
  accountant: "Accountant",
  librarian: "Librarian",
  driver: "Driver",
  admin: "Office",
  other: "Staff",
};

/**
 * The owner's whole-school picture for today: students and staff who came, who did not, the
 * principal's day, what the school pays in salaries, money in, admissions and what waits for a
 * decision. Owner only: salaries are private.
 */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant(["school_owner"]);
  const todayStr = istToday();
  const today = parseDay(todayStr);
  const tomorrow = new Date(today.getTime() + 86_400_000);
  const month = todayStr.slice(0, 7);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));

  const [
    studentTotal,
    marks,
    sections,
    staff,
    staffMarks,
    structures,
    slips,
    leaders,
    invoices,
    open,
    enrolled,
    decision,
    certs,
    refunds,
    leaves,
  ] = await Promise.all([
    prisma.student.count({ where: { tenantId, status: "active" } }),
    prisma.attendance.findMany({
      where: { tenantId, date: today },
      select: {
        status: true,
        sectionId: true,
        student: { select: { name: true } },
        section: { select: { name: true, class: { select: { name: true } } } },
      },
    }),
    prisma.section.findMany({
      where: { tenantId, students: { some: { status: "active" } } },
      select: { id: true, name: true, class: { select: { name: true } } },
    }),
    prisma.staff.findMany({
      where: { tenantId, status: "active" },
      select: { id: true, name: true, role: true, designation: true, userId: true },
      orderBy: { name: "asc" },
    }),
    prisma.staffAttendance.findMany({ where: { tenantId, date: today } }),
    prisma.salaryStructure.findMany({ where: { tenantId } }),
    prisma.payslip.findMany({ where: { tenantId, month } }),
    prisma.membership.findMany({
      where: { tenantId, role: { in: [...LEADERS] } },
      select: { userId: true, role: true, user: { select: { name: true } } },
    }),
    prisma.invoice.findMany({
      where: { tenantId, student: { status: "active" } },
      select: {
        amountPaise: true,
        dueOn: true,
        payments: { select: { amountPaise: true, paidOn: true } },
      },
    }),
    prisma.admission.count({ where: { tenantId, stage: { in: ["new", "documents", "review"] } } }),
    prisma.auditLog.count({
      where: { tenantId, action: "admission.enrol", at: { gte: monthStart } },
    }),
    prisma.admission.count({ where: { tenantId, stage: "decision" } }),
    prisma.certificate.count({ where: { tenantId, status: "requested" } }),
    prisma.refund.count({ where: { tenantId, status: "requested" } }),
    prisma.leaveRequest.count({ where: { tenantId, status: "pending" } }),
  ]);

  // Students
  const count = (s: string) => marks.filter((m) => m.status === s).length;
  const markedSections = new Set(marks.map((m) => m.sectionId));
  const students = {
    total: studentTotal,
    marked: marks.length,
    present: count("present"),
    late: count("late"),
    absent: count("absent"),
    leave: count("leave"),
    absentList: marks
      .filter((m) => m.status === "absent")
      .slice(0, 12)
      .map((m) => ({
        name: m.student.name,
        classLabel: `${m.section.class.name} ${m.section.name}`,
      })),
    classesNotMarked: sections
      .filter((s) => !markedSections.has(s.id))
      .map((s) => `${s.class.name} ${s.name}`)
      .slice(0, 20),
  };

  // Staff, with a status for everyone who has a record
  const stateOf = new Map(staffMarks.map((m) => [m.staffId, m.status]));
  const sCount = (s: string) => staff.filter((x) => stateOf.get(x.id) === s).length;
  const net = new Map(
    structures.map((s) => [s.staffId, netOf(linesOf(s.earnings), linesOf(s.deductions))]),
  );
  const staffByUser = new Map(staff.filter((s) => s.userId).map((s) => [s.userId!, s]));
  const leaderRows = leaders
    .map((l) => {
      const rec = staffByUser.get(l.userId);
      return {
        name: l.user.name,
        role: ROLE_LABEL[l.role] ?? l.role,
        status: rec ? (stateOf.get(rec.id) ?? "not_marked") : "no_record",
        salary: rec ? (net.get(rec.id) ?? null) : null,
      };
    })
    .sort((a, b) => (a.role === "Principal" ? -1 : b.role === "Principal" ? 1 : 0));

  // Pay
  const bill = structures.reduce((n, s) => n + (net.get(s.staffId) ?? 0), 0);
  const slipTotal = (st: string) =>
    slips.filter((s) => s.status === st).reduce((n, s) => n + s.netPaise / 100, 0);
  const leaderIds = new Set(leaders.map((l) => l.userId));
  const people = staff
    .filter((s) => net.has(s.id))
    .map((s) => ({
      name: s.name,
      role:
        (s.userId && leaderIds.has(s.userId)
          ? leaders.find((l) => l.userId === s.userId)?.role === "principal"
            ? "Principal"
            : "Vice principal"
          : (s.designation ?? ROLE_LABEL[s.role])) ?? "Staff",
      net: net.get(s.id) ?? 0,
    }))
    .sort((a, b) => b.net - a.net)
    .slice(0, 15);

  // Money
  let outstanding = 0;
  let overdue = 0;
  let collectedMonth = 0;
  let collectedToday = 0;
  for (const i of invoices) {
    const due = i.amountPaise - paidOf(i);
    if (due > 0) {
      outstanding += due;
      if (i.dueOn < today) overdue++;
    }
    for (const p of i.payments) {
      if (p.paidOn >= monthStart) collectedMonth += p.amountPaise;
      if (p.paidOn >= today && p.paidOn < tomorrow) collectedToday += p.amountPaise;
    }
  }

  return NextResponse.json({
    date: todayStr,
    students,
    staff: {
      total: staff.length,
      present: sCount("present"),
      late: sCount("late"),
      halfDay: sCount("half_day"),
      leave: sCount("leave"),
      absent: sCount("absent"),
      notMarked: staff.filter((x) => !stateOf.has(x.id)).length,
      leaders: leaderRows,
      absentList: staff
        .filter((x) => ["absent", "leave", "half_day"].includes(stateOf.get(x.id) ?? ""))
        .slice(0, 12)
        .map((x) => ({
          name: x.name,
          role: x.designation ?? ROLE_LABEL[x.role] ?? "Staff",
          status: stateOf.get(x.id)!,
        })),
    },
    pay: {
      month,
      monthlyBill: bill,
      paid: slipTotal("paid"),
      draft: slipTotal("draft"),
      slips: slips.length,
      people,
    },
    money: {
      collectedToday: collectedToday / 100,
      collectedMonth: collectedMonth / 100,
      outstanding: outstanding / 100,
      overdueInvoices: overdue,
    },
    admissions: { open, enrolledThisMonth: enrolled, readyToAdmit: decision },
    approvals: { certificates: certs, refunds, leave: leaves },
  });
});
