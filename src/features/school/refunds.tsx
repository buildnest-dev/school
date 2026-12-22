"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Download, Info, RefreshCw, Search } from "@/components/ui/icons";
import { DevNote } from "@/components/shared/blocks";
import { StatusBadge } from "@/components/ui/badge";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { apiRequest } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { downloadCsv } from "../shared/csv";
import { fmtDate, rupees } from "../shared/format";

interface RefundRow {
  id: string;
  status: string;
  amount: number;
  reason: string;
  requestedAt: string;
  invoiceNumber: string | null;
  studentName: string | null;
}

type TabKey = "all" | "requested" | "approved" | "rejected";

/** Soft pastel illustration: safe vault + clipboard checklist + rupee coin (matches design). */
function RefundsEmptyArt() {
  return (
    <svg viewBox="0 0 220 160" className="h-[140px] w-[196px]" fill="none" aria-hidden="true">
      {/* Soft cream blob backdrop */}
      <circle cx="110" cy="84" r="64" fill="#f3efe5" />
      <circle cx="148" cy="48" r="14" fill="#e6eee8" />

      {/* Subtle botanical leaves */}
      <g stroke="#9ab0a1" strokeWidth="1.5" strokeLinecap="round" fill="#d3e0d6" fillOpacity="0.65">
        <path d="M52 108C40 94 34 78 38 66" fill="none" />
        <ellipse cx="42" cy="88" rx="7" ry="3.5" transform="rotate(-38 42 88)" />
        <ellipse cx="48" cy="76" rx="6" ry="3" transform="rotate(-62 48 76)" />
        <path d="M168 104C178 90 182 76 178 62" fill="none" />
        <ellipse cx="176" cy="84" rx="7" ry="3.5" transform="rotate(35 176 84)" />
        <ellipse cx="170" cy="70" rx="6" ry="3" transform="rotate(60 170 70)" />
      </g>

      {/* Safe vault */}
      <g transform="translate(52 54)">
        <rect width="58" height="62" rx="8" fill="#dce3e0" stroke="#536059" strokeWidth="2" />
        <rect x="7" y="7" width="44" height="48" rx="5" fill="#eaf0ed" stroke="#536059" strokeWidth="1.5" />
        <rect x="8" y="62" width="10" height="5" rx="2" fill="#536059" />
        <rect x="40" y="62" width="10" height="5" rx="2" fill="#536059" />
        {/* Vault dial */}
        <circle cx="29" cy="31" r="13" fill="#fff" stroke="#536059" strokeWidth="1.8" />
        <circle cx="29" cy="31" r="4" fill="#7a8c82" />
        <line x1="29" y1="22" x2="29" y2="25" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="29" y1="37" x2="29" y2="40" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="20" y1="31" x2="23" y2="31" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="35" y1="31" x2="38" y2="31" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Clipboard receipt */}
      <g transform="translate(96 28)">
        <rect width="62" height="84" rx="8" fill="#fffdf8" stroke="#536059" strokeWidth="2" />
        <rect x="16" y="-8" width="30" height="14" rx="4" fill="#d9a86c" stroke="#536059" strokeWidth="1.8" />
        <circle cx="31" cy="-1" r="2.5" fill="#fffdf8" />
        {/* Orange/green header line */}
        <rect x="10" y="16" width="42" height="6" rx="3" fill="#e6b87d" opacity="0.65" />
        <rect x="10" y="30" width="28" height="4" rx="2" fill="#c8d1cc" />
        <rect x="10" y="40" width="42" height="4" rx="2" fill="#d8dfdb" />
        <rect x="10" y="50" width="36" height="4" rx="2" fill="#d8dfdb" />
        <rect x="10" y="60" width="24" height="4" rx="2" fill="#c8d1cc" />
      </g>

      {/* Rupee coin badge */}
      <g transform="translate(132 82)">
        <circle cx="24" cy="24" r="22" fill="#f3dfb3" stroke="#536059" strokeWidth="2" />
        <circle cx="24" cy="24" r="16" fill="#faeac8" stroke="#c99a4b" strokeWidth="1.3" />
        <text
          x="24"
          y="31"
          textAnchor="middle"
          fill="#6f501d"
          fontSize="20"
          fontWeight="700"
          fontFamily="system-ui, sans-serif"
        >
          ₹
        </text>
      </g>

      {/* Base shadow line */}
      <line x1="42" y1="124" x2="178" y2="124" stroke="#cbd4ce" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Refund requests. Approving one posts a negative payment; the school then pays the money back. */
export function Refunds() {
  const { toast } = useToast();
  const { user } = useSession();
  const [items, setItems] = useState<RefundRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const canDecide = user?.role === "school_owner" || user?.role === "principal";

  const load = useCallback(async () => {
    if (env.dataSource !== "api") return;
    setError(null);
    try {
      const res = await apiRequest<{ items: RefundRow[] }>("/fees/refunds");
      setItems(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load refunds.");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const decide = async (id: string, approve: boolean) => {
    setBusy(id);
    try {
      await apiRequest(`/fees/refunds/${id}/decision`, { method: "POST", body: { approve } });
      toast({ title: approve ? "Refund approved" : "Refund rejected" });
      await load();
    } catch (e) {
      toast({
        title: "Couldn’t save the decision",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  const all = items ?? [];
  const counts = {
    all: all.length,
    requested: all.filter((r) => r.status === "requested").length,
    approved: all.filter((r) => r.status === "approved").length,
    rejected: all.filter((r) => r.status === "rejected").length,
  };

  const term = query.trim().toLowerCase();
  const filtered = all.filter((r) => {
    if (tab !== "all" && r.status !== tab) return false;
    if (!term) return true;
    return `${r.studentName ?? ""} ${r.invoiceNumber ?? ""} ${r.reason ?? ""}`
      .toLowerCase()
      .includes(term);
  });

  const TABS: { key: TabKey; label: string }[] = [
    { key: "all", label: `All Requests (${counts.all})` },
    { key: "requested", label: `Pending Approval (${counts.requested})` },
    { key: "approved", label: `Approved (${counts.approved})` },
    { key: "rejected", label: `Rejected (${counts.rejected})` },
  ];

  return (
    <div className="grid w-full gap-5">
      <div>
        <Link
          href="/school/fees"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3.5 text-xs font-semibold text-[#1b241f] shadow-[0_2px_8px_-4px_rgba(11,45,31,0.1)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Fee collection
        </Link>
      </div>

      <div>
        <h1 className="font-sans text-[1.65rem] leading-tight font-bold tracking-tight text-[#142019]">
          Refunds
        </h1>
        <p className="mt-1 text-sm text-[#66706a]">
          Refund requests from student and parent accounts. A different person from the initiator
          must approve each refund.
        </p>
      </div>

      {env.dataSource !== "api" ? (
        <DevNote>Refunds are available once the school is connected to the live backend.</DevNote>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !items ? (
        <LoadingBlock />
      ) : (
        <>
          {/* Underline status tabs */}
          <div className="flex flex-wrap gap-1 border-b border-black/[0.08]">
            {TABS.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "relative px-3 pb-2.5 text-sm font-medium transition-colors",
                    active
                      ? "font-semibold text-[#142019]"
                      : "text-[#6b756f] hover:text-[#142019]",
                  )}
                >
                  {t.label}
                  {active ? (
                    <span className="absolute right-0 bottom-0 left-0 h-[2.5px] rounded-full bg-[#187952]" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Search + filter + CSV toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative w-full sm:min-w-[220px] sm:flex-1">
              <span className="sr-only">Search refund requests</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7b847e]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search refund requests by student name, invoice number, or reason..."
                className="h-10 w-full rounded-xl border border-black/[0.12] bg-white pr-4 pl-10 text-xs text-[#1b241f] placeholder:text-[#7b847e] focus:border-[#187952] focus:outline-none"
              />
            </label>

            <select
              aria-label="Filter by status"
              value={tab}
              onChange={(e) => setTab(e.target.value as TabKey)}
              className="h-10 rounded-xl border border-black/[0.12] bg-white px-3 text-xs font-medium text-[#1b241f] focus:border-[#187952] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="requested">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3.5 text-xs font-semibold text-[#1b241f] transition-all hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Refresh
            </button>

            <button
              type="button"
              onClick={() =>
                downloadCsv("refunds.csv", [
                  ["Student", "Invoice", "Amount", "Reason", "Requested", "Status"],
                  ...filtered.map((r) => [
                    r.studentName ?? "",
                    r.invoiceNumber ?? "",
                    r.amount,
                    r.reason,
                    fmtDate(r.requestedAt),
                    r.status,
                  ]),
                ])
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3.5 text-xs font-semibold text-[#1b241f] transition-all hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
            >
              <Download className="size-3.5" aria-hidden="true" />
              CSV
            </button>
          </div>

          {/* Empty state or live table */}
          {filtered.length === 0 ? (
            <section className="flex flex-col items-center justify-center rounded-2xl border border-black/[0.08] bg-white px-6 py-16 text-center shadow-[0_4px_20px_-14px_rgba(11,45,31,0.14)]">
              <RefundsEmptyArt />
              <h2 className="mt-2 font-sans text-lg font-bold text-[#142019]">
                {all.length === 0 ? "No refund requests yet" : "No matching refund requests"}
              </h2>
              <p className="mt-1.5 max-w-[44ch] text-sm text-[#66706a]">
                {all.length === 0
                  ? "When parents or students request a refund, they will appear here for verification and approval."
                  : "Try clearing your search or switching to another status tab."}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs text-[#6f7a73]">
                {all.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("all");
                      setQuery("");
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-4 font-semibold text-[#1b241f] hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
                  >
                    Clear filters
                  </button>
                ) : null}
                <Link
                  href="/school/fees"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#187952] px-4 font-semibold text-white shadow-[0_6px_14px_-8px_rgba(24,121,82,0.7)] hover:bg-[#11593c]"
                >
                  View fee collection
                </Link>
              </div>
              <p className="mt-6 inline-flex items-center gap-1.5 rounded-xl border border-black/[0.07] bg-[#f7f9f8] px-3.5 py-2 text-xs text-[#5d6861]">
                <Info className="size-3.5 flex-none text-[#c99a4b]" aria-hidden="true" />
                Tip: Refund requests undergo multi-level verification to prevent duplicate payouts.
              </p>
            </section>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-black/[0.08] bg-white shadow-[0_4px_20px_-14px_rgba(11,45,31,0.14)]">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-black/[0.07] bg-[#f8faf9] text-xs font-semibold text-[#5b665f]">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-4 py-3.5">Invoice</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Reason</th>
                    <th className="px-4 py-3.5">Requested</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  {filtered.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-[#f7faf8]">
                      <td className="px-5 py-3.5 font-semibold text-[#142019]">
                        {r.studentName ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-[#5b665f]">
                        {r.invoiceNumber ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#142019] tabular-nums">
                        {rupees(r.amount)}
                      </td>
                      <td className="max-w-[240px] truncate px-4 py-3.5 text-xs text-[#5b665f]">
                        {r.reason}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5b665f]">
                        {fmtDate(r.requestedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {canDecide && r.status === "requested" ? (
                          <span className="inline-flex gap-2">
                            <button
                              type="button"
                              disabled={busy === r.id}
                              onClick={() => decide(r.id, true)}
                              className="inline-flex h-8 items-center rounded-lg bg-[#187952] px-3 text-xs font-semibold text-white hover:bg-[#11593c] disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy === r.id}
                              onClick={() => decide(r.id, false)}
                              className="inline-flex h-8 items-center rounded-lg border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#9a2a1c] hover:bg-[#fde8e6] disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </span>
                        ) : (
                          <span className="text-xs text-[#8a948e]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
