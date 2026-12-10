"use client";

import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { todayIso } from "@/config/env";
import { fmtDate } from "../shared/format";
import { sampleId, useData } from "../shared/use-data";

interface Doc {
  title: string;
  statement: string;
  lines: [string, string][];
}
interface Board {
  students: { id: string; name: string; classLabel: string }[];
  items: {
    id: string;
    type: string;
    title: string;
    student: string;
    classSection: string;
    serialNo: string | null;
    issuedOn: string | null;
    issuedBy: string | null;
    document?: Doc;
  }[];
}

const SAMPLE: Board = {
  students: [{ id: "c-aarav", name: "Aarav Mehta", classLabel: "7B" }],
  items: [],
};
const KINDS: [string, string][] = [
  ["sports", "Sports certificate"],
  ["academic", "Academic excellence"],
  ["arts", "Arts & culture"],
  ["participation", "Participation"],
];

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Opens the certificate in its own window so it prints (or saves as PDF) without the app around it. */
function printDoc(doc: Doc) {
  const w = window.open("", "_blank", "width=900,height=700");
  if (!w) return;
  const rows = doc.lines.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("");
  w.document.write(`<!doctype html><title>${esc(doc.title)}</title><style>
    body{font-family:Georgia,serif;margin:0;padding:32px;color:#3a1d12}
    .c{border:6px double #3a1d12;padding:36px;max-width:820px;margin:auto}
    h1{text-align:center;text-transform:uppercase;letter-spacing:.08em;margin:0 0 24px}
    p{font-size:18px;line-height:2;text-align:justify} table{width:100%;margin-top:18px;font-size:14px;border-collapse:collapse}
    th{text-align:left;width:180px;color:#6b5a50;padding:6px 0;border-bottom:1px solid #e3d8c8} td{padding:6px 0;border-bottom:1px solid #e3d8c8}
    .s{display:flex;justify-content:space-between;margin-top:64px;font-size:14px}.s span{border-top:1px solid #3a1d12;padding-top:4px;min-width:160px;text-align:center}
  </style><div class="c"><h1>${esc(doc.title)}</h1><p>${esc(doc.statement)}</p><table>${rows}</table>
  <div class="s"><span>Teacher</span><span>Principal</span></div></div><script>window.onload=()=>setTimeout(()=>print(),200)</script>`);
  w.document.close();
}

/**
 * Teachers (sports, academic, arts) and the principal side give merit certificates to students.
 * Each one gets a serial number and is also added to the student's achievements.
 */
export function MeritCertificates() {
  const d = useData<Board>("/certificates/merit", SAMPLE);
  const [f, setF] = useState({
    studentId: "",
    kind: "sports",
    title: "",
    awardedOn: todayIso(),
    note: "",
  });
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={3} />;
  const student = d.data.students.find((s) => s.id === f.studentId) ?? d.data.students[0];
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!student) return;
    const ok = await d.send(
      "POST",
      "/certificates/merit",
      { ...f, studentId: student.id },
      (b) => ({
        ...b,
        items: [
          {
            id: sampleId(),
            type: f.kind,
            title: f.title,
            student: student.name,
            classSection: student.classLabel,
            serialNo: null,
            issuedOn: f.awardedOn,
            issuedBy: "You",
          },
          ...b.items,
        ],
      }),
      "Certificate issued",
    );
    if (ok) setF({ ...f, title: "", note: "" });
  };
  return (
    <>
      <PageHeader
        title="Merit certificates"
        description="Give sports, academic and other certificates. They also appear in the student's achievements."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[360px_1fr]">
        <Card>
          <CardHeader title="Give a certificate" />
          {!student ? (
            <p className="text-muted text-sm">There are no students to choose from yet.</p>
          ) : (
            <form onSubmit={submit} className="grid gap-3">
              <Field id="mc-kind" label="Certificate">
                {(a) => (
                  <Select
                    {...a}
                    value={f.kind}
                    onChange={(e) => setF({ ...f, kind: e.target.value })}
                  >
                    {KINDS.map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field id="mc-student" label="Student" required>
                {(a) => (
                  <Select
                    {...a}
                    value={student.id}
                    onChange={(e) => setF({ ...f, studentId: e.target.value })}
                  >
                    {d.data!.students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} · {s.classLabel}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field id="mc-title" label="Awarded for" required hint="e.g. First place, 100 m race">
                {(a) => (
                  <Input
                    {...a}
                    value={f.title}
                    onChange={(e) => setF({ ...f, title: e.target.value })}
                  />
                )}
              </Field>
              <Field id="mc-date" label="Date" required>
                {(a) => (
                  <Input
                    {...a}
                    type="date"
                    value={f.awardedOn}
                    onChange={(e) => setF({ ...f, awardedOn: e.target.value })}
                  />
                )}
              </Field>
              <Field id="mc-note" label="Remark (optional)">
                {(a) => (
                  <Textarea
                    {...a}
                    value={f.note}
                    onChange={(e) => setF({ ...f, note: e.target.value })}
                  />
                )}
              </Field>
              <Button type="submit" disabled={d.busy || f.title.trim().length < 3}>
                Issue certificate
              </Button>
            </form>
          )}
        </Card>
        {!d.data.items.length ? (
          <EmptyState title="No merit certificates yet" />
        ) : (
          <ul className="grid gap-3">
            {d.data.items.map((x) => (
              <li key={x.id}>
                <Card>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-ink font-semibold">{x.title}</p>
                      <p className="text-muted text-sm">
                        {x.student} · {x.classSection} · {x.serialNo ?? "—"}
                        {x.issuedOn ? ` · ${fmtDate(x.issuedOn)}` : ""}
                      </p>
                      {x.issuedBy ? (
                        <p className="text-muted mt-1 text-xs">Given by {x.issuedBy}</p>
                      ) : null}
                    </div>
                    {x.document ? (
                      <Button variant="light" size="sm" onClick={() => printDoc(x.document!)}>
                        View and print
                      </Button>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
