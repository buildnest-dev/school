import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenant } from "@/server/auth";
import { nextFormNo } from "@/server/admissions";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";

const ROLES = ["school_owner", "principal", "vice_principal", "admission_officer"] as const;

/** GET: the last form number the school set and the number the next new form will get. */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant([...ROLES]);
  const t = await prisma.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: { admissionFormLast: true },
  });
  const top = await prisma.admission.aggregate({ where: { tenantId }, _max: { formNo: true } });
  return NextResponse.json({
    lastFormNo: t.admissionFormLast,
    highestOnForms: top._max.formNo ?? 0,
    nextFormNo: await nextFormNo(prisma, tenantId),
  });
});

const Body = z.object({ lastFormNo: z.number().int().min(0).max(99_999_998) });

/**
 * PUT: tell ZAQSA the last form number used so far (for example the last of last year). New forms,
 * from the website or the desk, continue from the next number. A file can still be given any
 * number by hand; the next number then follows the highest one used.
 */
export const PUT = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...ROLES]);
  const b = Body.parse(await req.json());
  await prisma.$transaction([
    prisma.tenant.update({ where: { id: tenantId }, data: { admissionFormLast: b.lastFormNo } }),
    prisma.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: "admission.formno",
        entity: "tenant",
        entityId: tenantId,
      },
    }),
  ]);
  return NextResponse.json({
    ok: true,
    lastFormNo: b.lastFormNo,
    nextFormNo: await nextFormNo(prisma, tenantId),
  });
});
