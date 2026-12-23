import { z } from "zod";
import { HttpError } from "./auth";
import { prisma } from "./db";
import { todayIST, toDay } from "./homework";

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

export const FEE_ROLES = ["school_owner", "principal", "accountant"] as const;
export const PAY_MODES = ["cash", "upi", "cheque", "dd", "netbanking", "card", "online"] as const;

/**
 * Call first in a transaction that reads a total and then adds to it. The empty update locks the row
 * until commit, so a second request waits and then sees the first one's money.
 */
export const lockInvoice = (tx: Tx, tenantId: string, id: string) =>
  tx.invoice.updateMany({ where: { id, tenantId }, data: { amountPaise: { increment: 0 } } });
export const lockPayment = (tx: Tx, tenantId: string, id: string) =>
  tx.payment.updateMany({ where: { id, tenantId }, data: { amountPaise: { increment: 0 } } });

/** Held until commit, so two requests cannot be given the same bill or admission number. */
export const lockNumbers = (tx: Tx, tenantId: string) =>
  tx.tenant.updateMany({ where: { id: tenantId }, data: { maxStudents: { increment: 0 } } });

/** A due date is a day in India: overdue starts the day after it. */
export const isPastDue = (dueOn: Date, now = new Date()) => dueOn < toDay(todayIST(now.getTime()));

/** Rupees with at most two decimals, converted to whole paise (no floating-point drift). */
export const rupees = z
  .number()
  .positive("Enter an amount above zero")
  .max(10_000_000, "That amount is too large")
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, "Use at most two decimals")
  .transform((v) => Math.round(v * 100));

/** INV-<year>-<0001...>. The unique index on (tenantId, number) guards against two at once. */
export async function nextInvoiceNo(tx: Tx, tenantId: string) {
  await lockNumbers(tx, tenantId);
  const prefix = `INV-${new Date().getUTCFullYear()}-`;
  const last = await tx.invoice.findFirst({
    where: { tenantId, number: { startsWith: prefix } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const n = last ? Number(last.number.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(n).padStart(5, "0")}`;
}

export async function invoiceOr404(tenantId: string, id: string) {
  const inv = await prisma.invoice.findFirst({
    where: { id, tenantId },
    include: { payments: true, student: { include: { guardian: true } } },
  });
  if (!inv) throw new HttpError(404, "not_found", "Invoice not found.");
  return inv;
}

export const paidOf = (inv: { payments: { amountPaise: number }[] }) =>
  inv.payments.reduce((s, p) => s + p.amountPaise, 0);

/** Amount after taking off percentages one after another, rounded to the nearest paise. */
export function netAfter(grossPaise: number, percents: number[]) {
  let v = grossPaise;
  for (const p of percents) v = Math.round(v * (1 - p / 100));
  return v;
}

/** RCPT-<year>-<00001...>; the caller retries if the unique index reports a clash. */
export async function nextReceiptNo(tx: Tx, tenantId: string) {
  const prefix = `RCPT-${new Date().getUTCFullYear()}-`;
  const last = await tx.payment.findFirst({
    where: { tenantId, receiptNo: { startsWith: prefix } },
    orderBy: { receiptNo: "desc" },
    select: { receiptNo: true },
  });
  const n = last?.receiptNo ? Number(last.receiptNo.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(n).padStart(5, "0")}`;
}

export const invoiceStatus = (
  amountPaise: number,
  paidPaise: number,
  dueOn: Date,
  now = new Date(),
) =>
  paidPaise >= amountPaise
    ? "paid"
    : isPastDue(dueOn, now)
      ? "overdue"
      : paidPaise > 0
        ? "partial"
        : "pending";
