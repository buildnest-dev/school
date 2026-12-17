import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { sectionName } from "@/server/classes";
import { assertSameOrigin, handle } from "@/server/http";

const Body = z.object({ names: z.array(sectionName).min(1).max(10) });

/** POST: adds sections (A, B, C...) to a class; ones that exist are kept. */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal"]);
  const { id } = await ctx.params;
  const b = Body.parse(await req.json());
  const level = await prisma.classLevel.findFirst({
    where: { id, tenantId },
    include: { sections: true },
  });
  if (!level) throw new HttpError(404, "not_found", "Class not found.");
  const fresh = [...new Set(b.names)].filter((n) => !level.sections.some((s) => s.name === n));
  if (fresh.length)
    await prisma.section.createMany({
      data: fresh.map((name) => ({ tenantId, classId: id, name })),
    });
  await prisma.auditLog.create({
    data: { tenantId, userId: user.id, action: "section.add", entity: "classLevel", entityId: id },
  });
  return NextResponse.json({ ok: true, mode: "api", added: fresh.length }, { status: 201 });
});
