import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { invoiceStatus, paidOf } from "@/server/fees";
import { handle } from "@/server/http";

/**
 * GET: one student's fees, and the fees of every brother and sister (same guardian record or the
 * same guardian phone number), with each child's balance and the family total.
 */
export const GET = handle(async (req: Request, ctx: { params: Promise<{ studentId: string }> }) => {
  const { tenantId } = await requireTenant(["school_owner", "principal", "accountant"]);
  const { studentId } = await ctx.params;
  const one = await prisma.student.findFirst({
    where: { id: studentId, tenantId },
    include: { guardian: true },
  });
  if (!one) throw new HttpError(404, "not_found", "Student not found.");
  const withFamily = new URL(req.url).searchParams.get("family") === "1";
  const phone = one.guardian?.phone;
  const kids = withFamily
    ? await prisma.student.findMany({
        where: {
          tenantId,
          status: "active",
          OR: [
            { id: one.id },
            ...(one.guardianId ? [{ guardianId: one.guardianId }] : []),
            ...(phone ? [{ guardian: { phone } }] : []),
          ],
        },
        orderBy: { admissionNo: "asc" },
      })
    : [one];
  const sections = await prisma.section.findMany({
    where: { tenantId, id: { in: kids.map((k) => k.sectionId).filter((x): x is string => !!x) } },
    include: { class: true },
  });
  const invoices = await prisma.invoice.findMany({
    where: { tenantId, studentId: { in: kids.map((k) => k.id) } },
    include: { payments: true },
    orderBy: { dueOn: "asc" },
  });
  const children = kids.map((k) => {
    const sec = sections.find((s) => s.id === k.sectionId);
    const rows = invoices
      .filter((i) => i.studentId === k.id)
      .map((i) => {
        const paid = paidOf(i);
        return {
          id: i.id,
          number: i.number,
          title: i.title,
          amount: i.amountPaise / 100,
          paid: paid / 100,
          balance: Math.max(0, i.amountPaise - paid) / 100,
          due: i.dueOn.toISOString().slice(0, 10),
          status: invoiceStatus(i.amountPaise, paid, i.dueOn),
        };
      });
    return {
      id: k.id,
      name: k.name,
      admissionNo: k.admissionNo,
      category: k.category,
      classSection: sec ? `${sec.class.name} ${sec.name}` : "",
      invoices: rows,
      balance: rows.reduce((s, r) => s + r.balance, 0),
    };
  });
  return NextResponse.json({
    guardian: one.guardian ? { name: one.guardian.name, phone: one.guardian.phone } : null,
    children,
    totalBalance: children.reduce((s, c) => s + c.balance, 0),
  });
});
