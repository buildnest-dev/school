import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";

/** DELETE: removes one section, only while no student has ever been in it. */
export const DELETE = handle(
  async (req: Request, ctx: { params: Promise<{ id: string; sectionId: string }> }) => {
    assertSameOrigin(req);
    const { tenantId, user } = await requireTenant(["school_owner", "principal"]);
    const { id, sectionId } = await ctx.params;
    const section = await prisma.section.findFirst({
      where: { id: sectionId, classId: id, tenantId },
      include: { class: { select: { name: true } } },
    });
    if (!section) throw new HttpError(404, "not_found", "Section not found.");
    const students = await prisma.student.count({ where: { tenantId, sectionId } });
    if (students > 0)
      throw new HttpError(
        409,
        "section_in_use",
        `${section.class.name} ${section.name} has ${students} student${students === 1 ? "" : "s"}. Move them first.`,
      );
    try {
      await prisma.section.delete({ where: { id: sectionId } });
    } catch {
      throw new HttpError(
        409,
        "section_in_use",
        "This section is used by records and cannot be removed.",
      );
    }
    await prisma.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: "section.delete",
        entity: "section",
        entityId: sectionId,
      },
    });
    return NextResponse.json({ ok: true, mode: "api" });
  },
);
