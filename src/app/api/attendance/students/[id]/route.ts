import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";

/** One student's attendance over the last 60 days, most recent first, for the principal's view. */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { tenantId } = await requireTenant(["school_owner", "principal", "vice_principal"]);
  const { id } = await ctx.params;
  const s = await prisma.student.findFirst({
    where: { id, tenantId },
    include: { section: { include: { class: true } } },
  });
  if (!s) throw new HttpError(404, "not_found", "Student not found.");
  const since = new Date(Date.now() - 60 * 86_400_000);
  const rows = await prisma.attendance.findMany({
    where: { tenantId, studentId: id, date: { gte: since } },
    orderBy: { date: "desc" },
  });
  const present = rows.filter((r) => r.status === "present" || r.status === "late").length;
  return NextResponse.json({
    student: { id: s.id, name: s.name, classSection: s.section ? `${s.section.class.name} ${s.section.name}` : "" },
    days: rows.map((r) => ({ date: r.date.toISOString().slice(0, 10), status: r.status })),
    present,
    absent: rows.filter((r) => r.status === "absent").length,
    late: rows.filter((r) => r.status === "late").length,
    pct: rows.length ? Math.round((present / rows.length) * 100) : null,
  });
});
