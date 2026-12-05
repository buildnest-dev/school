import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { STATE_LABEL, tripView } from "@/server/bus";
import { toDay, todayIST } from "@/server/homework";
import { handle } from "@/server/http";

/**
 * GET: where each of the family's children is on the bus today. A parent sees every child, a
 * student sees themself. A trip that is still running includes where the bus last said it was.
 */
export const GET = handle(async () => {
  const { tenantId, user } = await requireTenant(["parent", "student"]);
  const kids = await prisma.student.findMany({
    where: {
      tenantId,
      status: "active",
      ...(user.role === "parent" ? { guardian: { userId: user.id } } : { userId: user.id }),
    },
    include: { transport: { include: { route: { include: { vehicle: true } }, stop: true } } },
    orderBy: { name: "asc" },
  });
  const rides = await prisma.busTripRider.findMany({
    where: {
      tenantId,
      studentId: { in: kids.map((k) => k.id) },
      trip: { date: toDay(todayIST()) },
    },
    include: { trip: { include: { route: { include: { vehicle: true } } } } },
  });
  const items = kids.map((k) => ({
    id: k.id,
    name: k.name,
    usesBus: Boolean(k.transport),
    route: k.transport?.route.name ?? null,
    bus: k.transport?.route.vehicle?.regNo ?? null,
    stop: k.transport?.stop.name ?? null,
    pickupTime: k.transport?.stop.pickupTime ?? null,
    trips: rides
      .filter((r) => r.studentId === k.id)
      .sort((a, b) => a.trip.startedAt.getTime() - b.trip.startedAt.getTime())
      .map((r) => ({
        ...tripView(r.trip),
        childStatus: r.status,
        childStatusLabel: STATE_LABEL[r.status] ?? r.status,
        note: r.note,
        childAt: r.at?.toISOString() ?? null,
      })),
  }));
  return NextResponse.json({ items });
});
