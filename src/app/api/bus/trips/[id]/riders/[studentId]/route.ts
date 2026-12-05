import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { BUS_DO, notifyRider, RIDER_STATES, riderMessage, tripOr404 } from "@/server/bus";
import { assertSameOrigin, handle } from "@/server/http";

const Body = z.object({
  status: z.enum(RIDER_STATES),
  note: z.string().trim().max(200).optional(),
});

/** PATCH: the helper marks where a child is. The family is told at once. */
export const PATCH = handle(
  async (req: Request, ctx: { params: Promise<{ id: string; studentId: string }> }) => {
    assertSameOrigin(req);
    const { tenantId } = await requireTenant([...BUS_DO]);
    const { id, studentId } = await ctx.params;
    const b = Body.parse(await req.json());
    const trip = await tripOr404(tenantId, id);
    if (trip.status !== "running")
      throw new HttpError(409, "ended", "This trip has ended. Start it again to change a child.");
    const rider = await prisma.busTripRider.findFirst({
      where: { tripId: id, studentId },
      include: { student: { select: { name: true } } },
    });
    if (!rider) throw new HttpError(404, "not_found", "This child is not on this trip.");
    if (b.status === "left_midway" && !b.note)
      throw new HttpError(422, "note", "Write where the child left the bus.");
    if (rider.status === b.status && !b.note) return NextResponse.json({ ok: true, mode: "api" });
    await prisma.busTripRider.update({
      where: { id: rider.id },
      data: { status: b.status, note: b.note ?? null, at: new Date() },
    });
    if (b.status !== "waiting")
      await notifyRider(
        tenantId,
        studentId,
        b.status === "left_midway" ? "Please note: bus update" : "Bus update",
        riderMessage(rider.student.name, b.status, trip.direction, b.note),
      );
    return NextResponse.json({ ok: true, mode: "api" });
  },
);
