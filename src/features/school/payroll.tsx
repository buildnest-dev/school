"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Download,
  FileText,
  Search,
} from "@/components/ui/icons";
import { Avatar, PageHeader } from "@/components/shared/blocks";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { AREA_ROOT, ROLE_AREA } from "@/config/screens";
import { todayIso } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import { downloadCsv } from "../shared/csv";
import { PrintBoxes } from "../shared/print-boxes";
import { rupees } from "../shared/format";
import { sampleId, useData } from "../shared/use-data";
import { linesText, readLines, type PayLine } from "./pay-lines";
import { PayRulesUpload } from "./pay-rules-upload";

interface PayRow {
  staffId: string;
  name: string;
  employeeNo: string;
  earnings: PayLine[];
  deductions: PayLine[];
  net: number;
  autoNet?: number;
  attendance?: {
    workingDays: number;
    present: number;
    leave: number;
    absent: number;
    halfDays: number;
    late: number;
    unmarked: number;
    unpaidDays: number;
  } | null;
  slip: { id: string; status: "draft" | "paid"; net: number } | null;
}
interface Payroll {
  month: string;
  rows: PayRow[];
}

const samplePayroll = (month: string): Payroll => ({
  month,
  rows: [
    {
      staffId: "s-1",
      name: "Kavita Iyer",
      employeeNo: "EMP-001",
      earnings: [
        { label: "Basic", rupees: 28000 },
        { label: "Allowance", rupees: 6000 },
      ],
      deductions: [{ label: "Advance", rupees: 1000 }],
      net: 33000,
      slip: { id: "ps-1", status: "paid", net: 33000 },
    },
    {
      staffId: "s-2",
      name: "Arjun Menon",
      employeeNo: "EMP-002",
      earnings: [],
      deductions: [],
      net: 0,
      slip: null,
    },
  ],
});

const cardCls =
  "rounded-2xl border border-black/[0.07] bg-white shadow-[0_4px_20px_-14px_rgba(11,45,31,0.16)]";

const outlineBtn =
  "inline-flex h-10 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-4 text-xs font-semibold text-[#1b241f] shadow-[0_2px_8px_-4px_rgba(11,45,31,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";

const emeraldBtn =
  "inline-flex h-9 items-center justify-center rounded-lg bg-[#187952] px-4 text-xs font-semibold text-white shadow-[0_6px_14px_-8px_rgba(24,121,82,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#11593c] hover:shadow-[0_10px_20px_-8px_rgba(17,89,60,0.65)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";

function monthHeading(month: string) {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m) return month;
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function SalaryForm({
  row,
  busy,
  onSave,
}: {
  row: PayRow;
  busy: boolean;
  onSave: (earnings: PayLine[], deductions: PayLine[]) => void;
}) {
  const [earn, setEarn] = useState(linesText(row.earnings));
  const [cut, setCut] = useState(linesText(row.deductions));
  const e = readLines(earn);
  const c = readLines(cut);
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (e && c) onSave(e, c);
  };
  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field id="pay-e" label="Earnings" hint="One on each line, for example Basic: 28000" required>
        {(a) => <Textarea {...a} value={earn} onChange={(x) => setEarn(x.target.value)} />}
      </Field>
      <Field id="pay-d" label="Deductions" hint="One on each line. Leave empty if none.">
        {(a) => <Textarea {...a} value={cut} onChange={(x) => setCut(x.target.value)} />}
      </Field>
      {!e || !c ? (
        <p role="alert" className="text-bad text-sm">
          Write each line as Name: amount, in whole rupees.
        </p>
      ) : null}
      <Button type="submit" disabled={busy || !e?.length || !c}>
        Save salary
      </Button>
    </form>
  );
}

function PayrollBody({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (next: string) => void;
}) {
  const root = AREA_ROOT[ROLE_AREA[useSession().user?.role ?? "school_owner"]];
  const d = useData<Payroll>(`/payroll?month=${month}`, samplePayroll(month));
  const [editing, setEditing] = useState<PayRow | null>(null);
  const [details, setDetails] = useState<PayRow | null>(null);
  const [slipsOpen, setSlipsOpen] = useState(false);
  const [query, setQuery] = useState("");

  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  if (!d.data.rows.length) return <EmptyState title="No staff yet" />;

  const rows = d.data.rows;
  const totalStaff = rows.length;
  const pendingSetup = rows.filter((r) => !r.earnings.length).length;
  const draftCount = rows.filter((r) => r.slip?.status === "draft").length;
  const term = query.trim().toLowerCase();
  const visible = term
    ? rows.filter((r) => `${r.name} ${r.employeeNo}`.toLowerCase().includes(term))
    : rows;

  const patch = (id: string, f: (r: PayRow) => PayRow) => (p: Payroll) => ({
    ...p,
    rows: p.rows.map((r) => (r.staffId === id ? f(r) : r)),
  });

  const slipBoxes = rows.map((r) => ({
    key: r.staffId,
    title: r.name,
    subtitle: `Employee ID: ${r.employeeNo}`,
    lines: [
      ["Month", month],
      ...r.earnings.map((l) => [l.label, rupees(l.rupees)] as [string, string]),
      ...r.deductions.map((l) => [`Less: ${l.label}`, rupees(l.rupees)] as [string, string]),
      ...(r.attendance
        ? ([
            ["Days present", `${r.attendance.present} of ${r.attendance.workingDays}`],
            ["Unpaid days", String(r.attendance.unpaidDays)],
          ] as [string, string][])
        : []),
      ["Status", r.slip ? r.slip.status : "not made yet"],
    ] as [string, string][],
    total: ["Net pay", rupees(r.slip ? r.slip.net : r.net)] as [string, string],
  }));

  return (
    <>
      {slipsOpen ? (
        <PrintBoxes
          open
          onOpenChange={() => setSlipsOpen(false)}
          title={`Payslips, ${month}`}
          note="A box for each staff member: employee ID, pay, deductions and net pay."
          boxes={slipBoxes}
        />
      ) : null}

      {/* 4 KPI Summary Cards */}
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={cn(cardCls, "p-4 sm:p-5")}>
          <p className="text-xs font-medium text-[#66706a]">Total Staff</p>
          <p className="mt-1.5 text-2xl font-bold text-[#142019] tabular-nums">{totalStaff}</p>
        </div>

        <div className={cn(cardCls, "p-4 sm:p-5")}>
          <p className="text-xs font-medium text-[#66706a]">Salaries Pending Setup</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <p className="text-2xl font-bold text-[#142019] tabular-nums">
              {pendingSetup} / {totalStaff}
            </p>
            {pendingSetup > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3dc] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#9b660b]">
                <AlertTriangle className="size-3" aria-hidden="true" />
                Needs attention
              </span>
            ) : (
              <span className="rounded-full bg-[#e3f4ec] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#177a52]">
                All set
              </span>
            )}
          </div>
        </div>

        <div className={cn(cardCls, "p-4 sm:p-5")}>
          <p className="text-xs font-medium text-[#66706a]">Draft Payslips</p>
          <p className="mt-1.5 text-2xl font-bold text-[#142019] tabular-nums">{draftCount}</p>
        </div>

        <div className={cn(cardCls, "flex items-center justify-between gap-3 p-4 sm:p-5")}>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#66706a]">Payroll Month</p>
            <p className="mt-1.5 truncate text-xl font-bold text-[#142019]">
              {monthHeading(month)}
            </p>
          </div>
          <input
            type="month"
            aria-label="Payroll month"
            value={month}
            onChange={(e) => e.target.value && onMonthChange(e.target.value)}
            className="h-9 w-9 cursor-pointer rounded-lg border border-black/[0.12] bg-[#f4f6f4] px-2 text-xs text-transparent transition-colors hover:border-[#187952]"
            title="Change payroll month"
          />
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={d.busy}
            onClick={() =>
              d.send(
                "POST",
                "/payroll",
                { month },
                (p) => ({
                  ...p,
                  rows: p.rows.map((r) =>
                    r.slip || !r.earnings.length
                      ? r
                      : { ...r, slip: { id: sampleId(), status: "draft", net: r.net } },
                  ),
                }),
                "Payslips made",
              )
            }
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#134d34] px-4 text-xs font-semibold text-white shadow-[0_6px_16px_-8px_rgba(19,77,52,0.8)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0e3b27] hover:shadow-[0_12px_22px_-8px_rgba(14,59,39,0.7)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText className="size-4" aria-hidden="true" />
            Make payslips from attendance
          </button>

          <button
            type="button"
            disabled={d.busy}
            onClick={() =>
              d.send(
                "POST",
                "/payroll",
                { month, refresh: true },
                (p) => p,
                "Drafts worked out again",
              )
            }
            className={outlineBtn}
          >
            Recalculate drafts
          </button>

          <PayRulesUpload month={month} onDone={d.reload} />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => setSlipsOpen(true)} className={outlineBtn}>
            Download all payslips (PDF)
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsv(`payroll-${month}.csv`, [
                ["Employee no.", "Name", "Net pay", "Status"],
                ...rows
                  .filter((r) => r.slip)
                  .map((r) => [r.employeeNo, r.name, r.slip!.net, r.slip!.status]),
              ])
            }
            className={outlineBtn}
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download CSV
          </button>

          <label className="relative block w-full sm:w-auto">
            <span className="sr-only">Filter by name or ID</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#7b847e]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name / ID"
              className="h-10 w-full rounded-xl border border-black/[0.12] bg-white pr-3 pl-9 text-xs text-[#1b241f] placeholder:text-[#7b847e] focus:border-[#187952] focus:outline-none sm:w-52"
            />
          </label>
        </div>
      </div>

      {/* Full-width Staff Salary Cards */}
      {visible.length === 0 ? (
        <div className={cn(cardCls, "p-8 text-center text-sm text-[#66706a]")}>
          No staff matches “{query}”.
        </div>
      ) : (
        <ul className="grid w-full gap-3">
          {visible.map((r) => (
            <li key={r.staffId}>
              <div
                className={cn(
                  cardCls,
                  "flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-all duration-200 hover:border-[#187952]/30 hover:shadow-[0_10px_28px_-16px_rgba(11,45,31,0.22)]",
                )}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <Avatar
                    name={r.name}
                    className="size-11 flex-none bg-[#edf2ef] text-sm font-bold text-[#143d2c]"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[0.95rem] font-bold text-[#142019]">{r.name}</p>
                      {!r.earnings.length ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3dc] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#9b660b]">
                          <AlertTriangle className="size-3" aria-hidden="true" />
                          Salary not set
                        </span>
                      ) : r.slip ? (
                        <StatusBadge status={r.slip.status} />
                      ) : (
                        <span className="rounded-full bg-[#e3f4ec] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#177a52]">
                          {rupees(r.net)} / month
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#66706a]">
                      Employee ID: {r.employeeNo}
                      {r.slip
                        ? ` · This month: ${rupees(r.slip.net)}`
                        : r.earnings.length && r.autoNet !== undefined && r.autoNet !== r.net
                          ? ` · After attendance: ${rupees(r.autoNet)}`
                          : ""}
                    </p>
                    {r.attendance ? (
                      <p className="mt-0.5 text-xs text-[#6f7a73]">
                        Attendance: {r.attendance.present} present of {r.attendance.workingDays}{" "}
                        working days
                        {r.attendance.leave ? ` · ${r.attendance.leave} leave` : ""}
                        {r.attendance.absent ? ` · ${r.attendance.absent} absent` : ""}
                        {r.attendance.halfDays ? ` · ${r.attendance.halfDays} half` : ""}
                        {r.attendance.late ? ` · ${r.attendance.late} late` : ""}
                        {r.attendance.unmarked ? ` · ${r.attendance.unmarked} not marked yet` : ""}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => setEditing(r)} className={emeraldBtn}>
                    {r.earnings.length ? "Edit Salary" : "Set Salary"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetails(r)}
                    className="inline-flex h-9 items-center rounded-lg px-3 text-xs font-semibold text-[#3e4b44] transition-colors hover:bg-[#edf2ef] hover:text-[#11593c]"
                  >
                    View details
                  </button>
                  {r.slip ? (
                    <>
                      <Link
                        href={`${root}/print/payslip/${r.slip.id}`}
                        className="inline-flex h-9 items-center rounded-lg border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-colors hover:border-[#187952] hover:text-[#11593c]"
                      >
                        Payslip
                      </Link>
                      {r.slip.status === "draft" ? (
                        <>
                          <button
                            type="button"
                            disabled={d.busy}
                            onClick={() =>
                              d.send(
                                "PATCH",
                                `/payroll/${r.slip!.id}`,
                                {},
                                patch(r.staffId, (x) => ({
                                  ...x,
                                  slip: { ...x.slip!, status: "paid" },
                                })),
                                "Marked as paid",
                              )
                            }
                            className={emeraldBtn}
                          >
                            Mark paid
                          </button>
                          <button
                            type="button"
                            disabled={d.busy}
                            onClick={() =>
                              d.send(
                                "DELETE",
                                `/payroll/${r.slip!.id}`,
                                undefined,
                                patch(r.staffId, (x) => ({ ...x, slip: null })),
                                "Draft removed",
                              )
                            }
                            className="inline-flex h-9 items-center rounded-lg px-3 text-xs font-semibold text-[#9a2a1c] transition-colors hover:bg-[#fde8e6]"
                          >
                            Remove draft
                          </button>
                        </>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {details ? (
        <Dialog
          open
          onOpenChange={(o) => !o && setDetails(null)}
          title={`${details.name} — Salary details`}
        >
          <div className="grid gap-3 text-sm">
            <p className="text-muted">Employee ID: {details.employeeNo}</p>
            {details.earnings.length ? (
              <div className="rounded-xl bg-[#f5f7f6] p-3.5">
                <p className="mb-1.5 text-xs font-bold text-[#142019] uppercase">Earnings</p>
                <ul className="grid gap-1">
                  {details.earnings.map((l) => (
                    <li key={l.label} className="flex justify-between">
                      <span>{l.label}</span>
                      <strong className="tabular-nums">{rupees(l.rupees)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-muted">No earnings configured yet.</p>
            )}
            {details.deductions.length ? (
              <div className="rounded-xl bg-[#fdf3f2] p-3.5">
                <p className="mb-1.5 text-xs font-bold text-[#9a2a1c] uppercase">Deductions</p>
                <ul className="grid gap-1">
                  {details.deductions.map((l) => (
                    <li key={l.label} className="flex justify-between">
                      <span>{l.label}</span>
                      <strong className="tabular-nums">{rupees(l.rupees)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t border-black/[0.08] pt-3">
              <span className="font-semibold text-[#142019]">Usual Net Pay</span>
              <strong className="text-lg text-[#187952] tabular-nums">{rupees(details.net)}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditing(details);
                setDetails(null);
              }}
              className={emeraldBtn}
            >
              {details.earnings.length ? "Edit Salary" : "Set Salary"}
            </button>
          </div>
        </Dialog>
      ) : null}

      {editing ? (
        <Dialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          title={`Salary of ${editing.name}`}
        >
          <SalaryForm
            row={editing}
            busy={d.busy}
            onSave={async (earnings, deductions) => {
              const total = (l: PayLine[]) => l.reduce((s, x) => s + x.rupees, 0);
              const ok = await d.send(
                "PUT",
                "/payroll",
                { staffId: editing.staffId, earnings, deductions },
                patch(editing.staffId, (x) => ({
                  ...x,
                  earnings,
                  deductions,
                  net: total(earnings) - total(deductions),
                })),
                "Salary saved",
              );
              if (ok) setEditing(null);
            }}
          />
        </Dialog>
      ) : null}
    </>
  );
}

export function PayrollPage() {
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  return (
    <>
      <div className="mb-5">
        <h1 className="font-sans text-[1.65rem] leading-tight font-bold tracking-tight text-[#142019]">
          Payslips & Salary Management
        </h1>
        <p className="mt-1 text-sm text-[#66706a]">
          Generate, recalculate, and manage staff salaries based on attendance records.
        </p>
      </div>
      <PayrollBody key={month} month={month} onMonthChange={setMonth} />
    </>
  );
}

export function MyPayslips() {
  const root = AREA_ROOT[ROLE_AREA[useSession().user?.role ?? "teacher"]];
  const d = useData<{ id: string; month: string; net: number }[]>("/me/payslips", [
    { id: "ps-1", month: "2026-09", net: 33000 },
  ]);
  return (
    <>
      <PageHeader title="My payslips" description="Salary the school has marked as paid." />
      {d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock rows={2} />
      ) : !d.data.length ? (
        <EmptyState
          title="No payslips yet"
          hint="A payslip appears here after the school runs payroll for a month and marks it paid. If your salary has been paid and nothing shows, ask the accountant or the principal to run payroll for you."
        />
      ) : (
        <ul className="grid w-full gap-3">
          {d.data.map((s) => (
            <li key={s.id}>
              <Card className="flex items-center justify-between gap-3">
                <span>
                  <span className="text-ink block font-semibold">{s.month}</span>
                  <span className="text-muted text-sm">{rupees(s.net)}</span>
                </span>
                <Button asChild variant="ghost" size="sm">
                  <Link href={`${root}/print/payslip/${s.id}`}>View and print</Link>
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
