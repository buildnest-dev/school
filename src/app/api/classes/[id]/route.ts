import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";

/** DELETE: removes a class with its sections and subjects. Only while no student has ever been in it. */
export const DELETE = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal"]);
  const { id } = await ctx.params;
  const level = await prisma.classLevel.findFirst({
    where: { id, tenantId },
    include: { sections: { select: { id: true } } },
  });
  if (!level) throw new HttpError(404, "not_found", "Class not found.");
  const students = await prisma.student.count({
    where: { tenantId, sectionId: { in: level.sections.map((s) => s.id) } },
  });
  if (students > 0)
    throw new HttpError(
      409,
      "class_in_use",
      `${level.name} has ${students} student${students === 1 ? "" : "s"}. Move them to another class first.`,
    );
  try {
    await prisma.classLevel.delete({ where: { id } });
  } catch {
    throw new HttpError(
      409,
      "class_in_use",
      `${level.name} is used by marks or records and cannot be removed.`,
    );
  }
  await prisma.auditLog.create({
    data: { tenantId, userId: user.id, action: "class.delete", entity: "classLevel", entityId: id },
  });
  return NextResponse.json({ ok: true, mode: "api" });
});
