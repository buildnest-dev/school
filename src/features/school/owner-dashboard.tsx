"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardCheck,
  Coins,
  CreditCard,
  FileText,
  GraduationCap,
  Users,
  IndianRupee,
} from "@/components/ui/icons";
import { Avatar } from "@/components/shared/blocks";
import { WelcomeBanner, greeting } from "@/components/shared/welcome-banner";
import { Button } from "@/components/ui/button";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { todayIso } from "@/config/env";
import { linkOn } from "@/config/features";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import { firstName, rupees, todayLabel } from "../shared/format";
import { useData } from "../shared/use-data";

interface Setup {
  subscription: string;
  periodEnd: string | null;
  checklist: { key: string; label: string; ok: boolean; detail: string }[];
}
const SETUP_LINK: Record<string, string> = {
  owner: "/school/settings",
  boards: "/school/settings",
  year: "/school/settings",
  classes: "/school/curriculum",
  staff: "/school/people",
  students: "/school/people",
  fees: "/school/fees/structure",
  bank: "/school/fees/payment-details",
};

const cardCls =
  "rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_4px_20px_-14px_rgba(11,45,31,0.18)]";

/** Horizontal connected node stepper for school setup progress. */
export function SetupCard() {
  const d = useData<Setup>("/school/status", {
    subscription: "trial",
    periodEnd: null,
    checklist: [],
  });
  const list = d.data?.checklist ?? [];
  const done = list.filter((c) => c.ok).length;
  const next = list.find((c) => !c.ok);
  const paused = d.data && ["restricted", "cancelled"].includes(d.data.subscription);
  if (!d.data || (!list.length && !paused)) return null;
  if (!next && !paused && !d.data.periodEnd) return null;

  // Compact up to 5 milestone nodes across the stepper (matches clean horizontal rhythm).
  const firstUnfinished = list.findIndex((c) => !c.ok);
  const steps = list.slice(0, 5);
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;

  return (
    <section className={cn(cardCls, "mb-5")}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[0.72rem] font-bold tracking-[0.08em] text-[#4c5a52] uppercase">
            <span>School setup progress</span>
            <span className="text-black/25">•</span>
            <span className="text-[#187952]">
              {done} of {list.length} steps completed
            </span>
          </div>

          {steps.length ? (
            <div className="mt-4">
              <div className="relative flex items-center justify-between">
                {/* Base line */}
                <div className="absolute right-0 left-0 h-1 rounded-full bg-[#e6ece8]" />
                {/* Filled emerald progress line */}
                <div
                  className="absolute left-0 h-1 rounded-full bg-[#1a8a5d] transition-all"
                  style={{ width: `${pct}%` }}
                />
                {steps.map((c, idx) => {
                  const isCurrent = idx === firstUnfinished;
                  return (
                    <span
                      key={c.key}
                      className={cn(
                        "relative z-10 grid size-5 place-items-center rounded-full text-[0.65rem] font-bold transition-colors",
                        c.ok
                          ? "bg-[#1a8a5d] text-white"
                          : isCurrent
                            ? "border-[3px] border-[#1a8a5d] bg-white"
                            : "border-2 border-[#d3dcd6] bg-white",
                      )}
                      aria-hidden="true"
                    >
                      {c.ok ? <Check className="size-3" /> : null}
                    </span>
                  );
                })}
              </div>
              <div className="mt-2 hidden justify-between gap-2 text-[0.72rem] sm:flex">
                {steps.map((c, idx) => {
                  const isCurrent = idx === firstUnfinished;
                  return (
                    <span
                      key={c.key}
                      className={cn(
                        "max-w-[140px] truncate",
                        isCurrent
                          ? "font-bold text-[#143024]"
                          : c.ok
                            ? "font-medium text-[#187952]"
                            : "text-[#6b7670]",
                      )}
                    >
                      {isCurrent ? `Current: ${c.label}` : c.label}
                      {c.ok ? " ✓" : ""}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}

          <p className="text-muted mt-2.5 text-xs">
            {next ? (
              <>
                <span className="font-semibold text-[#1b241f]">Next:</span> {next.label} ·{" "}
                {next.detail}
              </>
            ) : (
              "Everything is set up."
            )}
            {d.data.periodEnd ? (
              <>
                {" "}
                •{" "}
                {paused
                  ? `Plan ended on ${d.data.periodEnd}. Ask ZAQSA to renew it.`
                  : `Deadline: ${d.data.periodEnd}`}
              </>
            ) : null}
          </p>
        </div>

        {next ? (
          <Link
            href={SETUP_LINK[next.key] ?? "/school/settings"}
            className="inline-flex h-10 flex-none items-center gap-1.5 rounded-xl bg-[#187952] px-4 text-sm font-semibold text-white shadow-[0_6px_16px_-8px_rgba(24,121,82,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#11593c] hover:shadow-[0_12px_24px_-8px_rgba(17,89,60,0.65)] active:translate-y-0"
          >
            Continue Setup <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </section>
  );
}

interface Owner {
  date: string;
  students: {
    total: number;
    marked: number;
    present: number;
    late: number;
    absent: number;
    leave: number;
    absentList: { name: string; classLabel: string }[];
    classesNotMarked: string[];
  };
  staff: {
    total: number;
    present: number;
    late: number;
    halfDay: number;
    leave: number;
    absent: number;
    notMarked: number;
    leaders: { name: string; role: string; status: string; salary: number | null }[];
    absentList: { name: string; role: string; status: string }[];
  };
  pay: {
    month: string;
    monthlyBill: number;
    paid: number;
    draft: number;
    slips: number;
    people: { name: string; role: string; net: number }[];
  };
  money: {
    collectedToday: number;
    collectedMonth: number;
    outstanding: number;
    overdueInvoices: number;
  };
  admissions: { open: number; enrolledThisMonth: number; readyToAdmit: number };
  approvals: { certificates: number; refunds: number; leave: number };
}

const SAMPLE: Owner = {
  date: "2026-12-10",
  students: {
    total: 17,
    marked: 0,
    present: 0,
    late: 0,
    absent: 0,
    leave: 0,
    absentList: [],
    classesNotMarked: [],
  },
  staff: {
    total: 6,
    present: 0,
    late: 0,
    halfDay: 0,
    leave: 0,
    absent: 0,
    notMarked: 6,
    leaders: [],
    absentList: [],
  },
  pay: { month: "2026-12", monthlyBill: 0, paid: 0, draft: 0, slips: 0, people: [] },
  money: { collectedToday: 0, collectedMonth: 0, outstanding: 0, overdueInvoices: 0 },
  admissions: { open: 0, enrolledThisMonth: 0, readyToAdmit: 0 },
  approvals: { certificates: 0, refunds: 0, leave: 0 },
};

const STATUS: Record<string, { label: string; tone: string }> = {
  present: { label: "In school", tone: "bg-[#e3f4ec] text-[#177a52]" },
  late: { label: "Late", tone: "bg-[#fef3dc] text-[#9b660b]" },
  half_day: { label: "Half day", tone: "bg-[#fef3dc] text-[#9b660b]" },
  leave: { label: "On leave", tone: "bg-[#ebe8fc] text-[#4c3aa6]" },
  absent: { label: "Absent", tone: "bg-[#fde8e6] text-[#a93226]" },
  not_marked: { label: "Not marked yet", tone: "bg-[#f1f3f2] text-[#66706a]" },
  no_record: { label: "No staff record", tone: "bg-[#f1f3f2] text-[#66706a]" },
};

function Pill({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.not_marked!;
  return (
    <span
      className={cn("rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold whitespace-nowrap", s.tone)}
    >
      {s.label}
    </span>
  );
}

/** Segmented color bar + dot legend with big bold numbers underneath (matches reference UI). */
function Split({ rows }: { rows: [string, number, string][] }) {
  const total = rows.reduce((n, r) => n + r[1], 0);
  const allEmpty = total === 0 || rows.slice(0, -1).every((r) => r[1] === 0);
  return (
    <div className="grid gap-3.5">
      <div
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-[#eaeeeb]"
        role="img"
        aria-label={rows.map(([l, n]) => `${l} ${n}`).join(", ")}
      >
        {allEmpty
          ? rows.map(([l, , c]) => (
              <span key={l} className={cn(c, "flex-1 opacity-85")} />
            ))
          : rows.map(([l, n, c]) =>
              n && total ? (
                <span key={l} className={c} style={{ width: `${(n / total) * 100}%` }} />
              ) : null,
            )}
      </div>
      <ul
        className={cn(
          "grid grid-cols-2 gap-3 sm:grid-cols-3",
          rows.length >= 6 ? "lg:grid-cols-6" : "lg:grid-cols-5",
        )}
      >
        {rows.map(([l, n, c]) => (
          <li key={l} className="min-w-0">
            <span className="flex items-center gap-1.5 text-[0.72rem] text-[#66706a]">
              <span className={cn("size-2 flex-none rounded-full", c)} aria-hidden="true" />
              <span className="truncate">{l}</span>
            </span>
            <strong className="mt-1 block text-base font-bold text-[#1b241f] tabular-nums">
              {n}
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  iconTone,
  topTone,
  label,
  badge,
  badgeTone,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconTone: string;
  topTone?: string;
  label: string;
  badge: string;
  badgeTone: string;
  value: string;
  hint: string;
}) {
  return (
    <div
      className={cn(
        cardCls,
        "flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-[#E5E7EB] p-4 sm:p-5",
        topTone && `border-t-[3px] ${topTone}`,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-[0.8rem] font-semibold text-[#3f4a43]">
          <span className={cn("grid size-7 flex-none place-items-center rounded-lg", iconTone)}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate">{label}</span>
        </span>
        <span
          className={cn(
            "flex-none rounded-full px-2 py-0.5 text-[0.65rem] font-bold whitespace-nowrap",
            badgeTone,
          )}
        >
          {badge}
        </span>
      </div>
      <div>
        <p className="text-[clamp(1.2rem,2.1vw,1.45rem)] leading-tight font-bold tracking-tight break-words text-[#142019] tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs text-[#727c76]">{hint}</p>
      </div>
    </div>
  );
}

const Row = ({ left, sub, right }: { left: string; sub?: string; right: React.ReactNode }) => (
  <li className="flex items-center justify-between gap-3 py-2.5">
    <span className="min-w-0">
      <span className="text-ink block truncate text-sm font-semibold">{left}</span>
      {sub ? <span className="text-muted block truncate text-xs">{sub}</span> : null}
    </span>
    {right}
  </li>
);

/** The owner's home: polished executive view of attendance, staff, fees, salaries and approvals. */
export function OwnerDashboard() {
  const { user } = useSession();
  const d = useData<Owner>("/dashboards/owner", SAMPLE);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock label="Loading the dashboard" />;
  const o = d.data;
  const off = user?.disabledFeatures;
  const waiting = o.approvals.certificates + o.approvals.refunds + o.approvals.leave;
  const quick = [
    {
      href: "/school/approvals",
      label: waiting ? `Review Approvals (${waiting})` : "Review Approvals",
      icon: ClipboardCheck,
    },
    { href: "/school/reports", label: "Generate Reports", icon: FileText },
    { href: "/school/payroll", label: "Process Payroll", icon: CreditCard },
  ].filter((q) => linkOn(q.href, off));

  const sPct = o.students.marked
    ? Math.round(((o.students.present + o.students.late) / o.students.marked) * 100)
    : null;
  const staffIn = o.staff.present + o.staff.late + o.staff.halfDay;

  return (
    <>
      <WelcomeBanner
        eyebrow={todayLabel(todayIso())}
        title={`${greeting()}, ${firstName(user?.name ?? "")}!`}
        subtitle="Your whole school today: who is here, what is paid, and what needs your attention."
        actions={quick.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group inline-flex h-9 items-center gap-2 rounded-lg border border-white/80 bg-white px-4 text-[0.8rem] font-semibold text-[#123526] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#f2d079] hover:bg-[#f2d079] hover:text-[#102d20] hover:shadow-[0_8px_18px_-6px_rgba(242,208,121,0.55)] active:translate-y-0"
          >
            <Icon
              className="size-4 flex-none text-[#187952] transition-colors group-hover:text-[#102d20]"
              aria-hidden="true"
            />
            {label}
          </Link>
        ))}
      />

      <SetupCard />

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={GraduationCap}
          iconTone="bg-[#e3f4ec] text-[#177a52]"
          topTone="border-t-[#1d9f6f]"
          label="Students in School"
          badge={sPct === null ? "Attendance Pending" : `${sPct}% present`}
          badgeTone={sPct === null ? "bg-[#fef3dc] text-[#9b660b]" : "bg-[#e3f4ec] text-[#177a52]"}
          value={
            sPct === null
              ? `${o.students.total} Enrolled`
              : `${o.students.present + o.students.late} Present`
          }
          hint={
            sPct === null
              ? "No classes marked yet"
              : `of ${o.students.marked} marked · ${o.students.absent} absent`
          }
        />
        <KpiCard
          icon={Users}
          iconTone="bg-[#fcece7] text-[#a94a2a]"
          topTone="border-t-[#df5e56]"
          label="Staff in School"
          badge={
            o.staff.notMarked > 0
              ? `${o.staff.notMarked} Pending`
              : `${o.staff.absent} Absent`
          }
          badgeTone={
            o.staff.notMarked > 0
              ? "bg-[#fde8e6] text-[#a93226]"
              : "bg-[#e3f4ec] text-[#177a52]"
          }
          value={
            o.staff.notMarked === o.staff.total
              ? `${o.staff.total} on Register`
              : `${staffIn} In School`
          }
          hint={
            o.staff.notMarked === o.staff.total
              ? "Attendance not marked"
              : `of ${o.staff.total} · ${o.staff.leave} on leave`
          }
        />
        <KpiCard
          icon={IndianRupee}
          iconTone="bg-[#e3f4ec] text-[#177a52]"
          topTone="border-t-[#7c6dd8]"
          label="Fees Collected Today"
          badge={o.money.collectedMonth > 0 ? "Active" : "₹0 today"}
          badgeTone="bg-[#e3f4ec] text-[#177a52]"
          value={rupees(o.money.collectedToday)}
          hint={`${rupees(o.money.collectedMonth)} this month`}
        />
        <KpiCard
          icon={Coins}
          iconTone="bg-[#fef3dc] text-[#9b660b]"
          topTone="border-t-[#e5a230]"
          label="Fees Outstanding"
          badge={o.money.overdueInvoices > 0 ? "Action required" : "All clear"}
          badgeTone={
            o.money.overdueInvoices > 0
              ? "bg-[#fef3dc] text-[#9b660b]"
              : "bg-[#e3f4ec] text-[#177a52]"
          }
          value={rupees(o.money.outstanding)}
          hint={`${o.money.overdueInvoices} invoices overdue`}
        />
      </div>

      {/* Students Today & Staff Today */}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <section className={cardCls}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 flex-none place-items-center rounded-xl bg-[#e3f4ec] text-[#177a52]">
                <Users className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[1rem] font-bold text-[#142019]">Students Today</h2>
                <p className="text-xs text-[#6f7a73]">{o.students.total} Enrolled</p>
              </div>
            </div>
            <Link
              href="/school/attendance"
              className="group inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#187952] hover:text-white hover:shadow-[0_8px_18px_-8px_rgba(24,121,82,0.6)] active:translate-y-0"
            >
              <ClipboardCheck
                className="size-3.5 text-[#177a52] transition-colors group-hover:text-white"
                aria-hidden="true"
              />
              Mark Attendance
            </Link>
          </div>
          <Split
            rows={[
              ["Present", o.students.present, "bg-[#22a06b]"],
              ["Late", o.students.late, "bg-[#f2a93b]"],
              ["Absent", o.students.absent, "bg-[#e05248]"],
              ["Leave", o.students.leave, "bg-[#7c6dd8]"],
              ["Not Marked", Math.max(0, o.students.total - o.students.marked), "bg-[#d6dce0]"],
            ]}
          />
          {o.students.absentList.length ? (
            <div className="mt-4">
              <p className="text-muted mb-1 text-xs font-bold tracking-wide uppercase">
                Absent today
              </p>
              <ul className="divide-line divide-y">
                {o.students.absentList.map((s) => (
                  <Row
                    key={s.name + s.classLabel}
                    left={s.name}
                    sub={s.classLabel}
                    right={<Pill status="absent" />}
                  />
                ))}
              </ul>
            </div>
          ) : null}
          {o.students.classesNotMarked.length ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#f5dfa9] bg-[#fff8e6] px-3.5 py-2.5 text-xs text-[#6f4e0c]">
              <AlertCircle className="mt-0.5 size-4 flex-none text-[#c98b16]" aria-hidden="true" />
              <p>
                <strong className="font-bold text-[#523906]">Pending Attendance:</strong>{" "}
                {o.students.classesNotMarked.join(", ")}
              </p>
            </div>
          ) : null}
        </section>

        <section className={cardCls}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 flex-none place-items-center rounded-xl bg-[#e3f4ec] text-[#177a52]">
                <Users className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[1rem] font-bold text-[#142019]">Staff Today</h2>
                <p className="text-xs text-[#6f7a73]">{o.staff.total} Registered</p>
              </div>
            </div>
            <Link
              href="/school/staff"
              className="inline-flex h-9 items-center rounded-xl border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#187952] hover:text-white hover:shadow-[0_8px_18px_-8px_rgba(24,121,82,0.6)] active:translate-y-0"
            >
              View Staff Directory
            </Link>
          </div>
          {o.staff.leaders.length ? (
            <ul className="divide-line mb-4 divide-y">
              {o.staff.leaders.map((l) => (
                <li key={l.name + l.role} className="flex items-center justify-between gap-3 py-2">
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar name={l.name} className="size-8 bg-[#edf1ee] text-xs font-bold text-[#2b3c33]" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[#1b241f]">
                        {l.name}
                      </span>
                      <span className="block truncate text-xs text-[#6f7a73] capitalize">
                        {l.role.replace(/_/g, " ")}
                      </span>
                    </span>
                  </span>
                  <Pill status={l.status} />
                </li>
              ))}
            </ul>
          ) : null}
          <Split
            rows={[
              ["In School", o.staff.present, "bg-[#22a06b]"],
              ["Late", o.staff.late, "bg-[#f2a93b]"],
              ["Half Day", o.staff.halfDay, "bg-[#e9965c]"],
              ["Leave", o.staff.leave, "bg-[#7c6dd8]"],
              ["Absent", o.staff.absent, "bg-[#e05248]"],
              ["Not Marked", o.staff.notMarked, "bg-[#d6dce0]"],
            ]}
          />
          {o.staff.absentList.length ? (
            <ul className="divide-line mt-4 divide-y">
              {o.staff.absentList.map((s) => (
                <Row key={s.name} left={s.name} sub={s.role} right={<Pill status={s.status} />} />
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      {/* Bottom Row: Salaries + Approvals & Admissions */}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.45fr_1fr]">
        <section className={cardCls}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[1rem] font-bold text-[#142019]">Salaries</h2>
              <p className="text-xs text-[#6f7a73]">{o.pay.month} · visible to you only</p>
            </div>
            <Link
              href="/school/payroll"
              className="inline-flex h-8 items-center rounded-xl border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#187952] hover:text-white hover:shadow-[0_8px_18px_-8px_rgba(24,121,82,0.6)] active:translate-y-0"
            >
              Payroll
            </Link>
          </div>
          <dl className="mb-3 grid gap-3 sm:grid-cols-3">
            {[
              ["Monthly salary bill", o.pay.monthlyBill],
              ["Paid this month", o.pay.paid],
              ["Waiting to be paid", o.pay.draft],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-xl bg-[#f5f7f6] p-3.5">
                <dt className="text-xs text-[#66706a]">{k}</dt>
                <dd className="mt-1 text-lg font-bold text-[#142019] tabular-nums">
                  {rupees(Number(v))}
                </dd>
              </div>
            ))}
          </dl>
          {o.pay.people.length ? (
            <ul className="divide-line divide-y">
              {o.pay.people.map((p) => (
                <Row
                  key={p.name}
                  left={p.name}
                  sub={p.role}
                  right={<strong className="text-ink text-sm tabular-nums">{rupees(p.net)}</strong>}
                />
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#6f7a73]">
              No salaries are set up yet. Add them in Payroll.
            </p>
          )}
        </section>

        <div className="grid gap-5">
          <section className={cardCls}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[1rem] font-bold text-[#142019]">Waiting for a decision</h2>
              <Button asChild variant="ghost" size="sm">
                <Link href="/school/approvals">Open approval inbox</Link>
              </Button>
            </div>
            {waiting === 0 ? (
              <p className="text-sm text-[#6f7a73]">Nothing is waiting.</p>
            ) : (
              <ul className="divide-line divide-y">
                {o.approvals.certificates ? (
                  <Row
                    left="Certificate requests"
                    right={<strong>{o.approvals.certificates}</strong>}
                  />
                ) : null}
                {o.approvals.refunds ? (
                  <Row left="Refund requests" right={<strong>{o.approvals.refunds}</strong>} />
                ) : null}
                {o.approvals.leave ? (
                  <Row left="Staff leave" right={<strong>{o.approvals.leave}</strong>} />
                ) : null}
              </ul>
            )}
          </section>

          <section className={cardCls}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-[1rem] font-bold text-[#142019]">Admissions</h2>
              <Link
                href="/school/admissions"
                className="inline-flex h-8 items-center rounded-xl border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#187952] hover:text-white hover:shadow-[0_8px_18px_-8px_rgba(24,121,82,0.6)] active:translate-y-0"
              >
                Open
              </Link>
            </div>
            <ul className="divide-line divide-y">
              <Row left="Applications in progress" right={<strong>{o.admissions.open}</strong>} />
              <Row left="Ready to admit" right={<strong>{o.admissions.readyToAdmit}</strong>} />
              <Row
                left="New students this month"
                right={<strong>{o.admissions.enrolledThisMonth}</strong>}
              />
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
