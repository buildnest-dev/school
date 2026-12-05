import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { BUS_DO, BUS_WATCH, DIRECTIONS, familyUserIds, tripView } from "@/server/bus";
import { toDay, todayIST } from "@/server/homework";
import { assertSameOrigin, handle } from "@/server/http";
import { notifyUsers } from "@/server/push";

/** GET: today's trips, with how many children are in each state. For the transport office. */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant([...BUS_WATCH]);
  const trips = await prisma.busTrip.findMany({
    where: { tenantId, date: toDay(todayIST()) },
    include: { route: { include: { vehicle: true } }, riders: true },
    orderBy: [{ status: "asc" }, { startedAt: "desc" }],
  });
  const items = trips.map((t) => {
    const count = (s: string) => t.riders.filter((r) => r.status === s).length;
    return {
      ...tripView(t),
      riders: t.riders.length,
      waiting: count("waiting"),
      boarded: count("boarded"),
      atSchool: count("at_school"),
      dropped: count("dropped"),
      leftMidway: count("left_midway"),
      absent: count("absent"),
    };
  });
  return NextResponse.json({ items, total: items.length, page: 1, pageSize: items.length });
});

const Body = z.object({ routeId: z.string().min(1), direction: z.enum(DIRECTIONS) });

/**
 * POST: the helper chooses the bus and starts the trip. If the trip is already running with
 * another helper (the helper changed), this helper takes it over. Every rider of the route gets a
 * row, and the families are told the bus has started.
 */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...BUS_DO]);
  const b = Body.parse(await req.json());
  const route = await prisma.transportRoute.findFirst({
    where: { id: b.routeId, tenantId, status: "active" },
    include: { riders: { include: { stop: true } }, vehicle: true },
  });
  if (!route) throw new HttpError(404, "not_found", "Bus not found.");
  const date = toDay(todayIST());
  const where = { routeId_date_direction: { routeId: route.id, date, direction: b.direction } };
  const existing = await prisma.busTrip.findUnique({ where });
  const trip = existing
    ? await prisma.busTrip.update({
        where: { id: existing.id },
        data: { helperUserId: user.id, helperName: user.name, status: "running", endedAt: null },
      })
    : await prisma.busTrip.create({
        data: {
          tenantId,
          routeId: route.id,
          date,
          direction: b.direction,
          helperUserId: user.id,
          helperName: user.name,
          riders: {
            create: route.riders.map((r) => ({
              tenantId,
              studentId: r.studentId,
              stopName: r.stop.name,
            })),
          },
        },
      });
  if (!existing) {
    const people = await familyUserIds(
      tenantId,
      route.riders.map((r) => r.studentId),
    );
    const everyone = [...people.values()].flat();
    await notifyUsers(tenantId, everyone, {
      title:
        b.direction === "to_school" ? "The school bus has started" : "The evening bus has started",
      body: `${route.name}${route.vehicle ? ` (${route.vehicle.regNo})` : ""}, with ${user.name}. Open Bus tracking to follow it.`,
      url: "/parent/bus",
    });
  }
  return NextResponse.json(
    { ok: true, mode: "api", id: trip.id, takenOver: Boolean(existing) },
    { status: existing ? 200 : 201 },
  );
});
