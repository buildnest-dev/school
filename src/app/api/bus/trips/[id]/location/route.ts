import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { BUS_DO, tripOr404 } from "@/server/bus";
import { assertSameOrigin, handle } from "@/server/http";

const Body = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

/** POST: the helper's phone shares where the bus is. Only the helper on the trip may do this. */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...BUS_DO]);
  const t = await tripOr404(tenantId, (await ctx.params).id);
  if (t.status !== "running") throw new HttpError(409, "ended", "This trip has ended.");
  if (t.helperUserId !== user.id)
    throw new HttpError(403, "not_your_trip", "Another helper has taken over this bus.");
  const b = Body.parse(await req.json());
  await prisma.busTrip.update({
    where: { id: t.id },
    data: { lat: b.lat, lng: b.lng, locAt: new Date() },
  });
  return NextResponse.json({ ok: true, mode: "api" });
});
