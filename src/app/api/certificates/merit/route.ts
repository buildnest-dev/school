import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import {
  buildSnapshot,
  certInclude,
  certView,
  isUnique,
  MERIT_KINDS,
  nextSerial,
} from "@/server/certificates";
import { studentsFor } from "@/server/classwork";
import { prisma } from "@/server/db";
import { dayOf, isoDay } from "@/server/extras";
import { assertSameOrigin, handle } from "@/server/http";
import { todayIST } from "@/server/homework";

/** Teachers give sports and academic certificates; the principal side can too. */
const ROLES = ["school_owner", "principal", "vice_principal", "teacher"] as const;

/** Every merit certificate in the school (each one with its printable text), newest first, and who can be given one. */
export const GET = handle(async () => {
  const { tenantId, user } = await requireTenant([...ROLES]);
  const [rows, students] = await Promise.all([
    prisma.certificate.findMany({
      where: { tenantId, type: { in: [...MERIT_KINDS] }, status: "issued" },
      include: certInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 300,
    }),
    studentsFor(tenantId, user),
  ]);
  return NextResponse.json({
    students: students.map((s) => ({ id: s.id, name: s.name, classLabel: s.classLabel })),
    items: rows.map((c) => certView(c, true)),
  });
});

const Body = z.object({
  studentId: z.string().min(1),
  kind: z.enum(MERIT_KINDS),
  title: z.string().trim().min(3).max(120),
  awardedOn: isoDay,
  note: z.string().trim().max(300).default(""),
});

/**
 * Issues a merit certificate on the spot, with a serial number (e.g. SPT/2026/0004), and adds the
 * same prize to the student's achievements so teachers, the principal and the family all see it.
 * A teacher can only give one to a student they teach.
 */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([...ROLES]);
  const b = Body.parse(await req.json());
  if (!(await studentsFor(tenantId, user)).some((s) => s.id === b.studentId))
    throw new HttpError(404, "not_found", "Student not found.");
  const today = todayIST();
  const data = JSON.stringify(
    await buildSnapshot(tenantId, b.studentId, null, {
      kind: b.kind,
      title: b.title,
      awardedOn: b.awardedOn,
      note: b.note || undefined,
      issuedBy: user.name,
    }),
  );
  let id = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      id = await prisma.$transaction(async (tx) => {
        const serialNo = await nextSerial(tenantId, b.kind, Number(today.slice(0, 4)));
        const c = await tx.certificate.create({
          data: {
            tenantId,
            studentId: b.studentId,
            type: b.kind,
            status: "issued",
            requestedById: user.id,
            requestedByName: user.name,
            serialNo,
            issuedOn: dayOf(today),
            issuedByName: user.name,
            data,
          },
        });
        await tx.achievement.create({
          data: {
            tenantId,
            studentId: b.studentId,
            title: b.title,
            category: b.kind === "participation" ? "other" : b.kind,
            awardedOn: dayOf(b.awardedOn),
            note: `${b.note ? `${b.note} · ` : ""}Certificate ${serialNo}`,
            createdById: user.id,
          },
        });
        await tx.auditLog.create({
          data: {
            tenantId,
            userId: user.id,
            action: "certificate.merit",
            entity: "certificate",
            entityId: c.id,
          },
        });
        return c.id;
      });
      break;
    } catch (e) {
      if (!isUnique(e) || attempt === 2) throw e;
    }
  }
  const done = await prisma.certificate.findFirstOrThrow({ where: { id }, include: certInclude });
  return NextResponse.json(
    { ok: true, mode: "api", message: "Certificate issued.", certificate: certView(done, true) },
    { status: 201 },
  );
});

