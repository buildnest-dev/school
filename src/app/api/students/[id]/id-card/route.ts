import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";
import { idCardOf } from "@/server/id-card";

/** The identity card of one student, for the school office. */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { tenantId } = await requireTenant([
    "school_owner",
    "principal",
    "vice_principal",
    "admission_officer",
    "reception",
  ]);
  const { id } = await ctx.params;
  if (!(await prisma.student.findFirst({ where: { id, tenantId }, select: { id: true } })))
    throw new HttpError(404, "not_found", "Student not found.");
  return NextResponse.json(await idCardOf(tenantId, id));
});
