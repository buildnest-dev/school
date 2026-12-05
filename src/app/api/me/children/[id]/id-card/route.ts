import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { handle } from "@/server/http";
import { idCardOf } from "@/server/id-card";
import { childFor } from "@/server/portal";

/** A parent's child, or a student's own identity card. Anyone else gets a 404. */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { tenantId, user } = await requireTenant(["parent", "student"]);
  const child = await childFor(tenantId, user, (await ctx.params).id);
  return NextResponse.json(await idCardOf(tenantId, child.id));
});
