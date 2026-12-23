import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { like, prisma } from "@/server/db";
import { invoiceStatus, nextInvoiceNo, paidOf, rupees } from "@/server/fees";
import { assertSameOrigin, handle } from "@/server/http";
import { idempotent } from "@/server/idempotency";

const CreateBody = z.object({
  studentId: z.string().min(1),
  title: z.string().trim().min(2).max(80),
  amount: rupees,
  dueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD"),
});

/** POST: raises one invoice for a student in the current academic year. */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal", "accountant"]);
  const raw: unknown = await req.json();
  const b = CreateBody.parse(raw);
  if (Number.isNaN(Date.parse(b.dueOn)))
    throw new HttpError(422, "bad_date", "That date does not exist.");
  return idempotent(req, tenantId, "invoice.create", raw, async () => {
    const student = await prisma.student.findFirst({
      where: { id: b.studentId, tenantId, status: "active" },
    });
    if (!student) throw new HttpError(404, "not_found", "Active student not found.");
    const year = await prisma.academicYear.findFirst({ where: { tenantId, current: true } });
    if (!year) throw new HttpError(409, "no_year", "Set the current academic year first.");
    const inv = await prisma.$transaction(async (tx) => {
      const i = await tx.invoice.create({
        data: {
          tenantId,
          yearId: year.id,
          studentId: student.id,
          number: await nextInvoiceNo(tx, tenantId),
          title: b.title,
          amountPaise: b.amount,
          dueOn: new Date(`${b.dueOn}T00:00:00Z`),
        },
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          userId: user.id,
          action: "invoice.create",
          entity: "invoice",
          entityId: i.id,
        },
      });
      return i;
    });
    return { status: 201, body: { ok: true, mode: "api", id: inv.id, number: inv.number } };
  });
});

/** Amounts are stored in paise; the API returns rupees (the shape the frontend already uses). */
export const GET = handle(async (req: Request) => {
  const { tenantId } = await requireTenant(["school_owner", "principal", "accountant"]);
  const sp = new URL(req.url).searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? 10) || 10));
  const q = sp.get("q")?.trim();
  const studentId = sp.get("studentId") || undefined;
  const where = {
    tenantId,
    ...(studentId ? { studentId } : {}),
    ...(q ? { OR: [{ number: like(q) }, { student: { name: like(q) } }] } : {}),
  };
  const wanted = sp.get("filter[status]");
  const orderBy = [{ dueOn: "asc" as const }, { number: "asc" as const }];
  const skip = (page - 1) * pageSize;
  // The status comes from the payments, so filtering by it reads the amounts of every bill first;
  // the full details are still loaded for one page only.
  let ids: string[] | undefined;
  let total: number;
  if (wanted) {
    const slim = await prisma.invoice.findMany({
      where,
      orderBy,
      select: {
        id: true,
        amountPaise: true,
        dueOn: true,
        payments: { select: { amountPaise: true } },
      },
    });
    const hit = slim.filter((i) => invoiceStatus(i.amountPaise, paidOf(i), i.dueOn) === wanted);
    total = hit.length;
    ids = hit.slice(skip, skip + pageSize).map((i) => i.id);
  } else total = await prisma.invoice.count({ where });
  const rows = await prisma.invoice.findMany({
    where: ids ? { tenantId, id: { in: ids } } : where,
    orderBy,
    ...(ids ? {} : { skip, take: pageSize }),
    include: { payments: true, student: { include: { section: { include: { class: true } } } } },
  });
  const items = rows.map((i) => {
    const paid = i.payments.reduce((s, p) => s + p.amountPaise, 0);
    const status = invoiceStatus(i.amountPaise, paid, i.dueOn);
    return {
      id: i.id,
      number: i.number,
      studentName: i.student.name,
      classSection: i.student.section
        ? `${i.student.section.class.name} ${i.student.section.name}`
        : "",
      term: i.title,
      amount: i.amountPaise / 100,
      paid: paid / 100,
      due: i.dueOn.toISOString().slice(0, 10),
      status,
    };
  });
  return NextResponse.json({ items, total, page, pageSize });
});
