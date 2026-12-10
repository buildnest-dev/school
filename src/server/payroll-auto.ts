import { prisma } from "./db";
import { type PayLine } from "./payroll";

/** How a month of a person's attendance turned into pay. All of it is stored on the payslip. */
export interface AttendanceSummary {
  workingDays: number;
  present: number;
  late: number;
  halfDays: number;
  leave: number;
  absent: number;
  unmarked: number;
  /** Days of pay lost: each absence, half a day for each half day, and half a day for every 3 late marks. */
  unpaidDays: number;
}

const LATE_PER_HALF_DAY = 3;

const dayList = (month: string) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1, i + 1)));
};

/**
 * Working days are every day of the month except Sundays and the school's holidays. Only a day the
 * school marked as absent costs pay; a day nobody marked is shown as "unmarked" so it can be fixed
 * before the payslip is made, never silently charged.
 */
export async function attendanceSummaries(
  tenantId: string,
  month: string,
  staffIds: string[],
): Promise<Map<string, AttendanceSummary>> {
  const days = dayList(month);
  const first = days[0]!;
  const last = days[days.length - 1]!;
  const [holidays, marks] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: {
        tenantId,
        kind: "holiday",
        audience: { in: ["all", "staff"] },
        date: { gte: first, lte: last },
      },
      select: { date: true },
    }),
    prisma.staffAttendance.findMany({
      where: { tenantId, staffId: { in: staffIds }, date: { gte: first, lte: last } },
    }),
  ]);
  const off = new Set(holidays.map((h) => h.date.toISOString().slice(0, 10)));
  const working = days
    .filter((d) => d.getUTCDay() !== 0 && !off.has(d.toISOString().slice(0, 10)))
    .map((d) => d.toISOString().slice(0, 10));
  const workingSet = new Set(working);
  const out = new Map<string, AttendanceSummary>();
  for (const id of staffIds) {
    const mine = marks.filter(
      (m) => m.staffId === id && workingSet.has(m.date.toISOString().slice(0, 10)),
    );
    const count = (st: string) => mine.filter((m) => m.status === st).length;
    const late = count("late");
    const halfDays = count("half_day");
    const absent = count("absent");
    const unpaidDays = absent + halfDays * 0.5 + Math.floor(late / LATE_PER_HALF_DAY) * 0.5;
    out.set(id, {
      workingDays: working.length,
      present: count("present") + late,
      late,
      halfDays,
      leave: count("leave"),
      absent,
      unmarked: working.length - mine.length,
      unpaidDays,
    });
  }
  return out;
}

/**
 * The structure's own deductions plus one automatic line for days not paid:
 * (monthly earnings ÷ working days) × unpaid days, never more than the earnings.
 */
export function withAbsenceDeduction(
  earnings: PayLine[],
  deductions: PayLine[],
  a: AttendanceSummary,
): PayLine[] {
  const gross = earnings.reduce((s, x) => s + x.rupees, 0);
  if (!a.workingDays || a.unpaidDays <= 0 || gross <= 0) return deductions;
  const amount = Math.min(gross, Math.round((gross / a.workingDays) * a.unpaidDays));
  if (amount <= 0) return deductions;
  const label = `Unpaid days (${a.unpaidDays} day${a.unpaidDays === 1 ? "" : "s"})`;
  return [
    ...deductions.filter((d) => !d.label.startsWith("Unpaid days")),
    { label, rupees: amount },
  ];
}
