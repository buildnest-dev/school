import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";
import { parseDay } from "@/server/lib";
import { todayIST } from "@/server/homework";

/**
 * Attendance for the whole school on one day (?date=YYYY-MM-DD, default today), class by class,
 * with each class's percentage over the last 30 days and whether its sheet was submitted.
 */
export const GET = handle(async (req: Request) => {
  const { tenantId } = await requireTenant(["school_owner", "principal", "vice_principal"]);
  const date = new URL(req.url).searchParams.get("date") ?? todayIST();
  const day = parseDay(date);
  const since = new Date(day.getTime() - 29 * 86_400_000);
  const [sections, students, today, month, sheets, staff] = await Promise.all([
    prisma.section.findMany({
      where: { tenantId },
      include: { class: true },
      orderBy: [{ class: { name: "asc" } }, { name: "asc" }],
    }),
    prisma.student.groupBy({
      by: ["sectionId"],
      where: { tenantId, status: "active", sectionId: { not: null } },
      _count: true,
    }),
    prisma.attendance.groupBy({
      by: ["sectionId", "status"],
      where: { tenantId, date: day },
      _count: true,
    }),
    prisma.attendance.groupBy({
      by: ["sectionId", "status"],
      where: { tenantId, date: { gte: since, lte: day } },
      _count: true,
    }),
    prisma.attendanceSheet.findMany({ where: { tenantId, date: day } }),
    prisma.staff.findMany({ where: { tenantId }, select: { id: true, name: true } }),
  ]);
  const teacher = new Map(staff.map((t) => [t.id, t.name]));
  const count = new Map(students.map((s) => [s.sectionId!, s._count]));
  const tally = (rows: typeof today, id: string, status: string) =>
    rows.find((r) => r.sectionId === id && r.status === status)?._count ?? 0;
  const submitted = new Set(sheets.filter((s) => s.status === "submitted").map((s) => s.sectionId));
  const classes = sections
    .filter((s) => (count.get(s.id) ?? 0) > 0)
    .map((s) => {
      const total = count.get(s.id) ?? 0;
      const present = tally(today, s.id, "present");
      const late = tally(today, s.id, "late");
      const absent = tally(today, s.id, "absent");
      const mp = tally(month, s.id, "present") + tally(month, s.id, "late");
      const mt = mp + tally(month, s.id, "absent");
      return {
        sectionId: s.id,
        label: `${s.class.name} ${s.name}`,
        classTeacher: s.classTeacherId ? (teacher.get(s.classTeacherId) ?? null) : null,
        total,
        present,
        late,
        absent,
        marked: present + late + absent,
        submitted: submitted.has(s.id),
        monthPct: mt ? Math.round((mp / mt) * 100) : null,
      };
    });
  const sum = (k: "total" | "present" | "late" | "absent" | "marked") =>
    classes.reduce((t, c) => t + c[k], 0);
  const marked = sum("marked");
  return NextResponse.json({
    date,
    overall: {
      total: sum("total"),
      present: sum("present"),
      late: sum("late"),
      absent: sum("absent"),
      notMarked: sum("total") - marked,
      pct: marked ? Math.round(((sum("present") + sum("late")) / marked) * 100) : null,
      classesSubmitted: classes.filter((c) => c.submitted).length,
      classCount: classes.length,
    },
    classes,
  });
});
