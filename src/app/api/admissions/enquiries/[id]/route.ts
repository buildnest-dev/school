import { NextResponse } from "next/server";
import { z } from "zod";
import { HttpError, requireTenant } from "@/server/auth";
import { prisma } from "@/server/db";
import {
  assertFormNoFree,
  EnquiryEdit,
  STAGES,
  TRANSITIONS,
  type Stage,
} from "@/server/admissions";
import { readDetails } from "@/server/admission-form";
import { assertSameOrigin, handle } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

const Body = EnquiryEdit.extend({ stage: z.enum(STAGES).optional() });

const VIEW = [
  "school_owner",
  "principal",
  "vice_principal",
  "admission_officer",
  "reception",
] as const;

/** One enquiry with its whole form, to open it for editing. */
export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { tenantId } = await requireTenant([...VIEW]);
  const { id } = await ctx.params;
  const a = await prisma.admission.findFirst({ where: { id, tenantId } });
  if (!a) throw new HttpError(404, "not_found", "Enquiry not found.");
  return NextResponse.json({
    id: a.id,
    formNo: a.formNo,
    stage: a.stage,
    studentId: a.studentId,
    studentName: a.studentName,
    dob: a.dob ? a.dob.toISOString().slice(0, 10) : "",
    gender: a.gender ?? "",
    applyingForId: a.applyingForId ?? "",
    guardianName: a.guardianName,
    guardianPhone: a.guardianPhone,
    guardianEmail: a.guardianEmail ?? "",
    source: a.source,
    notes: a.notes ?? "",
    details: readDetails(a.details),
  });
});

/** Moves an enquiry along the pipeline. Skipping steps, reopening and "enrolled" are all refused here. */
export const PATCH = handle(async (req: Request, ctx: Ctx) => {
  assertSameOrigin(req);
  const { tenantId, user } = await requireTenant([
    "school_owner",
    "principal",
    "vice_principal",
    "admission_officer",
  ]);
  const { id } = await ctx.params;
  const b = Body.parse(await req.json());
  const a = await prisma.admission.findFirst({ where: { id, tenantId } });
  if (!a) throw new HttpError(404, "not_found", "Enquiry not found.");

  if (b.stage && b.stage !== a.stage) {
    if (b.stage === "enrolled")
      throw new HttpError(422, "use_admit", "Use the admit action to enrol a student.");
    if (!TRANSITIONS[a.stage as Stage].includes(b.stage))
      throw new HttpError(409, "bad_transition", `Cannot move from ${a.stage} to ${b.stage}.`);
  }
  const { stage, details, dob: dobIn, formNo, ...fields } = b;
  if (formNo !== undefined && formNo !== a.formNo) await assertFormNoFree(tenantId, formNo, id);
  if (a.stage === "enrolled" || a.stage === "declined")
    if (Object.keys(fields).length || details || dobIn || formNo !== undefined)
      throw new HttpError(409, "closed", "This file is closed and cannot be edited.");
  await prisma.$transaction([
    prisma.admission.update({
      where: { id },
      data: {
        ...fields,
        ...(formNo !== undefined ? { formNo } : {}),
        stage,
        ...(dobIn !== undefined ? { dob: dobIn ? new Date(dobIn) : null } : {}),
        ...(details ? { details: JSON.stringify(details) } : {}),
      },
    }),
    prisma.auditLog.create({
      data: {
        tenantId,
        userId: user.id,
        action: `admission.${stage ?? "edit"}`,
        entity: "admission",
        entityId: id,
      },
    }),
  ]);
  return NextResponse.json({ ok: true, mode: "api", id, message: "Updated." });
});
