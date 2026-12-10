import { NextResponse } from "next/server";
import { requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { handle } from "@/server/http";
import { RECORD_ROLES } from "@/server/student-record";

/** Students to pick from: the whole school, current students only. */
export const GET = handle(async () => {
  const { tenantId } = await requireTenant([...RECORD_ROLES]);
  const rows = await prisma.student.findMany({
    where: { tenantId, status: "active" },
    select: {
      id: true,
      name: true,
      admissionNo: true,
      section: { select: { name: true, class: { select: { name: true } } } },
    },
    orderBy: { name: "asc" },
    take: 2000,
  });
  return NextResponse.json({
    students: rows.map((s) => ({
      id: s.id,
      name: s.name,
      admissionNo: s.admissionNo,
      classLabel: s.section ? `${s.section.class.name} ${s.section.name}` : "",
    })),
  });
});
