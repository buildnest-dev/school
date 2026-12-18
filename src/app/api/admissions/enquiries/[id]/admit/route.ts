import { NextResponse } from "next/server";
import { z } from "zod";
import { announceAdmission, informedText } from "@/server/admission-alerts";
import { readDetails } from "@/server/admission-form";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import { assertSameOrigin, handle } from "@/server/http";
import { sectionOr404 } from "@/server/lib";
import { assertRoomForStudents, nextAdmissionNo } from "@/server/students";

/** needsBus is optional: when left out, the bus choice written on the form is used. */
const BLOOD = new Set(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);

const Body = z.object({ sectionId: z.string().min(1), needsBus: z.boolean().optional() });

/**
 * Enrols an enquiry that has reached "decision": creates the guardian and student, links them,
 * and marks the enquiry enrolled, all in one transaction. Admitting twice is refused (409).
 */
export const POST = handle(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([
    "school_owner",
    "principal",
    "vice_principal",
    "admission_officer",
  ]);
  const { id } = await ctx.params;
  const { sectionId, needsBus: busChoice } = Body.parse(await req.json());
  await sectionOr404(tenantId, sectionId);

  await assertRoomForStudents(tenantId);
  const student = await prisma.$transaction(async (tx) => {
    // Claim the enquiry first (conditional update) so two concurrent admits cannot both succeed.
    const claimed = await tx.admission.updateMany({
      where: { id, tenantId, stage: "decision", studentId: null },
      data: { stage: "enrolled" },
    });
    if (claimed.count === 0) {
      const a = await tx.admission.findFirst({ where: { id, tenantId } });
      if (!a) throw new HttpError(404, "not_found", "Enquiry not found.");
      if (a.stage === "enrolled")
        throw new HttpError(409, "already_enrolled", "This student is already enrolled.");
      throw new HttpError(409, "not_ready", "Move the enquiry to the decision stage first.");
    }
    const a = await tx.admission.findFirstOrThrow({ where: { id, tenantId } });
    const d = readDetails(a.details);
    const needsBus = busChoice ?? d.transport?.required ?? false;
    // The parent named first on the form becomes the guardian record the fee ledger and parent
    // login use; the other parent stays in the admission file.
    const relation =
      d.father?.name === a.guardianName
        ? "father"
        : d.mother?.name === a.guardianName
          ? "mother"
          : "guardian";
    const g = await tx.guardian.create({
      data: {
        tenantId,
        name: a.guardianName,
        relation,
        phone: a.guardianPhone,
        email: a.guardianEmail,
      },
    });
    const addr = d.address ?? {};
    const address = [addr.permanent, addr.village, addr.district, addr.state, addr.pin]
      .filter(Boolean)
      .join(", ");
    const bloodGroup = BLOOD.has(d.student?.bloodGroup ?? "") ? d.student?.bloodGroup : null;
    const s = await tx.student.create({
      data: {
        tenantId,
        admissionNo: await nextAdmissionNo(tx, tenantId),
        name: a.studentName,
        dob: a.dob,
        gender: a.gender,
        sectionId,
        needsBus,
        guardianId: g.id,
        bloodGroup,
        category: d.student?.category ?? null,
        motherTongue: d.student?.motherTongue ?? null,
        religion: d.student?.religion ?? null,
        aadhaarLast4: d.student?.aadhaarLast4 || null,
        penNumber: d.student?.penNumber || null,
        apaarId: d.student?.apaarId || null,
        address: address || null,
        profile: a.details,
      },
    });
    // The photo and certificates kept with the admission file go with the student.
    const kept = await tx.attachment.findMany({
      where: { tenantId, entity: "admission", entityId: id },
    });
    for (const f of kept)
      await tx.attachment.create({
        data: {
          tenantId,
          entity: "student",
          entityId: s.id,
          name: f.name,
          mime: f.mime,
          size: f.size,
          bytes: f.bytes,
          uploadedById: f.uploadedById,
        },
      });
    await tx.admission.update({ where: { id }, data: { studentId: s.id } });
    await tx.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: "admission.enrol",
        entity: "student",
        entityId: s.id,
      },
    });
    return s;
  });
  const told = await announceAdmission(tenantId, student.id);
  return NextResponse.json(
    {
      ok: true,
      mode: "api",
      id: student.id,
      admissionNo: student.admissionNo,
      message: `Student enrolled. ${informedText(told)}`,
      ...told,
    },
    { status: 201 },
  );
});
