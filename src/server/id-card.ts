import { prisma } from "./db";
import { dayStr } from "./homework";

/** What is printed on a student's identity card. Only fields that are safe to carry around. */
export async function idCardOf(tenantId: string, studentId: string) {
  const [student, year, tenant, photo, transport] = await Promise.all([
    prisma.student.findFirstOrThrow({
      where: { id: studentId, tenantId },
      include: { guardian: true, section: { include: { class: true } } },
    }),
    prisma.academicYear.findFirst({ where: { tenantId, current: true } }),
    prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } }),
    prisma.attachment.findFirst({
      where: { tenantId, entity: "student", entityId: studentId, mime: { startsWith: "image/" } },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    }),
    prisma.studentTransport.findFirst({ where: { tenantId, studentId } }),
  ]);
  return {
    id: student.id,
    name: student.name,
    admissionNo: student.admissionNo,
    classSection: student.section ? `${student.section.class.name} ${student.section.name}` : "",
    dob: student.dob ? dayStr(student.dob) : null,
    bloodGroup: student.bloodGroup,
    gender: student.gender,
    guardian: student.guardian?.name ?? null,
    guardianPhone: student.guardian?.phone ?? null,
    address: student.address,
    usesBus: Boolean(transport),
    photoId: photo?.id ?? null,
    validYear: year?.label ?? null,
    school: {
      name: tenant.name,
      address: tenant.address,
      phone: tenant.phone,
    },
    verifyCode: `${tenant.slug}:${student.admissionNo}`,
  };
}
