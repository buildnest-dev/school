import { z } from "zod";
import { prisma } from "./db";
import { AdmissionDetails } from "./admission-form";
import { dob, personName, phone } from "./validators";
import type { Admission, ClassLevel, Prisma } from "../generated/prisma/client";
import { HttpError } from "./auth";

export const STAGES = ["new", "documents", "review", "decision", "enrolled", "declined"] as const;
export type Stage = (typeof STAGES)[number];

/** Allowed moves. "enrolled" is not here: it is only reached through the admit endpoint. */
export const TRANSITIONS: Record<Stage, Stage[]> = {
  new: ["documents", "declined"],
  documents: ["review", "declined"],
  review: ["decision", "declined"],
  decision: ["declined"],
  enrolled: [],
  declined: [],
};

export const adminRow = (
  a: Admission & { applyingFor?: ClassLevel | null },
  className?: string,
) => ({
  id: a.id,
  formNo: a.formNo,
  studentName: a.studentName,
  applyingFor: className ?? "",
  guardian: a.guardianName,
  phone: a.guardianPhone,
  source: a.source,
  stage: a.stage as Stage,
  createdAt: a.createdAt.toISOString().slice(0, 10),
});

/** The next free form number: one more than the highest used, or than the number the school set. */
export async function nextFormNo(
  db: { admission: typeof prisma.admission; tenant: typeof prisma.tenant },
  tenantId: string,
) {
  const [t, top] = await Promise.all([
    db.tenant.findUnique({ where: { id: tenantId }, select: { admissionFormLast: true } }),
    db.admission.aggregate({ where: { tenantId }, _max: { formNo: true } }),
  ]);
  return Math.max(t?.admissionFormLast ?? 0, top._max.formNo ?? 0) + 1;
}

/** Is this form number already on another file of the school? */
export async function assertFormNoFree(tenantId: string, formNo: number, exceptId?: string) {
  const taken = await prisma.admission.findFirst({
    where: { tenantId, formNo, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    select: { id: true },
  });
  if (taken) throw new HttpError(409, "form_no_taken", `Form number ${formNo} is already used.`);
}

/** Creates an admission file with a form number: the one given, or the next free one. */
export async function createAdmission(
  tenantId: string,
  data: Omit<Prisma.AdmissionUncheckedCreateInput, "tenantId" | "formNo"> & { formNo?: number },
) {
  const { formNo: given, ...rest } = data;
  if (given) await assertFormNoFree(tenantId, given);
  for (let attempt = 0; ; attempt++) {
    const formNo = given ?? (await nextFormNo(prisma, tenantId));
    try {
      return await prisma.admission.create({ data: { ...rest, tenantId, formNo } });
    } catch (e) {
      // Two files saved at the same moment can pick the same number: try the next one.
      if (given || attempt >= 3) throw e;
    }
  }
}

export const EnquiryBody = z.object({
  /** Leave empty to take the next number; type one to use a number written on a paper form. */
  formNo: z.number().int().min(1).max(99_999_999).optional(),
  studentName: personName,
  dob: dob.optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  applyingForId: z.string().optional(),
  guardianName: personName,
  guardianPhone: phone,
  guardianEmail: z.string().trim().email().optional(),
  source: z.enum(["walk-in", "website", "referral", "phone", "other"]).default("walk-in"),
  notes: z.string().trim().max(1000).optional(),
  /** The full registration / admission / transport form. */
  details: AdmissionDetails.optional(),
});

/** Editing a file that is still open: any part of the enquiry may change. */
// .partial() keeps the default, which would overwrite the stored source on any edit that omits it.
export const EnquiryEdit = EnquiryBody.partial().extend({ source: EnquiryBody.shape.source.removeDefault().optional() });
