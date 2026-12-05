"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { Letterhead, useBrand } from "../shared/brand";
import { fmtDate } from "../shared/format";
import { ApiAction, QuickAdd } from "../shared/quick-add";

interface Slot {
  id: string;
  date: string;
  subject: string;
  classSection: string;
  kind: string;
  room: string;
}

const dayName = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long" });

/** The exam datesheet: grouped by day, with the class, subject, type and room, ready to print. */
export function Datesheet() {
  const { brand } = useBrand();
  const d = useAsync(() => apiRequest<{ items: Slot[] }>("/exams/datesheet"), []);
  const [cls, setCls] = useState("");
  const [title, setTitle] = useState("Examination datesheet");
  const [edit, setEdit] = useState(false);
  const all = d.data?.items ?? [];
  const classes = [...new Set(all.map((s) => s.classSection))].sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true }),
  );
  const rows = all.filter((s) => !cls || s.classSection === cls);
  const days = [...new Set(rows.map((r) => r.date))].sort();
  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Exam datesheet"
          description="Add each paper, check the days, then print the datesheet for notice boards and parents."
          actions={
            <div className="flex flex-wrap gap-2">
              <QuickAdd
                label="Add a paper"
                title="Add a paper to the datesheet"
                endpoint="/exams/datesheet"
                onCreated={d.reload}
                fields={[
                  { key: "date", label: "Date", type: "date" },
                  { key: "subject", label: "Subject" },
                  { key: "classSection", label: "Class", placeholder: "Class 8 A" },
                  {
                    key: "kind",
                    label: "Type",
                    type: "select",
                    options: ["Written", "Practical", "Oral"].map((x) => ({ value: x, label: x })),
                  },
                  { key: "room", label: "Room", required: false },
                ]}
              />
              <Button variant="ghost" onClick={() => window.print()} disabled={!rows.length}>
                Print datesheet
              </Button>
            </div>
          }
        />
        <div className="mb-5 grid max-w-2xl gap-4 sm:grid-cols-2">
          <Field id="ds-title" label="Heading on the printout">
            {(a) => <Input {...a} value={title} onChange={(e) => setTitle(e.target.value)} />}
          </Field>
          <Field id="ds-class" label="Show class">
            {(a) => (
              <Select {...a} value={cls} onChange={(e) => setCls(e.target.value)}>
                <option value="">All classes</option>
                {classes.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      </div>
      {d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock />
      ) : rows.length === 0 ? (
        <EmptyState title="No papers on the datesheet" hint="Press Add a paper to begin." />
      ) : (
        <Card className="print-sheet max-w-4xl bg-white">
          <Letterhead brand={brand} title={title} subtitle={cls || "All classes"} />
          <table className="mt-4 w-full border text-left text-sm">
            <thead>
              <tr className="bg-ink text-xs tracking-wider text-white uppercase">
                <th className="p-2">Date</th>
                <th className="p-2">Day</th>
                <th className="p-2">Class</th>
                <th className="p-2">Subject</th>
                <th className="p-2">Type</th>
                <th className="p-2">Room</th>
                {edit ? <th className="no-print p-2" /> : null}
              </tr>
            </thead>
            <tbody>
              {days.flatMap((day) =>
                rows
                  .filter((r) => r.date === day)
                  .map((r, i, list) => (
                    <tr key={r.id} className="border-t">
                      {i === 0 ? (
                        <>
                          <td className="p-2 font-semibold whitespace-nowrap" rowSpan={list.length}>
                            {fmtDate(day)}
                          </td>
                          <td className="p-2" rowSpan={list.length}>
                            {dayName(day)}
                          </td>
                        </>
                      ) : null}
                      <td className="p-2">{r.classSection}</td>
                      <td className="p-2 font-medium">{r.subject}</td>
                      <td className="p-2">{r.kind}</td>
                      <td className="p-2">{r.room || "—"}</td>
                      {edit ? (
                        <td className="no-print p-2">
                          <ApiAction
                            label="Remove"
                            method="DELETE"
                            endpoint={`/exams/datesheet/${r.id}`}
                            onDone={d.reload}
                          />
                        </td>
                      ) : null}
                    </tr>
                  )),
              )}
            </tbody>
          </table>
          <p className="text-muted mt-3 text-xs">
            Students should reach the exam room 15 minutes before the paper starts and bring their
            admit card and ID card.
          </p>
          <p className="mt-10 text-right text-sm font-semibold">Principal</p>
        </Card>
      )}
      {rows.length ? (
        <div className="no-print mt-3">
          <Button variant="ghost" size="sm" onClick={() => setEdit((v) => !v)}>
            {edit ? "Done editing" : "Remove papers"}
          </Button>
        </div>
      ) : null}
    </>
  );
}
