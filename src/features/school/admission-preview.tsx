"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { env } from "@/config/env";
import { apiRequest } from "@/lib/api/client";
import { downloadElementPdf } from "@/lib/element-pdf";
import { Letterhead, useBrand } from "../shared/brand";
import { DOC_LABEL, FILE_SECTIONS, readPath } from "./admission-form";

type Obj = Record<string, unknown>;

/** Prints only the preview: everything else on the page is hidden while the print box is open. */
export const PRINT_ONLY_CSS = `@media print {
  body * { visibility: hidden !important; }
  #print-area, #print-area * { visibility: visible !important; }
  #print-area { position: absolute; left: 0; top: 0; width: 100%; background: #fff; padding: 12mm; }
  .no-print { display: none !important; }
}`;

/**
 * A preview of the admission form as it will print: the school's letterhead, the photo, every
 * filled field, the school stamp and the principal's signature (uploaded in Settings), and lines
 * for the parent's signature. "Print" can also save it as a PDF.
 */
export function AdmissionPreview({
  admissionId,
  formNo,
  nextNo,
  top,
  className,
  details,
  photo,
}: {
  admissionId: string | null;
  formNo: string;
  nextNo: number | null;
  top: { studentName: string; dob: string; gender: string; source: string };
  className: string;
  details: Obj;
  photo: File | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { brand } = useBrand();
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [pickedUrl, setPickedUrl] = useState("");
  const [savedUrl, setSavedUrl] = useState("");

  useEffect(() => {
    if (!open) return;
    apiRequest<{ files: Record<string, string> }>(
      "/school/branding?extras=1&slots=school-stamp,vice-principal-sign",
    )
      .then((r) => setMarks(r.files))
      .catch(() => setMarks({}));
    if (admissionId)
      apiRequest<{ id: string; name: string }[]>(
        `/attachments?entity=admission&entityId=${admissionId}`,
      )
        .then((list) => {
          const f = list.find((x) => x.name.startsWith("photo - "));
          setSavedUrl(f ? `${env.apiBaseUrl.replace(/\/$/, "")}/attachments/${f.id}?inline=1` : "");
        })
        .catch(() => setSavedUrl(""));
  }, [open, admissionId]);

  useEffect(() => {
    if (!open || !photo) return;
    const r = new FileReader();
    r.onload = () => setPickedUrl(String(r.result));
    r.readAsDataURL(photo);
  }, [open, photo]);
  const photoUrl = photo ? pickedUrl : savedUrl;

  const docs = ((details.documents as string[] | undefined) ?? []).map((k) => DOC_LABEL[k] ?? k);
  const shownNo = formNo.trim() || (nextNo ? String(nextNo) : "");
  return (
    <>
      <Button type="button" variant="ghost" onClick={() => setOpen(true)}>
        Preview form
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Admission form preview">
        <style>{PRINT_ONLY_CSS}</style>
        <div className="no-print mb-3 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            disabled={saving}
            onClick={async () => {
              const el = document.getElementById("print-area");
              if (!el) return;
              setSaving(true);
              try {
                await downloadElementPdf(el, "admission-form");
              } finally {
                setSaving(false);
              }
            }}
          >
            {saving ? "Making the PDF…" : "Download PDF"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => window.print()}>
            Print
          </Button>
          {!brand.principalSign && !marks["school-stamp"] ? (
            <span className="text-muted text-xs">
              Upload the school stamp and signatures in Settings, Logo, stamps and designs, and they
              appear here.
            </span>
          ) : null}
        </div>
        <div
          id="print-area"
          className="grid max-h-[70vh] gap-4 overflow-y-auto bg-white p-2 text-sm"
        >
          <Letterhead brand={brand} title="Admission form" />
          <div className="flex items-start justify-between gap-4">
            <dl className="grid gap-1">
              <div>
                <dt className="text-muted inline">Form no. </dt>
                <dd className="inline font-bold">{shownNo || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted inline">Student: </dt>
                <dd className="inline font-semibold">{top.studentName || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted inline">Applying for: </dt>
                <dd className="inline">{className || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted inline">Date of birth: </dt>
                <dd className="inline">{top.dob || "—"}</dd>
                <dt className="text-muted ml-3 inline">Gender: </dt>
                <dd className="inline">{top.gender || "—"}</dd>
              </div>
            </dl>
            <div className="border-line grid h-32 w-28 shrink-0 place-items-center overflow-hidden rounded border text-center text-xs">
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="Student" className="h-full w-full object-cover" />
              ) : (
                <span className="text-muted px-1">Passport photo</span>
              )}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {FILE_SECTIONS.filter((s) => s.key !== "office").map((sec) => {
              const rows = sec.specs
                .map((f) => [f.label, readPath(details, f.p)] as const)
                .filter(([, v]) => v);
              if (!rows.length) return null;
              return (
                <section key={sec.key} className="border-line rounded border p-2">
                  <h3 className="text-xs font-bold tracking-wide uppercase">{sec.title}</h3>
                  <dl className="mt-1 grid gap-0.5">
                    {rows.map(([k, v]) => (
                      <div key={k} className="grid grid-cols-[1fr_1.3fr] gap-2">
                        <dt className="text-muted">{k}</dt>
                        <dd className="font-medium break-words">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              );
            })}
            {docs.length ? (
              <section className="border-line rounded border p-2 sm:col-span-2">
                <h3 className="text-xs font-bold tracking-wide uppercase">Documents received</h3>
                <p className="mt-1">{docs.join(", ")}</p>
              </section>
            ) : null}
          </div>
          <div className="mt-6 grid grid-cols-3 items-end gap-4 text-center text-xs">
            <div>
              <div className="border-ink mt-10 border-t pt-1">Parent / guardian signature</div>
            </div>
            <div className="grid justify-items-center gap-1">
              {marks["school-stamp"] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={marks["school-stamp"]}
                  alt="School stamp"
                  className="h-20 object-contain"
                />
              ) : (
                <div className="h-20" />
              )}
              <div className="border-ink w-full border-t pt-1">School stamp</div>
            </div>
            <div className="grid justify-items-center gap-1">
              {brand.principalSign ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={brand.principalSign}
                  alt="Principal's signature"
                  className="h-14 object-contain"
                />
              ) : (
                <div className="h-14" />
              )}
              <div className="border-ink w-full border-t pt-1">Principal</div>
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}
