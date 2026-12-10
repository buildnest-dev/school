import { z } from "zod";

/**
 * The admission cell's paper forms (Registration, Admission, Transport) as one record. It is kept
 * as JSON on the enquiry while the file is being built, and copied to the student when admitted.
 * Every field is optional text so a half-filled form can always be saved; the few fields that
 * must exist (child, parent, phone) are real columns checked by the enquiry itself.
 */
const t = (max = 200) => z.string().trim().max(max).optional();
const person = z.object({ name: t(80), relation: t(40), mobile: t(20) }).partial();

export const DOCUMENTS = [
  { key: "birth", label: "Birth certificate" },
  { key: "tc", label: "Transfer certificate (if transfer)" },
  { key: "marksheet", label: "Previous marksheet / report card" },
  { key: "student_photo", label: "Student photographs" },
  { key: "parent_photo", label: "Parent / guardian photographs" },
  { key: "address_proof", label: "Address proof" },
  { key: "caste", label: "Caste certificate (if applicable)" },
  { key: "apaar", label: "APAAR ID (if available)" },
] as const;

export const AdmissionDetails = z.object({
  student: z
    .object({
      nationality: t(60),
      motherTongue: t(60),
      category: z.enum(["General", "OBC", "SC", "ST", "EWS"]).optional(),
      religion: t(60),
      bloodGroup: t(5),
      placeOfBirth: t(100),
      aadhaarLast4: z
        .string()
        .regex(/^\d{4}$/, "Enter only the last 4 digits of the Aadhaar number")
        .optional()
        .or(z.literal("")),
      apaarId: t(40),
      penNumber: t(40),
      identification: t(200),
      photo: z.enum(["attached", "pending"]).optional(),
    })
    .partial()
    .optional(),
  academic: z
    .object({
      admissionType: z.enum(["new", "transfer"]).optional(),
      medium: t(40),
      secondLanguage: t(40),
      thirdLanguage: t(40),
      stream: t(60),
      previousSchool: t(120),
      previousSchoolAddress: t(200),
      previousBoard: t(40),
      previousClass: t(40),
      lastResult: t(100),
    })
    .partial()
    .optional(),
  father: z
    .object({ name: t(80), qualification: t(80), occupation: t(80), mobile: t(20), email: t(120) })
    .partial()
    .optional(),
  mother: z
    .object({ name: t(80), qualification: t(80), occupation: t(80), mobile: t(20), email: t(120) })
    .partial()
    .optional(),
  guardian: z
    .object({ name: t(80), relation: t(60), contact: t(60) })
    .partial()
    .optional(),
  family: z
    .object({ income: t(40), emergencyPreferred: t(60) })
    .partial()
    .optional(),
  address: z
    .object({
      permanent: t(300),
      correspondence: t(300),
      village: t(80),
      district: t(80),
      state: t(80),
      pin: t(10),
    })
    .partial()
    .optional(),
  medical: z
    .object({
      condition: t(300),
      allergy: t(300),
      medication: t(300),
      doctor: t(120),
      emergencyName: t(80),
      emergencyPhone: t(20),
    })
    .partial()
    .optional(),
  documents: z.array(z.enum(DOCUMENTS.map((d) => d.key) as [string, ...string[]])).optional(),
  documentsOther: t(120),
  originalsVerified: z.boolean().optional(),
  declaration: z
    .object({ agreed: z.boolean().optional(), name: t(80), relation: t(40), date: t(12) })
    .partial()
    .optional(),
  office: z
    .object({
      testDate: t(12),
      remarks: t(500),
      feeCategory: t(80),
      verifiedBy: t(80),
      receivedBy: t(80),
    })
    .partial()
    .optional(),
  transport: z
    .object({
      required: z.boolean().optional(),
      pickupPoint: t(120),
      dropPoint: t(120),
      pickupAddress: t(300),
      landmark: t(120),
      trips: z.enum(["both", "pickup", "drop"]).optional(),
      startDate: t(12),
      instructions: t(300),
      alternateMobile: t(20),
      person1: person.optional(),
      person2: person.optional(),
      specialAssistance: t(200),
      emergencyInstructions: t(300),
    })
    .partial()
    .optional(),
});
export type AdmissionDetails = z.infer<typeof AdmissionDetails>;

export function readDetails(raw: string | null | undefined): AdmissionDetails {
  if (!raw) return {} as AdmissionDetails;
  try {
    const r = AdmissionDetails.safeParse(JSON.parse(raw));
    return r.success ? r.data : ({} as AdmissionDetails);
  } catch {
    return {} as AdmissionDetails;
  }
}

/** The desks and what each one may see of a student's admission file. */
export const DESK_SECTIONS = {
  office: [
    "student",
    "academic",
    "father",
    "mother",
    "guardian",
    "family",
    "address",
    "medical",
    "documents",
    "office",
    "transport",
  ],
  accountant: ["father", "mother", "guardian", "family", "office", "transport"],
  librarian: ["father", "mother", "guardian"],
  transport: ["father", "mother", "guardian", "address", "medical", "transport"],
  teacher: ["student", "academic", "father", "mother", "guardian", "address", "medical"],
} as const;
export type Desk = keyof typeof DESK_SECTIONS;

/** Only the sections this desk needs: a librarian has no business reading medical notes. */
export function forDesk(d: AdmissionDetails, desk: Desk): Partial<AdmissionDetails> {
  const out: Record<string, unknown> = {};
  for (const k of DESK_SECTIONS[desk]) {
    const v = (d as Record<string, unknown>)[k];
    if (v !== undefined) out[k] = v;
  }
  return out as Partial<AdmissionDetails>;
}
