"use client";

import { Download, FileText } from "@/components/ui/icons";
import { useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { env, todayIso } from "@/config/env";
import { apiRequest } from "@/lib/api/client";
import { fmtDate, prettyKey } from "../shared/format";
import { useData } from "../shared/use-data";
import { ImportStudents } from "./student-import";

interface Row {
  id: string;
  name: string;
  category: string;
  size: number;
  addedOn: string;
  addedBy: string;
}

const CATEGORIES: [string, string][] = [
  ["students", "Students sheet"],
  ["staff", "Staff sheet"],
  ["fees", "Fees and balances"],
  ["documents", "Documents (certificates, records)"],
  ["other", "Anything else"],
];
const MAX = 3 * 1024 * 1024;

const asBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("The file could not be read."));
    r.readAsDataURL(file);
  });

const TEMPLATE =
  "name,dob,gender,class,section,guardian_name,guardian_relation,guardian_phone\n" +
  "Aarav Sharma,2015-06-12,male,5,A,Rohit Sharma,father,9876543210\n";

/** The first-day screen: hand the school's existing Excel sheets and papers over in bulk. */
export function BulkUpload() {
  const { toast } = useToast();
  const d = useData<{ items: Row[] }>("/onboarding/files", { items: [] });
  const [category, setCategory] = useState("students");
  const [progress, setProgress] = useState("");
  const [busy, setBusy] = useState(false);

  const upload = async (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    setBusy(true);
    let ok = 0;
    for (const [i, f] of files.entries()) {
      setProgress(`Uploading ${i + 1} of ${files.length}: ${f.name}`);
      if (f.size > MAX) {
        toast({
          title: `${f.name} is over 3 MB`,
          description: "Split it into smaller files.",
          tone: "error",
        });
        continue;
      }
      try {
        await apiRequest("/onboarding/files", {
          method: "POST",
          body: { category, name: f.name, data: await asBase64(f) },
        });
        ok++;
      } catch (e) {
        toast({
          title: `${f.name} was not saved`,
          description: e instanceof Error ? e.message : "Please try again.",
          tone: "error",
        });
      }
    }
    setProgress("");
    setBusy(false);
    if (ok) toast({ title: `${ok} file${ok === 1 ? "" : "s"} saved` });
    d.reload();
  };

  const template = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "students-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={3} />;
  const api = env.dataSource === "api";
  return (
    <>
      <PageHeader
        title="Bring your school's data"
        description="Upload the Excel sheets and papers you already have. Add students straight from a sheet, and keep every other file safely with the school."
      />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="1. Add students from a sheet" />
          <p className="text-muted mb-3 text-sm">
            Open your Excel sheet, choose Save as CSV, then upload it here. Every row is checked
            first; only good rows are added, and you can undo the whole file.
          </p>
          <div className="flex flex-wrap gap-2">
            <ImportStudents onImported={d.reload} />
            <Button variant="light" onClick={template}>
              Download the sheet format
            </Button>
          </div>
        </Card>
        <Card>
          <CardHeader title="2. Upload any other files" />
          <p className="text-muted mb-3 text-sm">
            Staff lists, fee balances, old records, scanned certificates. Excel, Word, PDF, pictures
            and CSV, up to 3 MB each. You can choose many files at once.
          </p>
          <div className="grid gap-3">
            <Field id="bu-cat" label="What are these files?">
              {(a) => (
                <Select {...a} value={category} onChange={(e) => setCategory(e.target.value)}>
                  {CATEGORIES.map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <input
              type="file"
              multiple
              disabled={busy || !api}
              accept=".xlsx,.xls,.docx,.doc,.pdf,.jpg,.jpeg,.png,.csv,.txt"
              onChange={(e) => void upload(e.target)}
              className="block w-full text-sm"
            />
            {progress ? (
              <p role="status" className="text-sm">
                {progress}
              </p>
            ) : null}
            {!api ? <p className="text-muted text-sm">Uploads work on the live system.</p> : null}
          </div>
        </Card>
      </div>
      <div className="mt-5">
        <Card>
          <CardHeader title="Files kept for your school" />
          {!d.data.items.length ? (
            <EmptyState title="Nothing uploaded yet" />
          ) : (
            <ul className="grid gap-2">
              {d.data.items.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <FileText className="text-muted size-4" aria-hidden="true" />
                  <span className="text-ink font-medium break-all">{f.name}</span>
                  <span className="text-muted">
                    {prettyKey(f.category)} · {Math.max(1, Math.round(f.size / 1024))} KB ·{" "}
                    {f.addedOn ? fmtDate(f.addedOn) : todayIso()}
                    {f.addedBy ? ` · ${f.addedBy}` : ""}
                  </span>
                  {api ? (
                    <Button asChild variant="ghost" size="sm">
                      <a href={`${env.apiBaseUrl.replace(/\/$/, "")}/onboarding/files/${f.id}`}>
                        Download <Download className="size-4" aria-hidden="true" />
                      </a>
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={d.busy}
                    onClick={() =>
                      d.send(
                        "DELETE",
                        `/onboarding/files/${f.id}`,
                        undefined,
                        (b) => ({ items: b.items.filter((x) => x.id !== f.id) }),
                        "File removed",
                      )
                    }
                  >
                    Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
