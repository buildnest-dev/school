import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { todayIST } from "@/server/homework";
import { assertSameOrigin, handle } from "@/server/http";
import { daysLate, LIB_MANAGE, loanInclude, loanView } from "@/server/library";

const Body = z.object({ days: z.number().int().min(1).max(30).default(7) }).default({ days: 7 });

/** Gives the borrower more days with the same book. Refused for a returned or overdue loan. */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...LIB_MANAGE]);
  const { id } = await ctx.params;
  const text = await req.text();
  const { days } = Body.parse(text ? JSON.parse(text) : undefined);
  const loan = await prisma.loan.findFirst({ where: { id, tenantId } });
  if (!loan) throw new HttpError(404, "not_found", "Loan not found.");
  if (loan.returnedOn) throw new HttpError(409, "returned", "This book was already returned.");
  const today = todayIST();
  if (daysLate(loan.dueOn, today) > 0)
    throw new HttpError(409, "overdue", "This book is overdue. Take it back first.");
  await prisma.loan.update({
    where: { id },
    data: { dueOn: new Date(loan.dueOn.getTime() + days * 86_400_000) },
  });
  await prisma.auditLog.create({
    data: { tenantId, userId: user.id, action: "library.renew", entity: "loan", entityId: id },
  });
  const done = await prisma.loan.findUniqueOrThrow({ where: { id }, include: loanInclude });
  return NextResponse.json({
    ok: true,
    mode: "api",
    message: `Due date moved by ${days} days.`,
    loan: loanView(done, today),
  });
});
