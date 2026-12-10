import { NextResponse } from "next/server";
import { HttpError, requireTenant } from "@/server/auth";
import { isMerit, TITLE } from "@/server/certificates";
import { prisma } from "@/server/db";
import { dayStr } from "@/server/extras";
import { handle } from "@/server/http";
import { RECORD_ROLES } from "@/server/student-record";

/**
 * One student's whole record in one place: marks by exam, prizes and activities, certificates and
 * attendance. Read-only, for every teacher, the principal, the vice principal and the owner.
 */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { tenantId } = await requireTenant([...RECORD_ROLES]);
  const { id } = await ctx.params;
  const s = await prisma.student.findFirst({
    where: { id, tenantId },
    include: { section: { include: { class: true } }, guardian: { select: { name: true } } },
  });
  if (!s) throw new HttpError(404, "not_found", "Student not found.");
  const [achievements, certs, marks, att] = await Promise.all([
    prisma.achievement.findMany({
      where: { tenantId, studentId: id },
      orderBy: { awardedOn: "desc" },
    }),
    prisma.certificate.findMany({
      where: { tenantId, studentId: id, status: "issued" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.mark.findMany({
      where: { tenantId, studentId: id, score: { not: null } },
      include: { exam: true, subject: true },
    }),
    prisma.attendance.groupBy({
      by: ["status"],
      where: { tenantId, studentId: id },
      _count: { _all: true },
    }),
  ]);
  const exams = new Map<
    string,
    { exam: string; subjects: { subject: string; score: number; max: number }[] }
  >();
  for (const m of marks) {
    const e = exams.get(m.examId) ?? { exam: m.exam.name, subjects: [] };
    e.subjects.push({ subject: m.subject.name, score: m.score ?? 0, max: m.exam.maxMarks });
    exams.set(m.examId, e);
  }
  const days = Object.fromEntries(att.map((a) => [a.status, a._count._all]));
  const total = att.reduce((n, a) => n + a._count._all, 0);
  const present = (days.present ?? 0) + (days.late ?? 0);
  return NextResponse.json({
    student: {
      id: s.id,
      name: s.name,
      admissionNo: s.admissionNo,
      classLabel: s.section ? `${s.section.class.name} ${s.section.name}` : "",
      guardian: s.guardian?.name ?? null,
    },
    attendance: { total, present, percent: total ? Math.round((present / total) * 100) : null },
    exams: [...exams.values()].map((e) => {
      const score = e.subjects.reduce((n, x) => n + x.score, 0);
      const max = e.subjects.reduce((n, x) => n + x.max, 0);
      return { ...e, score, max, percent: max ? Math.round((score / max) * 100) : null };
    }),
    achievements: achievements.map((a) => ({
      id: a.id,
      title: a.title,
      category: a.category,
      awardedOn: dayStr(a.awardedOn),
      note: a.note,
    })),
    certificates: certs.map((c) => ({
      id: c.id,
      title: TITLE[c.type] ?? c.type,
      merit: isMerit(c.type),
      serialNo: c.serialNo,
      issuedOn: dayStr(c.issuedOn),
    })),
  });
});
