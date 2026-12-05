import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { BUS_DO, BUS_WATCH, tripOr404, tripView } from "@/server/bus";
import { handle } from "@/server/http";

/** GET: one trip with every child in stop order, and where each child is. */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { tenantId } = await requireTenant([...new Set([...BUS_DO, ...BUS_WATCH])]);
  const t = await tripOr404(tenantId, (await ctx.params).id);
  const [riders, stops] = await Promise.all([
    prisma.busTripRider.findMany({
      where: { tripId: t.id },
      include: { student: { select: { name: true, admissionNo: true } } },
    }),
    prisma.routeStop.findMany({ where: { routeId: t.routeId } }),
  ]);
  const order = new Map(stops.map((s) => [s.name, s.sequence]));
  const rows = riders
    .map((r) => ({
      studentId: r.studentId,
      name: r.student.name,
      admissionNo: r.student.admissionNo,
      stop: r.stopName ?? "",
      sequence: order.get(r.stopName ?? "") ?? 999,
      status: r.status,
      note: r.note,
      at: r.at?.toISOString() ?? null,
    }))
    .sort((a, b) => a.sequence - b.sequence || a.name.localeCompare(b.name));
  return NextResponse.json({ ...tripView(t), riders: rows });
});
