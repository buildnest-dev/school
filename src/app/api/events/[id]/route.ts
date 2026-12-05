import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { ADMIN } from "@/server/extras";
import { assertSameOrigin, handle } from "@/server/http";

const Body = z.object({ status: z.enum(["planning", "confirmed", "done"]) });

export const PATCH = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId } = await requireTenant([...ADMIN]);
  const { id } = await ctx.params;
  const b = Body.parse(await req.json());
  const r = await prisma.eventPlan.updateMany({
    where: { id, tenantId },
    data: { status: b.status },
  });
  if (!r.count) throw new HttpError(404, "not_found", "Event not found.");
  return NextResponse.json({ ok: true, mode: "api", message: "Saved." });
});

export const DELETE = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId } = await requireTenant([...ADMIN]);
  const { id } = await ctx.params;
  const r = await prisma.eventPlan.deleteMany({ where: { id, tenantId } });
  if (!r.count) throw new HttpError(404, "not_found", "Event not found.");
  return NextResponse.json({ ok: true, mode: "api", message: "Event removed." });
});
