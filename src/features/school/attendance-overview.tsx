"use client";

import { useState } from "react";
import { PageHeader, StatGrid } from "@/components/shared/blocks";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { todayIso } from "@/config/env";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { fmtDate } from "../shared/format";

interface ClassRow {
  sectionId: string;
  label: string;
  classTeacher: string | null;
  total: number;
  present: number;
  late: number;
  absent: number;
  marked: number;
  submitted: boolean;
  monthPct: number | null;
}
interface Overview {
  date: string;
  overall: {
    total: number;
    present: number;
    late: number;
    absent: number;
    notMarked: number;
    pct: number | null;
    classesSubmitted: number;
    classCount: number;
  };
  classes: ClassRow[];
}
interface StudentDays {
  student: { id: string; name: string; classSection: string };
  days: { date: string; status: string }[];
  present: number;
  absent: number;
  late: number;
  pct: number | null;
}
interface StudentRow {
  id: string;
  name: string;
  classSection: string;
}

const VIEWS = [
  ["school", "Whole school"],
  ["class", "Class by class"],
  ["student", "One student"],
] as const;

const tone = (pct: number | null) =>
  pct === null ? "bg-line" : pct >= 90 ? "bg-ok" : pct >= 75 ? "bg-warn" : "bg-bad";

function Meter({ pct }: { pct: number | null }) {
  return (
    <span className="flex items-center gap-2">
      <span className="bg-paper-2 h-2 w-24 overflow-hidden rounded-full">
        <span
          className={cn("block h-full rounded-full", tone(pct))}
          style={{ width: `${pct ?? 0}%` }}
        />
      </span>
      <span className="w-10 text-right text-sm font-semibold tabular-nums">
        {pct === null ? "—" : `${pct}%`}
      </span>
    </span>
  );
}

function ClassTable({ rows, onPick }: { rows: ClassRow[]; onPick?: (id: string) => void }) {
  if (!rows.length)
    return (
      <EmptyState title="No classes with students yet" hint="Add students to see attendance." />
    );
  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">Attendance by class</caption>
        <thead>
          <tr className="bg-paper text-muted text-xs tracking-wider uppercase">
            <th className="px-4 py-3">Class</th>
            <th className="px-4 py-3">Class teacher</th>
            <th className="px-4 py-3 text-right">Present</th>
            <th className="px-4 py-3 text-right">Late</th>
            <th className="px-4 py-3 text-right">Absent</th>
            <th className="px-4 py-3">Today</th>
            <th className="px-4 py-3">Last 30 days</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr
              key={c.sectionId}
              className={cn("border-line border-t", onPick && "hover:bg-paper cursor-pointer")}
              onClick={onPick ? () => onPick(c.sectionId) : undefined}
            >
              <th scope="row" className="px-4 py-3 font-semibold">
                {c.label}
                <span className="text-muted block text-xs font-normal">{c.total} students</span>
              </th>
              <td className="px-4 py-3">{c.classTeacher ?? "—"}</td>
              <td className="px-4 py-3 text-right tabular-nums">{c.present}</td>
              <td className="px-4 py-3 text-right tabular-nums">{c.late}</td>
              <td className="text-bad px-4 py-3 text-right font-semibold tabular-nums">
                {c.absent}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={c.submitted ? "submitted" : c.marked ? "draft" : "pending"} />
              </td>
              <td className="px-4 py-3">
                <Meter pct={c.monthPct} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function StudentView({ classes }: { classes: ClassRow[] }) {
  const [sec, setSec] = useState("");
  const [id, setId] = useState("");
  const found = useAsync(
    () =>
      sec
        ? apiRequest<{ items: StudentRow[] }>("/students", {
            query: { sectionId: sec, pageSize: 100, sort: "name", order: "asc" },
          })
        : Promise.resolve({ items: [] as StudentRow[] }),
    [sec],
  );
  const d = useAsync(
    () => (id ? apiRequest<StudentDays>(`/attendance/students/${id}`) : Promise.resolve(undefined)),
    [id],
  );
  return (
    <div className="grid gap-5">
      <div className="grid max-w-xl gap-3">
        <Field id="ao-class" label="Class">
          {(a) => (
            <Select
              {...a}
              value={sec}
              onChange={(e) => {
                setSec(e.target.value);
                setId("");
              }}
            >
              <option value="">Choose a class</option>
              {classes.map((c) => (
                <option key={c.sectionId} value={c.sectionId}>
                  {c.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {sec ? (
          <Field id="ao-student" label="Student">
            {(a) => (
              <Select {...a} value={id} onChange={(e) => setId(e.target.value)}>
                <option value="">{found.data ? "Choose a student" : "Loading students…"}</option>
                {(found.data?.items ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        ) : null}
      </div>
      {!id ? (
        <EmptyState
          title="Choose a student"
          hint="Pick a class, then a student from the list, to see their days."
        />
      ) : d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock rows={2} />
      ) : (
        <>
          <StatGrid
            stats={[
              {
                label: "Attendance (60 days)",
                value: d.data.pct === null ? "—" : `${d.data.pct}%`,
              },
              { label: "Present", value: String(d.data.present) },
              { label: "Late", value: String(d.data.late) },
              { label: "Absent", value: String(d.data.absent) },
            ]}
          />
          {d.data.days.length === 0 ? (
            <EmptyState title="No attendance recorded yet" />
          ) : (
            <ul className="grid max-w-md gap-1.5">
              {d.data.days.map((x) => (
                <li
                  key={x.date}
                  className="border-line bg-surface flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                >
                  <span>{fmtDate(x.date)}</span>
                  <StatusBadge status={x.status} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

/** The principal's attendance page: the whole school, class by class, or one student. */
export function LiveAttendanceOverview() {
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("school");
  const [date, setDate] = useState(todayIso());
  const [section, setSection] = useState("");
  const d = useAsync(
    () => apiRequest<Overview>("/attendance/overview", { query: { date } }),
    [date],
  );
  const rows = (d.data?.classes ?? []).filter((c) => !section || c.sectionId === section);
  return (
    <>
      <PageHeader
        title="Attendance overview"
        description="See the whole school, one class, or one student."
        actions={
          <Field id="ao-date" label="Date">
            {(a) => (
              <Input
                {...a}
                type="date"
                max={todayIso()}
                value={date}
                onChange={(e) => setDate(e.target.value || todayIso())}
              />
            )}
          </Field>
        }
      />
      <div role="tablist" aria-label="View" className="mb-5 flex flex-wrap gap-2">
        {VIEWS.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={view === k}
            onClick={() => setView(k)}
            className={cn(
              "min-h-10 rounded-full border px-4 text-sm font-semibold",
              view === k ? "bg-ink border-ink text-white" : "border-line bg-surface",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {view === "student" ? (
        d.data ? (
          <StudentView classes={d.data.classes} />
        ) : (
          <LoadingBlock />
        )
      ) : d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock />
      ) : (
        <div className="grid gap-5">
          <StatGrid
            stats={[
              {
                label: `Attendance on ${fmtDate(d.data.date)}`,
                value: d.data.overall.pct === null ? "Not marked" : `${d.data.overall.pct}%`,
              },
              { label: "Present", value: String(d.data.overall.present + d.data.overall.late) },
              { label: "Absent", value: String(d.data.overall.absent) },
              {
                label: "Classes done",
                value: `${d.data.overall.classesSubmitted} of ${d.data.overall.classCount}`,
              },
            ]}
          />
          {view === "class" ? (
            <Field id="ao-section" label="Class" className="max-w-xs">
              {(a) => (
                <Select {...a} value={section} onChange={(e) => setSection(e.target.value)}>
                  <option value="">All classes</option>
                  {d.data!.classes.map((c) => (
                    <option key={c.sectionId} value={c.sectionId}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          ) : null}
          <ClassTable
            rows={view === "class" ? rows : d.data.classes}
            onPick={
              view === "school"
                ? (id) => {
                    setSection(id);
                    setView("class");
                  }
                : undefined
            }
          />
        </div>
      )}
    </>
  );
}
