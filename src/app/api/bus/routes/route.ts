import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { BUS_DO, BUS_WATCH } from "@/server/bus";
import { toDay, todayIST } from "@/server/homework";
import { handle } from "@/server/http";

/** GET: every bus (route) with its vehicle, how many children ride it and today's trips. */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant([...new Set([...BUS_DO, ...BUS_WATCH])]);
  const [routes, trips] = await Promise.all([
    prisma.transportRoute.findMany({
      where: { tenantId, status: "active" },
      include: { vehicle: true, _count: { select: { riders: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.busTrip.findMany({ where: { tenantId, date: toDay(todayIST()) } }),
  ]);
  const items = routes.map((r) => ({
    id: r.id,
    name: r.name,
    bus: r.vehicle?.regNo ?? "No bus linked",
    riders: r._count.riders,
    trips: trips
      .filter((t) => t.routeId === r.id)
      .map((t) => ({ id: t.id, direction: t.direction, status: t.status, helper: t.helperName })),
  }));
  return NextResponse.json({ items, total: items.length, page: 1, pageSize: items.length });
});
