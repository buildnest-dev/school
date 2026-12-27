import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";

/**
 * Hands every submitted mark sheet of an exam back to its teacher as a draft, so a mistake found
 * after submitting can be corrected. Published results must be hidden first, and any approval is
 * withdrawn, so the corrected marks go through approval again.
 */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal", "vice_principal"]);
  const { id } = await ctx.params;
  const exam = await prisma.exam.findFirst({ where: { id, tenantId } });
  if (!exam) throw new HttpError(404, "not_found", "Exam not found.");
  if (exam.published)
    throw new HttpError(409, "published", "Hide the results before reopening the marks.");

  const [reopened] = await prisma.$transaction([
    prisma.markSheet.updateMany({
      where: { tenantId, examId: id, status: "submitted" },
      data: { status: "draft" },
    }),
    prisma.exam.update({ where: { id }, data: { approvedAt: null, approvedById: null } }),
    prisma.auditLog.create({
      data: { tenantId, userId: user.id, action: "exam.reopen", entity: "exam", entityId: id },
    }),
  ]);
  return NextResponse.json({
    ok: true,
    mode: "api",
    message: reopened.count
      ? `${reopened.count} mark sheet(s) reopened. Teachers can edit them again.`
      : "No submitted marks to reopen.",
  });
});
