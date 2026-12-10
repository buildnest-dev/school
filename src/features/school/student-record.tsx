"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { fmtDate, prettyKey } from "../shared/format";
import { useData } from "../shared/use-data";

interface Picker {
  students: { id: string; name: string; admissionNo: string; classLabel: string }[];
}
interface Record360 {
  student: {
    id: string;
    name: string;
    admissionNo: string;
    classLabel: string;
    guardian: string | null;
  };
  attendance: { total: number; present: number; percent: number | null };
  exams: {
    exam: string;
    score: number;
    max: number;
    percent: number | null;
    subjects: { subject: string; score: number; max: number }[];
  }[];
  achievements: { id: string; title: string; category: string; awardedOn: string; note: string }[];
  certificates: {
    id: string;
    title: string;
    merit: boolean;
    serialNo: string | null;
    issuedOn: string;
  }[];
}

const PICKER: Picker = { students: [] };
const REC: Record360 = {
  student: { id: "", name: "", admissionNo: "", classLabel: "", guardian: null },
  attendance: { total: 0, present: 0, percent: null },
  exams: [],
  achievements: [],
  certificates: [],
};

function Record({ id }: { id: string }) {
  const d = useData<Record360>(`/student-record/${id}`, REC);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={4} />;
  const r = d.data;
  return (
    <div className="grid gap-5">
      <Card>
        <p className="font-display text-ink text-xl font-bold">{r.student.name}</p>
        <p className="text-muted text-sm">
          {r.student.classLabel} · Admission no. {r.student.admissionNo}
          {r.student.guardian ? ` · Guardian ${r.student.guardian}` : ""}
        </p>
        <p className="mt-2 text-sm">
          Attendance:{" "}
          <strong>
            {r.attendance.percent === null ? "not marked yet" : `${r.attendance.percent}%`}
          </strong>
          {r.attendance.total ? ` (${r.attendance.present} of ${r.attendance.total} days)` : ""}
        </p>
      </Card>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Prizes and activities" />
          {!r.achievements.length ? (
            <EmptyState title="Nothing recorded yet" />
          ) : (
            <ul className="grid gap-3">
              {r.achievements.map((a) => (
                <li key={a.id}>
                  <p className="text-ink font-semibold">{a.title}</p>
                  <p className="text-muted text-sm">
                    {prettyKey(a.category)} · {fmtDate(a.awardedOn)}
                  </p>
                  {a.note ? <p className="text-sm">{a.note}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Certificates" />
          {!r.certificates.length ? (
            <EmptyState title="No certificates yet" />
          ) : (
            <ul className="grid gap-3">
              {r.certificates.map((c) => (
                <li key={c.id}>
                  <p className="text-ink font-semibold">{c.title}</p>
                  <p className="text-muted text-sm">
                    {c.serialNo ?? "—"} · {c.issuedOn ? fmtDate(c.issuedOn) : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card>
        <CardHeader title="Marks" />
        {!r.exams.length ? (
          <EmptyState title="No marks entered yet" />
        ) : (
          <div className="grid gap-4">
            {r.exams.map((e) => (
              <div key={e.exam}>
                <p className="text-ink font-semibold">
                  {e.exam} — {e.score}/{e.max}
                  {e.percent === null ? "" : ` (${e.percent}%)`}
                </p>
                <p className="text-muted text-sm">
                  {e.subjects.map((s) => `${s.subject} ${s.score}/${s.max}`).join(" · ")}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

/** One student's marks, prizes, certificates and attendance together, for every teacher and the principal side. */
export function StudentRecord() {
  const list = useData<Picker>("/student-record", PICKER);
  const [id, setId] = useState("");
  if (list.error) return <ErrorState message={list.error.message} onRetry={list.reload} />;
  if (!list.data) return <LoadingBlock rows={3} />;
  const chosen = id || list.data.students[0]?.id || "";
  return (
    <>
      <PageHeader
        title="Student achievements"
        description="Marks, prizes, sports, certificates and attendance of any student."
      />
      {!list.data.students.length ? (
        <EmptyState title="No students yet" />
      ) : (
        <div className="grid gap-5">
          <div className="max-w-md">
            <Field id="sr-student" label="Student">
              {(a) => (
                <Select {...a} value={chosen} onChange={(e) => setId(e.target.value)}>
                  {list.data!.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {s.classLabel}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <Record key={chosen} id={chosen} />
        </div>
      )}
    </>
  );
}
