"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiRequest } from "@/lib/api/client";
import { AdmissionFiles, saveAdmissionFiles, type AdmissionKind } from "./admission-files";
import { AdmissionPreview } from "./admission-preview";

/** Same list as server/admission-form.ts (kept here so the browser bundle stays free of server code). */
const DOCUMENTS = [
  ["birth", "Birth certificate"],
  ["tc", "Transfer certificate (if transfer)"],
  ["marksheet", "Previous marksheet / report card"],
  ["student_photo", "Student photographs"],
  ["parent_photo", "Parent / guardian photographs"],
  ["address_proof", "Address proof"],
  ["caste", "Caste certificate (if applicable)"],
  ["apaar", "APAAR ID (if available)"],
] as const;

type Obj = Record<string, unknown>;
const get = (o: Obj, path: string): string => {
  const v = path.split(".").reduce<unknown>((a, k) => (a as Obj | undefined)?.[k], o);
  return typeof v === "string" ? v : "";
};
const put = (o: Obj, path: string, value: unknown): Obj => {
  const [head, ...rest] = path.split(".");
  if (!head) return o;
  if (!rest.length) return { ...o, [head]: value };
  return { ...o, [head]: put((o[head] as Obj | undefined) ?? {}, rest.join("."), value) };
};

interface ClassRow {
  id: string;
  name: string;
}

const GENDERS = ["male", "female", "other"];
const CATEGORIES = ["General", "OBC", "SC", "ST", "EWS"];
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const BOARDS = ["CBSE", "CISCE", "State board", "Other"];

type Spec = {
  p: string;
  label: string;
  type?: "text" | "date" | "tel" | "email" | "select" | "textarea";
  options?: string[];
  hint?: string;
  wide?: boolean;
};

const STUDENT: Spec[] = [
  { p: "student.nationality", label: "Nationality" },
  { p: "student.motherTongue", label: "Mother tongue" },
  { p: "student.category", label: "Category (if applicable)", type: "select", options: CATEGORIES },
  { p: "student.religion", label: "Religion" },
  { p: "student.bloodGroup", label: "Blood group (if known)", type: "select", options: BLOOD },
  { p: "student.placeOfBirth", label: "Place of birth" },
  {
    p: "student.aadhaarLast4",
    label: "Aadhaar (last 4 digits only)",
    hint: "The full number is never stored.",
  },
  { p: "student.apaarId", label: "APAAR ID (if available)" },
  { p: "student.penNumber", label: "PEN (if already allotted)" },
  { p: "student.identification", label: "Other identification details" },
  {
    p: "student.photo",
    label: "Passport-size photograph",
    type: "select",
    options: ["attached", "pending"],
  },
];
const ACADEMIC: Spec[] = [
  {
    p: "academic.admissionType",
    label: "Admission type",
    type: "select",
    options: ["new", "transfer"],
  },
  { p: "academic.medium", label: "Medium of instruction" },
  { p: "academic.secondLanguage", label: "Second language" },
  { p: "academic.thirdLanguage", label: "Third language (if applicable)" },
  { p: "academic.stream", label: "Subjects / stream (where applicable)" },
  { p: "academic.previousSchool", label: "Previous school name" },
  { p: "academic.previousSchoolAddress", label: "Previous school address" },
  { p: "academic.previousBoard", label: "Previous board", type: "select", options: BOARDS },
  { p: "academic.previousClass", label: "Previous class" },
  { p: "academic.lastResult", label: "Last examination result" },
];
const parent = (who: "father" | "mother"): Spec[] => [
  { p: `${who}.name`, label: `${who === "father" ? "Father" : "Mother"}'s full name` },
  { p: `${who}.qualification`, label: "Qualification" },
  { p: `${who}.occupation`, label: "Occupation" },
  { p: `${who}.mobile`, label: "Mobile number (10 digits)", type: "tel" },
  { p: `${who}.email`, label: "Email ID", type: "email" },
];
const GUARDIAN: Spec[] = [
  { p: "guardian.name", label: "Guardian name (if applicable)" },
  { p: "guardian.relation", label: "Guardian relationship" },
  { p: "guardian.contact", label: "Guardian contact number", type: "tel" },
  { p: "family.income", label: "Annual family income (optional)" },
  { p: "family.emergencyPreferred", label: "Preferred emergency contact" },
];
const ADDRESS: Spec[] = [
  { p: "address.permanent", label: "Permanent address", type: "textarea", wide: true },
  {
    p: "address.correspondence",
    label: "Correspondence / present address",
    type: "textarea",
    wide: true,
  },
  { p: "address.village", label: "Village / town" },
  { p: "address.district", label: "City / district" },
  { p: "address.state", label: "State" },
  { p: "address.pin", label: "PIN code" },
];
const MEDICAL: Spec[] = [
  { p: "medical.condition", label: "Known medical condition (if any)", type: "textarea" },
  { p: "medical.allergy", label: "Allergy (if any)", type: "textarea" },
  { p: "medical.medication", label: "Medication / special care required", type: "textarea" },
  { p: "medical.doctor", label: "Doctor / clinic contact (optional)" },
  { p: "medical.emergencyName", label: "Emergency contact name" },
  { p: "medical.emergencyPhone", label: "Emergency contact number", type: "tel" },
];
const BUS: Spec[] = [
  { p: "transport.pickupPoint", label: "Pickup point" },
  { p: "transport.dropPoint", label: "Drop point" },
  { p: "transport.pickupAddress", label: "Complete pickup address", type: "textarea", wide: true },
  { p: "transport.landmark", label: "Landmark" },
  {
    p: "transport.trips",
    label: "Pickup / drop",
    type: "select",
    options: ["both", "pickup", "drop"],
  },
  { p: "transport.startDate", label: "Transport start date", type: "date" },
  { p: "transport.alternateMobile", label: "Alternate mobile number", type: "tel" },
  { p: "transport.person1.name", label: "Authorized person 1: full name" },
  { p: "transport.person1.relation", label: "Authorized person 1: relationship" },
  { p: "transport.person1.mobile", label: "Authorized person 1: mobile", type: "tel" },
  { p: "transport.person2.name", label: "Authorized person 2: full name" },
  { p: "transport.person2.relation", label: "Authorized person 2: relationship" },
  { p: "transport.person2.mobile", label: "Authorized person 2: mobile", type: "tel" },
  { p: "transport.specialAssistance", label: "Special assistance required" },
  { p: "transport.emergencyInstructions", label: "Emergency instructions" },
  { p: "transport.instructions", label: "Special instructions", type: "textarea", wide: true },
];
const OFFICE: Spec[] = [
  { p: "office.testDate", label: "Entrance test / interaction date", type: "date" },
  { p: "office.remarks", label: "Assessment / remarks", type: "textarea", wide: true },
  { p: "office.feeCategory", label: "Fee category / details" },
  { p: "office.receivedBy", label: "Application received by" },
  { p: "office.verifiedBy", label: "Documents verified by" },
];

/** Every field of the file with its label, grouped the way the paper forms group them. */
export const FILE_SECTIONS: { key: string; title: string; specs: Spec[] }[] = [
  { key: "student", title: "Student", specs: STUDENT },
  { key: "academic", title: "Academic and previous school", specs: ACADEMIC },
  { key: "father", title: "Father", specs: parent("father") },
  { key: "mother", title: "Mother", specs: parent("mother") },
  { key: "guardian", title: "Guardian", specs: GUARDIAN.filter((x) => x.p.startsWith("guardian")) },
  { key: "family", title: "Family", specs: GUARDIAN.filter((x) => x.p.startsWith("family")) },
  { key: "address", title: "Address", specs: ADDRESS },
  { key: "medical", title: "Medical (confidential)", specs: MEDICAL },
  { key: "transport", title: "Transport request", specs: BUS },
  { key: "office", title: "Office notes", specs: OFFICE },
];
export const DOC_LABEL = Object.fromEntries(DOCUMENTS) as Record<string, string>;
export const readPath = get;

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="border-line bg-surface rounded-2xl border p-5">
      <h2 className="text-ink font-sans text-base font-bold">{title}</h2>
      {note ? <p className="text-muted mt-0.5 text-xs">{note}</p> : null}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

/**
 * The admission cell's form: Registration, Admission and Transport forms on one screen. It saves
 * the file on the enquiry at any time (so it can be finished over several visits); the principal's
 * or officer's "Admit" step later copies it to the student and tells each desk.
 */
export function AdmissionForm() {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const { toast } = useToast();
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [top, setTop] = useState({
    studentName: "",
    dob: "",
    gender: "",
    applyingForId: "",
    source: "walk-in",
  });
  const [d, setD] = useState<Obj>({});
  const [formNo, setFormNo] = useState("");
  const [nextNo, setNextNo] = useState<number | null>(null);
  const [picked, setPicked] = useState<Partial<Record<AdmissionKind, File>>>({});
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!!editId);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    apiRequest<{ nextFormNo: number }>("/admissions/settings")
      .then((r) => setNextNo(r.nextFormNo))
      .catch(() => setNextNo(null));
  }, []);

  useEffect(() => {
    apiRequest<ClassRow[]>("/classes")
      .then(setClasses)
      .catch(() => setClasses([]));
  }, []);

  useEffect(() => {
    if (!editId) return;
    apiRequest<Obj>(`/admissions/enquiries/${editId}`)
      .then((r) => {
        setTop({
          studentName: String(r.studentName ?? ""),
          dob: String(r.dob ?? ""),
          gender: String(r.gender ?? ""),
          applyingForId: String(r.applyingForId ?? ""),
          source: String(r.source ?? "walk-in"),
        });
        setFormNo(r.formNo ? String(r.formNo) : "");
        setD((r.details as Obj) ?? {});
      })
      .catch((e) =>
        toast({ title: "Couldn’t open this file", description: String(e.message), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [editId, toast]);

  const bus = (d.transport as Obj | undefined)?.required === true;
  const docs = (d.documents as string[] | undefined) ?? [];
  const set = (p: string, v: unknown) => setD((x) => put(x, p, v));

  const cell = (s: Spec) => {
    const id = `adm-${s.p}`;
    const common = {
      value: get(d, s.p),
      onChange: (e: { target: { value: string } }) => set(s.p, e.target.value),
    };
    return (
      <Field
        key={s.p}
        id={id}
        label={s.label}
        hint={s.hint}
        className={s.wide ? "sm:col-span-2" : ""}
        error={errors[s.p]?.[0]}
      >
        {(a) =>
          s.type === "select" ? (
            <Select {...a} {...common}>
              <option value="">Choose</option>
              {s.options!.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </Select>
          ) : s.type === "textarea" ? (
            <Textarea {...a} {...common} />
          ) : (
            <Input {...a} type={s.type ?? "text"} {...common} />
          )
        }
      </Field>
    );
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    // The first parent with a name and mobile is the contact the school and the fee ledger use.
    const pick =
      (get(d, "father.name") && get(d, "father.mobile") && "father") ||
      (get(d, "mother.name") && get(d, "mother.mobile") && "mother") ||
      null;
    const guardianName = pick ? get(d, `${pick}.name`) : get(d, "guardian.name");
    const guardianPhone = pick ? get(d, `${pick}.mobile`) : get(d, "guardian.contact");
    const guardianEmail =
      (pick ? get(d, `${pick}.email`) : "") || get(d, "father.email") || get(d, "mother.email");
    if (!guardianName || !guardianPhone) {
      toast({
        title: "Add a parent with a mobile number",
        description:
          "Fill the father’s or mother’s name and mobile (or the guardian’s) so the school can reach the family.",
        tone: "error",
      });
      return;
    }
    const body = {
      studentName: top.studentName,
      ...(top.dob ? { dob: top.dob } : {}),
      ...(top.gender ? { gender: top.gender } : {}),
      ...(top.applyingForId ? { applyingForId: top.applyingForId } : {}),
      source: top.source,
      ...(formNo.trim() ? { formNo: Number(formNo) } : {}),
      guardianName,
      guardianPhone,
      ...(guardianEmail ? { guardianEmail } : {}),
      details: clean(d),
    };
    setBusy(true);
    try {
      const saved = await apiRequest<{ id?: string }>(
        editId ? `/admissions/enquiries/${editId}` : "/admissions/enquiries",
        { method: editId ? "PATCH" : "POST", body },
      );
      const fileId = editId ?? saved?.id;
      if (fileId) {
        try {
          await saveAdmissionFiles(fileId, picked);
        } catch (err) {
          toast({
            title: "The file is saved, but a document did not upload",
            description: err instanceof Error ? err.message : "Open the file and add it again.",
            tone: "error",
          });
        }
      }
      toast({
        title: editId ? "File updated" : "Admission file saved",
        description:
          "Move it along the stages from the Admissions list. Admit it when it is ready.",
      });
      router.push("/school/admissions");
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      toast({
        title: "Couldn’t save",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="text-muted">Opening the file…</p>;
  return (
    <form onSubmit={submit} className="grid max-w-4xl gap-5" noValidate>
      <section
        aria-label="Admission form number"
        className="border-accent bg-accent/10 grid gap-4 rounded-2xl border-2 p-5 sm:grid-cols-[auto_1fr] sm:items-center"
      >
        <div>
          <p className="text-muted text-xs font-semibold tracking-wide uppercase">
            Admission form no.
          </p>
          <p className="text-ink font-sans text-4xl leading-tight font-bold tabular-nums">
            {formNo || (nextNo ? nextNo : "-")}
          </p>
          {!formNo && nextNo ? (
            <p className="text-muted text-xs">Next number, taken on save</p>
          ) : null}
        </div>
        <Field
          id="adm-formno"
          label="Form number"
          hint={
            editId
              ? "Change it if this form was numbered on paper."
              : "Leave empty to take the next number, or type the number written on a paper form."
          }
          error={errors.formNo?.[0]}
        >
          {(a) => (
            <Input
              {...a}
              inputMode="numeric"
              value={formNo}
              placeholder={nextNo ? `Next: ${nextNo}` : ""}
              onChange={(e) => setFormNo(e.target.value.replace(/\D/g, ""))}
            />
          )}
        </Field>
      </section>
      <Card title="Application" note="Registration form: who is applying and for which class.">
        <Field id="adm-name" label="Student's full name" required error={errors.studentName?.[0]}>
          {(a) => (
            <Input
              {...a}
              value={top.studentName}
              onChange={(e) => setTop({ ...top, studentName: e.target.value })}
            />
          )}
        </Field>
        <Field id="adm-dob" label="Date of birth" error={errors.dob?.[0]}>
          {(a) => (
            <Input
              {...a}
              type="date"
              value={top.dob}
              onChange={(e) => setTop({ ...top, dob: e.target.value })}
            />
          )}
        </Field>
        <Field id="adm-gender" label="Gender">
          {(a) => (
            <Select
              {...a}
              value={top.gender}
              onChange={(e) => setTop({ ...top, gender: e.target.value })}
            >
              <option value="">Choose</option>
              {GENDERS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field id="adm-class" label="Class applied for">
          {(a) => (
            <Select
              {...a}
              value={top.applyingForId}
              onChange={(e) => setTop({ ...top, applyingForId: e.target.value })}
            >
              <option value="">Choose</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field id="adm-source" label="How they reached you">
          {(a) => (
            <Select
              {...a}
              value={top.source}
              onChange={(e) => setTop({ ...top, source: e.target.value })}
            >
              {["walk-in", "phone", "website", "referral", "other"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          )}
        </Field>
      </Card>

      <Card title="A. Student details" note="Admission form, personal information.">
        {STUDENT.map(cell)}
      </Card>
      <Card
        title="B. Academic information"
        note="Previous school and the language and subject choices."
      >
        {ACADEMIC.map(cell)}
      </Card>
      <Card
        title="C. Father"
        note="The first parent with a name and mobile becomes the contact for the school."
      >
        {parent("father").map(cell)}
      </Card>
      <Card title="Mother">{parent("mother").map(cell)}</Card>
      <Card title="Guardian and family">{GUARDIAN.map(cell)}</Card>
      <Card title="D. Address">{ADDRESS.map(cell)}</Card>
      <Card
        title="E. Medical information (confidential)"
        note="Seen by the office, the class teacher and, for bus riders, transport."
      >
        {MEDICAL.map(cell)}
      </Card>

      <Card
        title="Photo and documents"
        note="Attach the student’s photo and every document you have received. JPEG, PNG or PDF, up to 1 MB each. A document you attach is ticked in F. Documents received."
      >
        <AdmissionFiles
          admissionId={editId}
          picked={picked}
          onPick={(kind, file) => {
            if (file && DOCUMENTS.some(([k]) => k === kind) && !docs.includes(kind))
              set("documents", [...docs, kind]);
            setPicked((p) => {
              const n = { ...p };
              if (file) n[kind] = file;
              else delete n[kind];
              return n;
            });
          }}
        />
      </Card>

      <Card title="F. Documents received">
        <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
          {DOCUMENTS.map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={docs.includes(k)}
                onChange={(e) =>
                  set("documents", e.target.checked ? [...docs, k] : docs.filter((x) => x !== k))
                }
              />
              {label}
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
            <input
              type="checkbox"
              checked={d.originalsVerified === true}
              onChange={(e) => set("originalsVerified", e.target.checked)}
            />
            Originals verified
          </label>
        </div>
        {cell({ p: "documentsOther", label: "Other document" })}
      </Card>

      <Card
        title="Transport"
        note="Transport facility form. Tick only if the child will use the school bus."
      >
        <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
          <input
            type="checkbox"
            checked={bus}
            onChange={(e) => set("transport.required", e.target.checked)}
          />
          Transport required
        </label>
        {bus ? BUS.map(cell) : null}
      </Card>

      <Card title="Parent / guardian declaration">
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={(d.declaration as Obj | undefined)?.agreed === true}
            onChange={(e) => set("declaration.agreed", e.target.checked)}
          />
          The parent / guardian has read and agreed to the declaration on the paper form.
        </label>
        {cell({ p: "declaration.name", label: "Parent / guardian name" })}
        {cell({ p: "declaration.relation", label: "Relationship" })}
        {cell({ p: "declaration.date", label: "Date signed", type: "date" })}
      </Card>

      <Card title="For school office use">{OFFICE.map(cell)}</Card>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy || !top.studentName.trim()}>
          {busy ? "Saving…" : editId ? "Save changes" : "Save admission file"}
        </Button>
        <AdmissionPreview
          admissionId={editId}
          formNo={formNo}
          nextNo={nextNo}
          top={top}
          className={classes.find((c) => c.id === top.applyingForId)?.name ?? ""}
          details={d}
          photo={picked.photo}
        />
        <Button type="button" variant="ghost" onClick={() => router.push("/school/admissions")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Drops empty strings so the saved file only holds what was filled in. */
function clean(o: Obj): Obj {
  const out: Obj = {};
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === "string") {
      if (v.trim()) out[k] = v.trim();
    } else if (Array.isArray(v) || typeof v === "boolean") out[k] = v;
    else if (v && typeof v === "object") {
      const c = clean(v as Obj);
      if (Object.keys(c).length) out[k] = c;
    }
  }
  return out;
}
