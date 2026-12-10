import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";
import { forDesk, readDetails, type Desk } from "@/server/admission-form";

const DESK_OF: Record<string, Desk> = {
  school_owner: "office",
  principal: "office",
  vice_principal: "office",
  admission_officer: "office",
  accountant: "accountant",
  librarian: "librarian",
  transport: "transport",
  teacher: "teacher",
};

/**
 * Recently admitted students, each with the part of the admission file this person's desk needs:
 * the accountant sees fees and the family, the librarian only the family, transport only the
 * bus request and medical notes, the class teacher only their own class.
 */
export const GET = handle(async () => {
  const { tenantId, user } = await requireTenant(Object.keys(DESK_OF) as never);
  const desk = DESK_OF[user.role] ?? "office";

  const enrolled = await prisma.auditLog.findMany({
    where: { tenantId, action: "admission.enrol" },
    orderBy: { at: "desc" },
    take: 60,
    select: { entityId: true, at: true },
  });
  const when = new Map(enrolled.map((e) => [e.entityId, e.at]));

  let sectionIds: string[] | null = null;
  if (desk === "teacher") {
    const staff = await prisma.staff.findFirst({ where: { tenantId, userId: user.id } });
    const mine = staff
      ? await prisma.section.findMany({
          where: { tenantId, classTeacherId: staff.id },
          select: { id: true },
        })
      : [];
    sectionIds = mine.map((s) => s.id);
  }

  const students = await prisma.student.findMany({
    where: {
      tenantId,
      id: { in: [...when.keys()] as string[] },
      ...(desk === "transport" ? { needsBus: true } : {}),
      ...(sectionIds ? { sectionId: { in: sectionIds } } : {}),
    },
    include: { section: { include: { class: true } }, guardian: true, transport: true },
  });

  const items = students
    .map((s) => ({
      studentId: s.id,
      name: s.name,
      admissionNo: s.admissionNo,
      classSection: s.section ? `${s.section.class.name} ${s.section.name}` : "No class yet",
      admittedOn: (when.get(s.id) ?? new Date(0)).toISOString().slice(0, 10),
      needsBus: s.needsBus,
      hasSeat: !!s.transport,
      guardian: s.guardian ? { name: s.guardian.name, phone: s.guardian.phone } : null,
      file: forDesk(readDetails(s.profile), desk),
    }))
    .sort((a, b) => b.admittedOn.localeCompare(a.admittedOn));
  return NextResponse.json({ desk, items });
});
