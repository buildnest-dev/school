"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api/client";
import { env } from "@/config/env";

/** The pictures and scans kept with an admission file. A file is named "<kind> - <file name>". */
export const ADMISSION_KINDS = [
  { kind: "photo", label: "Student’s passport-size photo", hint: "JPEG or PNG." },
  { kind: "birth", label: "Birth certificate", hint: "PDF, JPEG or PNG." },
  {
    kind: "tc",
    label: "Transfer certificate (TC)",
    hint: "For a student coming from another school.",
  },
  { kind: "marksheet", label: "Previous marksheet / report card", hint: "PDF, JPEG or PNG." },
  { kind: "student_photo", label: "Student photographs", hint: "JPEG or PNG." },
  { kind: "parent_photo", label: "Parent / guardian photographs", hint: "JPEG or PNG." },
  { kind: "address_proof", label: "Address proof", hint: "PDF, JPEG or PNG." },
  { kind: "caste", label: "Caste certificate (if applicable)", hint: "PDF, JPEG or PNG." },
  { kind: "apaar", label: "APAAR ID (if available)", hint: "PDF, JPEG or PNG." },
  { kind: "other", label: "Any other document", hint: "PDF, JPEG or PNG." },
] as const;
export type AdmissionKind = (typeof ADMISSION_KINDS)[number]["kind"];
type Kind = AdmissionKind;

interface FileRow {
  id: string;
  name: string;
  size: number;
  mime: string;
}
const MAX = 1024 * 1024;
const asBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("The file could not be read."));
    r.readAsDataURL(file);
  });
const kindOf = (name: string) => name.split(" - ")[0];
const shown = (name: string) => name.split(" - ").slice(1).join(" - ") || name;

/** Saves the chosen files against the admission, replacing an earlier file of the same kind. */
export async function saveAdmissionFiles(admissionId: string, picked: Partial<Record<Kind, File>>) {
  const entries = Object.entries(picked) as [Kind, File][];
  if (!entries.length) return;
  const old = await apiRequest<FileRow[]>(`/attachments?entity=admission&entityId=${admissionId}`);
  for (const [kind, file] of entries) {
    for (const o of old.filter((f) => kindOf(f.name) === kind))
      await apiRequest(`/attachments/${o.id}`, { method: "DELETE" });
    await apiRequest("/attachments", {
      method: "POST",
      body: {
        entity: "admission",
        entityId: admissionId,
        name: `${kind} - ${file.name}`,
        data: await asBase64(file),
      },
    });
  }
}

/** A picture shows as it is; a PDF opens in its own tab so the person can check it. */
function Preview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const r = new FileReader();
    r.onload = () => setUrl(String(r.result));
    r.readAsDataURL(file);
  }, [file]);
  if (!url) return null;
  return file.type.startsWith("image/") ? (
    <div className="grid gap-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={file.name}
        className="border-line max-h-40 w-fit rounded-lg border object-contain"
      />
      <p className="text-muted text-xs">Will be saved: {file.name}</p>
    </div>
  ) : (
    <p className="text-sm">
      Will be saved: {file.name}{" "}
      <a href={url} target="_blank" rel="noreferrer" className="underline">
        Preview
      </a>
    </p>
  );
}

/**
 * The photo and every document of the admission (birth certificate, TC, marksheet, address proof...). A file chosen here is sent
 * when the admission file is saved; one already saved shows with a download link.
 */
export function AdmissionFiles({
  admissionId,
  picked,
  onPick,
}: {
  admissionId: string | null;
  picked: Partial<Record<Kind, File>>;
  onPick: (kind: Kind, file: File | undefined) => void;
}) {
  const [saved, setSaved] = useState<FileRow[]>([]);
  const reload = useCallback(() => {
    if (!admissionId) return;
    apiRequest<FileRow[]>(`/attachments?entity=admission&entityId=${admissionId}`)
      .then(setSaved)
      .catch(() => setSaved([]));
  }, [admissionId]);
  useEffect(reload, [reload]);
  const [problem, setProblem] = useState("");

  return (
    <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
      {ADMISSION_KINDS.map((k) => {
        const have = saved.find((f) => kindOf(f.name) === k.kind);
        const chosen = picked[k.kind];
        return (
          <div key={k.kind} className="grid gap-1.5">
            <label htmlFor={`adm-file-${k.kind}`} className="text-sm font-semibold">
              {k.label}
            </label>
            <p className="text-muted text-xs">{k.hint} Up to 1 MB.</p>
            {have && !chosen ? (
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <span className="break-all">{shown(have.name)}</span>
                <Button asChild variant="ghost" size="sm">
                  <a href={`${env.apiBaseUrl.replace(/\/$/, "")}/attachments/${have.id}`}>
                    Download
                  </a>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() =>
                    apiRequest(`/attachments/${have.id}`, { method: "DELETE" }).then(reload)
                  }
                >
                  Remove
                </Button>
              </p>
            ) : null}
            {chosen ? <Preview file={chosen} /> : null}
            {have && !chosen && have.mime.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`${env.apiBaseUrl.replace(/\/$/, "")}/attachments/${have.id}?inline=1`}
                alt={k.label}
                className="border-line max-h-40 w-fit rounded-lg border object-contain"
              />
            ) : null}
            <input
              id={`adm-file-${k.kind}`}
              type="file"
              accept={
                k.kind === "photo" || k.kind === "student_photo" || k.kind === "parent_photo"
                  ? "image/jpeg,image/png"
                  : "application/pdf,image/jpeg,image/png"
              }
              className="block w-full text-sm"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f && f.size > MAX)
                  return setProblem(`${k.label}: the file is larger than 1 MB.`);
                setProblem("");
                onPick(k.kind, f);
              }}
            />
          </div>
        );
      })}
      {problem ? (
        <p role="alert" className="text-bad text-sm font-medium sm:col-span-2">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
