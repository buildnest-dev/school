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
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-[0_2px_10px_-8px_rgba(10,51,35,0.12)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs
            .filter((t) => t.n > 0)
            .map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setShow(t.key)}
                className={
                  show === t.key
                    ? "inline-flex h-8 items-center rounded-lg bg-[#0F6A4A] px-3 text-xs font-semibold text-white"
                    : "inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold text-[#4a554f] hover:bg-[#F6F7F4] hover:text-[#142019]"
                }
              >
                {t.label} ({t.n})
              </button>
            ))}
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 rounded-lg border-[#E5E7EB] px-3 text-xs"
          onClick={() => window.print()}
        >
          Print or save as PDF
        </Button>
      </div>
      <Card className="print-sheet max-w-4xl rounded-xl border-[#E5E7EB] bg-white shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] hover:translate-y-0">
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
