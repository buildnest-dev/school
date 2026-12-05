"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { useBrand } from "../shared/brand";
import { ReportCardDoc, type ReportCardData } from "../shared/print-sheets";
import { ChildPage } from "./child";

type Show = "all" | "mid" | "final";

function Body({ id }: { id: string }) {
  const { brand } = useBrand();
  const d = useAsync(() => apiRequest<ReportCardData>(`/report-cards/students/${id}`), [id]);
  const [show, setShow] = useState<Show>("all");
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={4} />;
  const r = d.data;
  const mids = r.cards.filter((c) => c.exam.kind === "mid").length;
  const finals = r.cards.length - mids;
  if (!r.cards.length)
    return (
      <EmptyState
        title="No result published yet"
        hint="The school publishes results after the marks are checked."
      />
    );
  const tabs: { key: Show; label: string; n: number }[] = [
    { key: "all", label: "All", n: r.cards.length },
    { key: "mid", label: "Mid-term", n: mids },
    { key: "final", label: "Final", n: finals },
  ];
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        {tabs
          .filter((t) => t.n > 0)
          .map((t) => (
            <Button
              key={t.key}
              size="sm"
              variant={show === t.key ? "primary" : "ghost"}
              onClick={() => setShow(t.key)}
            >
              {t.label} ({t.n})
            </Button>
          ))}
        <Button size="sm" variant="ghost" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
      </div>
      <Card className="print-sheet max-w-4xl bg-white">
        <ReportCardDoc r={r} brand={brand} show={show} />
      </Card>
    </>
  );
}

/**
 * Results for a parent (each child) or a student: the published report card in a proper format,
 * with the mid-term and final results, a filter, and a print button.
 */
export function FamilyReportCards() {
  return (
    <ChildPage title="Results" description="Mid-term and final results for">
      {(id) => <Body key={id} id={id} />}
    </ChildPage>
  );
}
