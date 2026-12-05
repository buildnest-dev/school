"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { useServices } from "@/hooks/use-services";
import { fmtDate } from "./format";
import { SHEETS } from "./print-sheets";
import type { ScreenProps } from "./planned-screen";
import { useData } from "./use-data";

export function PrintScreen({ params }: ScreenProps) {
  const View = SHEETS[params.kind ?? ""];
  if (!View) return <EmptyState title="Nothing to print here" />;
  return <View id={params.ref ?? ""} />;
}

interface Doc {
  id: string;
  kind: string;
  title: string;
  reference: string;
  date: string;
}

function StudentPapers({ id }: { id: string }) {
  const d = useData<Doc[]>(`/students/${id}/documents`, [
    {
      id: "d1",
      kind: "Certificate",
      title: "Bonafide certificate",
      reference: "BON/2026/0004",
      date: "2026-10-12",
    },
    {
      id: "d2",
      kind: "Fee payment",
      title: "Term 2 tuition",
      reference: "RCP-0192",
      date: "2026-10-03",
    },
  ]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={2} />;
  return (
    <ul className="grid max-w-3xl gap-3">
      <li>
        <Card className="flex items-center justify-between gap-3">
          <span className="text-ink font-semibold">Report card</span>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/school/print/reportcard/${id}`}>Open</Link>
          </Button>
        </Card>
      </li>
      {d.data.map((x) => (
        <li key={x.id}>
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <span className="text-ink block font-semibold">{x.title}</span>
              <span className="text-muted text-sm">
                {x.kind}
                {x.reference ? ` · ${x.reference}` : ""} · {fmtDate(x.date)}
              </span>
            </span>
            <Button asChild variant="ghost" size="sm">
              <Link
                href={`/school/print/${x.kind === "Certificate" ? "certificate" : "receipt"}/${x.id}`}
              >
                Open
              </Link>
            </Button>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** Office: choose a student, then print a report card, certificate or fee receipt. */
export function PrintCentre() {
  const s = useServices();
  const students = useAsync(
    () => s.resource("students").list({ pageSize: 200, sort: "name", order: "asc" }),
    [s],
  );
  const [id, setId] = useState("");
  return (
    <>
      <PageHeader
        title="Print centre"
        description="Report cards, certificates and fee receipts. Use the print window to save a PDF."
      />
      <div className="mb-5 max-w-sm">
        <label htmlFor="print-student" className="mb-1.5 block text-sm font-semibold">
          Student
        </label>
        <Select id="print-student" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Choose a student</option>
          {students.data?.items.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · {x.classSection} · {x.admissionNo}
            </option>
          ))}
        </Select>
      </div>
      {id ? <StudentPapers key={id} id={id} /> : <EmptyState title="Choose a student" />}
    </>
  );
}
