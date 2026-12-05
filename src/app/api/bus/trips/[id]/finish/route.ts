import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { BUS_DO, notifyRider, riderMessage, tripOr404 } from "@/server/bus";
import { assertSameOrigin, handle } from "@/server/http";

/**
 * POST: ends the trip. Morning: every child on the bus is marked as reached school. Evening: it
 * cannot end while a child is still on the bus. Anyone still "waiting" is marked not travelling.
 */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId } = await requireTenant([...BUS_DO]);
  const t = await tripOr404(tenantId, (await ctx.params).id);
  if (t.status !== "running") throw new HttpError(409, "ended", "This trip has already ended.");
  const riders = await prisma.busTripRider.findMany({
    where: { tripId: t.id },
    include: { student: { select: { name: true } } },
  });
  const onBus = riders.filter((r) => r.status === "boarded");
  if (t.direction === "to_home" && onBus.length)
    throw new HttpError(
      409,
      "children_on_bus",
      `${onBus.length} child${onBus.length === 1 ? " is" : "ren are"} still on the bus: ${onBus
        .map((r) => r.student.name)
        .join(", ")}. Mark them dropped first.`,
    );
  const now = new Date();
  await prisma.$transaction([
    ...(t.direction === "to_school"
      ? [
          prisma.busTripRider.updateMany({
            where: { tripId: t.id, status: "boarded" },
            data: { status: "at_school", at: now },
          }),
        ]
      : []),
    prisma.busTripRider.updateMany({
      where: { tripId: t.id, status: "waiting" },
      data: { status: "absent", at: now },
    }),
    prisma.busTrip.update({ where: { id: t.id }, data: { status: "ended", endedAt: now } }),
  ]);
  if (t.direction === "to_school")
    await Promise.all(
      onBus.map((r) =>
        notifyRider(
          tenantId,
          r.studentId,
          "Reached school",
          riderMessage(r.student.name, "at_school", t.direction),
        ),
      ),
    );
  return NextResponse.json({ ok: true, mode: "api", message: "Trip ended." });
});
