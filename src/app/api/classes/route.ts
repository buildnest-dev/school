import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { STAGES, sectionName } from "@/server/classes";
import { prisma, tenantDb } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";

export const GET = handle(async () => {
  const { tenantId } = await requireTenant([
    "school_owner",
    "principal",
    "vice_principal",
    "admission_officer",
    "teacher",
    "accountant",
  ]);
  const classes = await tenantDb(tenantId).classes.list();
  const counts = await prisma.student.groupBy({
    by: ["sectionId"],
    where: { tenantId, status: "active", sectionId: { not: null } },
    _count: { _all: true },
  });
  const inSection = new Map(counts.map((c) => [c.sectionId, c._count._all]));
  return NextResponse.json(
    classes.map((c) => ({
      id: c.id,
      name: c.name,
      stage: c.stage,
      sections: c.sections.map((s) => ({
        id: s.id,
        name: s.name,
        students: inSection.get(s.id) ?? 0,
        classTeacherId: s.classTeacherId,
      })),
      subjects: c.subjects.map((s) => ({ id: s.id, name: s.name })),
    })),
  );
});

const AddClass = z.object({
  name: z.string().trim().min(1).max(40),
  stage: z.enum(STAGES).default("primary"),
  sections: z.array(sectionName).min(1).max(10).default(["A"]),
});

/** POST: adds one class of the school's own (for example "Class 13" or "Montessori") with sections. */
export const POST = handle(async (req: Request) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant(["school_owner", "principal"]);
  const b = AddClass.parse(await req.json());
  if (await prisma.classLevel.findFirst({ where: { tenantId, name: b.name } }))
    throw new HttpError(409, "class_exists", `${b.name} already exists.`);
  const campus = await prisma.campus.findFirst({ where: { tenantId }, orderBy: { name: "asc" } });
  const last = await prisma.classLevel.findFirst({
    where: { tenantId },
    orderBy: { position: "desc" },
  });
  const created = await prisma.classLevel.create({
    data: {
      tenantId,
      campusId: campus?.id,
      name: b.name,
      stage: b.stage,
      position: (last?.position ?? -1) + 1,
      sections: { create: [...new Set(b.sections)].map((name) => ({ tenantId, name })) },
    },
  });
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId: user.id,
      action: "class.add",
      entity: "classLevel",
      entityId: created.id,
    },
  });
  return NextResponse.json({ ok: true, mode: "api", id: created.id }, { status: 201 });
});
