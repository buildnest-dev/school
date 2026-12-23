"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  CalendarCheck,
  CalendarDays,
  Clock,
  Coins,
  FileText,
  IndianRupee,
  MessageSquare,
  Pencil,
} from "@/components/ui/icons";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Avatar, DevNote } from "@/components/shared/blocks";
import { greeting } from "@/components/shared/welcome-banner";
import { StatusBadge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { env, todayIso } from "@/config/env";
import { linkOn } from "@/config/features";
import { useAsync } from "@/hooks/use-async";
import { useServices } from "@/hooks/use-services";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import type { CertificateType } from "@/types";
import { firstName, fmtDate, rupees, todayLabel } from "../shared/format";
import { ParentMeetingRequests } from "../shared/meetings";
import { DayTable } from "../shared/day-table";
import { FamilyBillCard } from "./bill";
import { ChildPage, useActiveChild } from "./child";
import { AttendanceGauge, ParentHeroBanner, ResultsSparkline } from "./home-visuals";
import { PayCard } from "./pay-card";
import { ProofUpload } from "./proof-upload";
import {
  PARENT_CARD,
  PARENT_OUTLINE_BTN,
  PARENT_PRIMARY_BTN,
  ParentKpiCard,
  ParentSectionHeader,
  ParentSplitBar,
} from "./ui";

const BRIEF_META = {
  homework: {
    Icon: Pencil,
    label: "Homework",
    dot: "bg-[#fff4dc] text-[#b46d0b] border-[#f6dfa6]",
    pill: "bg-[#fef3dc] text-[#9b660b]",
    cta: "View Task",
    href: "/parent/homework",
  },
  fee: {
    Icon: IndianRupee,
    label: "Fees",
    dot: "bg-[#fde8e6] text-[#b4362c] border-[#f5c7c2]",
    pill: "bg-[#fde8e6] text-[#a93226]",
    cta: "Pay Instantly",
    href: "/parent/fees",
  },
  notice: {
    Icon: Bell,
    label: "Notice",
    dot: "bg-[#e3f4ec] text-[#177a52] border-[#bee5d3]",
    pill: "bg-[#e3f4ec] text-[#177a52]",
    cta: "View Notice",
    href: "/parent/notices",
  },
  event: {
    Icon: CalendarDays,
    label: "Event",
    dot: "bg-[#ebe8fc] text-[#5a46b8] border-[#d3ccf5]",
    pill: "bg-[#ebe8fc] text-[#4c3aa6]",
    cta: "View Calendar",
    href: "/parent/calendar",
  },
} as const;

/** Crisp white full-width fee ledger table matching the SaaS design system. */
function ParentLedgerTable({
  rows,
}: {
  rows: {
    id: string;
    date: string;
    description: string;
    debit: number;
    credit: number;
    balance: number;
  }[];
}) {
  if (rows.length === 0) {
    return (
      <div className={PARENT_CARD}>
        <EmptyState title="No ledger entries yet" hint="Invoices and payments appear here." />
      </div>
    );
  }
  return (
    <section className={cn(PARENT_CARD, "overflow-hidden p-0")}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-4">
        <div>
          <h2 className="text-[1rem] font-bold text-[#142019]">Fee ledger</h2>
          <p className="text-xs text-[#66706a]">{rows.length} recorded entries</p>
        </div>
        <span className="rounded-full bg-[#F6F7F4] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#55615a]">
          INR (₹)
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Fee ledger</caption>
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F6F7F4] text-[0.7rem] font-bold tracking-[0.06em] text-[#5c6861] uppercase">
              <th scope="col" className="px-5 py-3">
                Date
              </th>
              <th scope="col" className="px-5 py-3">
                Entry
              </th>
              <th scope="col" className="px-5 py-3 text-right">
                Charged
              </th>
              <th scope="col" className="px-5 py-3 text-right">
                Paid
              </th>
              <th scope="col" className="px-5 py-3 text-right">
                Balance
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {rows.map((r) => (
              <tr key={r.id} className="transition-colors hover:bg-[#fafbfa]">
                <td className="px-5 py-3.5 whitespace-nowrap text-[#4a554f]">
                  {fmtDate(r.date)}
                </td>
                <td className="px-5 py-3.5 font-medium text-[#142019]">{r.description}</td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap text-[#4a554f] tabular-nums">
                  {r.debit ? rupees(r.debit) : "—"}
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap font-medium text-[#177a52] tabular-nums">
                  {r.credit ? rupees(r.credit) : "—"}
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap font-bold text-[#142019] tabular-nums">
                  {rupees(r.balance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Parent and student home: campus hero banner, 4 visual KPI cards, timeline briefing and pastel module grid. */
export function FamilyHome() {
  const s = useServices();
  const { user } = useSession();
  const a = useActiveChild();
  const cid = a.child?.id;

  const briefing = useAsync(
    () => (cid ? s.family.briefing(cid) : Promise.resolve(undefined)),
    [s, cid],
  );
  const att = useAsync(
    () => (cid ? s.family.attendance(cid) : Promise.resolve(undefined)),
    [s, cid],
  );
  const hw = useAsync(
    () => (cid ? s.family.homework(cid) : Promise.resolve(undefined)),
    [s, cid],
  );
  const res = useAsync(
    () => (cid ? s.family.results(cid) : Promise.resolve(undefined)),
    [s, cid],
  );
  // Fees are for parents only; the server refuses a student.
  const feesFor = user?.role === "parent" ? cid : undefined;
  const ledger = useAsync(
    () => (feesFor ? s.family.ledger(feesFor) : Promise.resolve(undefined)),
    [s, feesFor],
  );

  if (a.error) return <ErrorState message={a.error.message} onRetry={a.reload} />;
  if (!a.child || !briefing.data) return <LoadingBlock />;

  const isParent = user?.role === "parent";
  const off = user?.disabledFeatures;

  const totalDays = att.data
    ? att.data.presentDays + att.data.absentDays + att.data.lateDays
    : 0;
  const attPct = totalDays && att.data ? Math.round((att.data.presentDays / totalDays) * 100) : null;
  const pendingHw = hw.data ? hw.data.filter((h) => h.status === "pending") : [];
  const hwPending = pendingHw.length;
  const hwTotal = hw.data?.length ?? 0;
  const nextHw = pendingHw[0] ?? null;
  const bal = ledger.data?.at(-1)?.balance ?? 0;
  const resPcts = res.data
    ? res.data.map((r) => (r.max ? Math.round((r.marks / r.max) * 100) : 0))
    : [];
  const avgPct = resPcts.length
    ? Math.round(resPcts.reduce((sum, n) => sum + n, 0) / resPcts.length)
    : null;
  const bestPct = resPcts.length ? Math.max(...resPcts) : null;

  const shortcuts = (
    isParent
      ? [
          {
            href: "/parent/attendance",
            label: "Attendance Tracking",
            hint: "Daily presence & leave log",
            Icon: CalendarCheck,
            bg: "bg-[#f2fbf7] border-[#d3ede1] hover:border-[#1ba673]/50",
            iconBg: "bg-[#1ba673] text-white",
          },
          {
            href: "/parent/homework",
            label: "Homework & Tasks",
            hint: "Assigned, pending & grades",
            Icon: Pencil,
            bg: "bg-[#fffaf0] border-[#f6e3ba] hover:border-[#e6a026]/50",
            iconBg: "bg-[#e6a026] text-white",
          },
          {
            href: "/parent/results",
            label: "Results & Grades",
            hint: "Report cards & test scores",
            Icon: BarChart3,
            bg: "bg-[#f6f4fe] border-[#ddd7f7] hover:border-[#6f5ed3]/50",
            iconBg: "bg-[#6f5ed3] text-white",
          },
          {
            href: "/parent/fees",
            label: "Fees & Payments",
            hint: "Ledger, receipts & UPI",
            Icon: IndianRupee,
            bg: "bg-[#fef4f3] border-[#f7d3d0] hover:border-[#df5750]/50",
            iconBg: "bg-[#df5750] text-white",
          },
          {
            href: "/parent/documents",
            label: "Official Documents",
            hint: "Bonafide, TC & certificates",
            Icon: FileText,
            bg: "bg-[#fdf3f8] border-[#f2d0e2] hover:border-[#d84d90]/50",
            iconBg: "bg-[#d84d90] text-white",
          },
          ...(env.dataSource === "api"
            ? [
                {
                  href: "/parent/certificates",
                  label: "Certificates & Requests",
                  hint: "Apply & track requests",
                  Icon: Award,
                  bg: "bg-[#f2f7fe] border-[#cfe0fa] hover:border-[#2e7ee6]/50",
                  iconBg: "bg-[#2e7ee6] text-white",
                },
              ]
            : [
                {
                  href: "/parent/ptm",
                  label: "Teacher PTM Booking",
                  hint: "Schedule meetings with teachers",
                  Icon: MessageSquare,
                  bg: "bg-[#f2f7fe] border-[#cfe0fa] hover:border-[#2e7ee6]/50",
                  iconBg: "bg-[#2e7ee6] text-white",
                },
              ]),
        ]
      : [
          {
            href: "/student/timetable",
            label: "Today’s Timetable",
            hint: "Periods, rooms & teachers",
            Icon: Clock,
            bg: "bg-[#f2fbf7] border-[#d3ede1] hover:border-[#1ba673]/50",
            iconBg: "bg-[#1ba673] text-white",
          },
          {
            href: "/student/homework",
            label: "Homework & Tasks",
            hint: "Tasks due soon",
            Icon: Pencil,
            bg: "bg-[#fffaf0] border-[#f6e3ba] hover:border-[#e6a026]/50",
            iconBg: "bg-[#e6a026] text-white",
          },
          ...(env.dataSource === "api"
            ? []
            : [
                {
                  href: "/student/exams",
                  label: "Exam Schedule",
                  hint: "Upcoming dates & rooms",
                  Icon: CalendarDays,
                  bg: "bg-[#fef4f3] border-[#f7d3d0] hover:border-[#df5750]/50",
                  iconBg: "bg-[#df5750] text-white",
                },
              ]),
          {
            href: "/student/results",
            label: "Results & Grades",
            hint: "Marks & report cards",
            Icon: BarChart3,
            bg: "bg-[#f6f4fe] border-[#ddd7f7] hover:border-[#6f5ed3]/50",
            iconBg: "bg-[#6f5ed3] text-white",
          },
        ]
  ).filter((q) => linkOn(q.href, off));

  const childFirst = a.child.name.split(" ")[0] ?? a.child.name;
  const heroSubtitle = isParent
    ? bal > 0
      ? `Here is your daily briefing for ${childFirst} today. Everything is on track except pending fees.`
      : `Here is your daily briefing for ${childFirst} today. Everything is on track.`
    : `Here is your day for Class ${a.child.classSection}.`;

  const visibleBriefItems = briefing.data.items.filter((i) => isParent || i.kind !== "fee");

  return (
    <div className="grid gap-5">
      <ParentHeroBanner
        eyebrow={`${todayLabel(todayIso())} • ${a.child.name} • Class ${a.child.classSection}`}
        title={isParent ? `${greeting()}, ${firstName(user?.name ?? "")}!` : `Hi, ${childFirst}!`}
        subtitle={heroSubtitle}
        sealTop={`${isParent ? "Parent" : "Student"} Portal • Grade ${a.child.classSection}`}
        sealBottom="Academic Excellence Seal"
        actions={
          isParent ? (
            <>
              {linkOn("/parent/fees", off) ? (
                <Link
                  href="/parent/fees"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-[#f7d87c] to-[#e7bd4f] px-4 text-[0.82rem] font-bold text-[#0A3323] shadow-[0_8px_20px_-8px_rgba(247,216,124,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#fae193] hover:to-[#ecc65e]"
                >
                  <IndianRupee className="size-4 flex-none" aria-hidden="true" />
                  {bal > 0 ? `Quick Pay Fees (${rupees(bal)})` : "Fees & Ledger"}
                </Link>
              ) : null}
              {env.dataSource !== "api" && linkOn("/parent/ptm", off) ? (
                <Link
                  href="/parent/ptm"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-black/25 px-4 text-[0.82rem] font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-black/35"
                >
                  <CalendarDays className="size-4 flex-none" aria-hidden="true" />
                  Book Teacher PTM
                </Link>
              ) : null}
              {linkOn("/parent/attendance", off) ? (
                <Link
                  href="/parent/attendance"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-black/25 px-4 text-[0.82rem] font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-black/35"
                >
                  <BarChart3 className="size-4 flex-none" aria-hidden="true" />
                  {attPct !== null ? `View Attendance (${attPct}%)` : "View Attendance"}
                </Link>
              ) : null}
            </>
          ) : (
            <>
              {linkOn("/student/timetable", off) ? (
                <Link
                  href="/student/timetable"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-[#f7d87c] to-[#e7bd4f] px-4 text-[0.82rem] font-bold text-[#0A3323] shadow-[0_8px_20px_-8px_rgba(247,216,124,0.65)] transition-all duration-200 hover:-translate-y-0.5"
                >
                  <Clock className="size-4" aria-hidden="true" />
                  Today’s Timetable
                </Link>
              ) : null}
              {linkOn("/student/homework", off) ? (
                <Link
                  href="/student/homework"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-black/25 px-4 text-[0.82rem] font-semibold text-white backdrop-blur-sm transition-all hover:bg-black/35"
                >
                  <Pencil className="size-4" aria-hidden="true" />
                  Homework
                </Link>
              ) : null}
            </>
          )
        }
      />

      {/* 4-Card KPI Summary Row with Colored Top Accents & Mini Visuals */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Attendance Overview */}
        <Link
          href={isParent ? "/parent/attendance" : "/student/timetable"}
          className="group flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-[#E5E7EB] border-t-[3px] border-t-[#1d9f6f] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-14px_rgba(10,51,35,0.22)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[0.82rem] font-semibold text-[#1f2c25]">
              <CalendarCheck className="size-4 flex-none text-[#1d9f6f]" aria-hidden="true" />
              <span className="truncate">Attendance Overview</span>
            </span>
            <span
              className={cn(
                "flex-none rounded-full px-2 py-0.5 text-[0.64rem] font-bold whitespace-nowrap",
                attPct === null
                  ? "bg-[#f1f3f2] text-[#66706a]"
                  : attPct >= 85
                    ? "bg-[#e3f4ec] text-[#177a52]"
                    : "bg-[#fef3dc] text-[#9b660b]",
              )}
            >
              {attPct === null ? "Pending" : attPct >= 85 ? "On track" : "Watch"}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <p className="text-[1.75rem] leading-none font-bold tracking-tight text-[#142019] tabular-nums">
              {attPct === null ? "—" : `${attPct}%`}
            </p>
            <AttendanceGauge pct={attPct} />
          </div>
          <div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eaeeeb]">
              <div
                className="h-full rounded-full bg-[#1ba673] transition-all"
                style={{ width: `${attPct ?? 0}%` }}
              />
            </div>
            <p className="mt-2.5 text-[0.72rem] text-[#66706a]">
              {att.data
                ? `${att.data.presentDays} Present • ${att.data.absentDays} Absent • ${att.data.lateDays} Late`
                : "Loading attendance"}
            </p>
          </div>
        </Link>

        {/* Homework & Tasks */}
        <Link
          href={isParent ? "/parent/homework" : "/student/homework"}
          className="group flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-[#E5E7EB] border-t-[3px] border-t-[#e5a230] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-14px_rgba(10,51,35,0.22)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[0.82rem] font-semibold text-[#1f2c25]">
              <Pencil className="size-4 flex-none text-[#e5a230]" aria-hidden="true" />
              <span className="truncate">Homework & Tasks</span>
            </span>
            <span
              className={cn(
                "flex-none rounded-full px-2 py-0.5 text-[0.64rem] font-bold whitespace-nowrap",
                hwPending > 0
                  ? "bg-[#fef3dc] text-[#9b660b]"
                  : "bg-[#e3f4ec] text-[#177a52]",
              )}
            >
              {hwPending > 0 ? `${hwPending} Pending` : "All done"}
            </span>
          </div>
          <div>
            <p className="text-[1.7rem] leading-tight font-bold tracking-tight text-[#142019] tabular-nums">
              {hw.data ? `${hwPending} Pending` : "—"}
            </p>
            <p className="mt-0.5 text-[0.75rem] text-[#66706a]">
              {hw.data ? `${hwTotal} assigned tasks` : "Loading homework"}
            </p>
          </div>
          <p className="truncate border-t border-[#E5E7EB] pt-2.5 text-[0.72rem] text-[#55615a]">
            {nextHw
              ? `${nextHw.subject}: ${nextHw.title} · due ${fmtDate(nextHw.due)}`
              : "No pending homework due"}
          </p>
        </Link>

        {/* Fee Balance */}
        <Link
          href={isParent ? "/parent/fees" : "/student/timetable"}
          className={cn(
            "group flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-[#E5E7EB] border-t-[3px] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-14px_rgba(10,51,35,0.22)] sm:p-5",
            isParent && bal > 0 ? "border-t-[#df5e56]" : "border-t-[#1d9f6f]",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[0.82rem] font-semibold text-[#1f2c25]">
              <IndianRupee
                className={cn(
                  "size-4 flex-none",
                  isParent && bal > 0 ? "text-[#df5e56]" : "text-[#1d9f6f]",
                )}
                aria-hidden="true"
              />
              <span className="truncate">{isParent ? "Fee Balance" : "Class & Section"}</span>
            </span>
            <span
              className={cn(
                "flex-none rounded-full px-2 py-0.5 text-[0.64rem] font-bold whitespace-nowrap",
                isParent && bal > 0
                  ? "bg-[#fde8e6] text-[#a93226]"
                  : "bg-[#e3f4ec] text-[#177a52]",
              )}
            >
              {isParent ? (bal > 0 ? "Overdue" : "Paid") : "Active"}
            </span>
          </div>
          <div>
            <p className="text-[1.7rem] leading-tight font-bold tracking-tight text-[#142019] tabular-nums">
              {isParent ? rupees(bal) : `Class ${a.child.classSection}`}
            </p>
            <p className="mt-0.5 text-[0.75rem] text-[#66706a]">
              {isParent
                ? bal > 0
                  ? "Due to the school"
                  : "No pending balance"
                : a.child.name}
            </p>
          </div>
          <p className="truncate border-t border-[#E5E7EB] pt-2.5 text-[0.72rem] text-[#55615a]">
            {isParent
              ? bal > 0
                ? "Pay via UPI / Bank → quick action"
                : "View full fee ledger →"
              : "View today’s class schedule →"}
          </p>
        </Link>

        {/* Latest Results */}
        <Link
          href={isParent ? "/parent/results" : "/student/results"}
          className="group flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-[#E5E7EB] border-t-[3px] border-t-[#7c6dd8] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-14px_rgba(10,51,35,0.22)] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 text-[0.82rem] font-semibold text-[#1f2c25]">
              <BarChart3 className="size-4 flex-none text-[#7c6dd8]" aria-hidden="true" />
              <span className="truncate">Latest Results</span>
            </span>
            <span
              className={cn(
                "flex-none rounded-full px-2 py-0.5 text-[0.64rem] font-bold whitespace-nowrap",
                avgPct === null
                  ? "bg-[#f1f3f2] text-[#66706a]"
                  : "bg-[#ebe8fc] text-[#4c3aa6]",
              )}
            >
              {avgPct === null ? "Pending" : avgPct >= 75 ? "Strong" : "Active"}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[1.75rem] leading-none font-bold tracking-tight text-[#142019] tabular-nums">
                {avgPct === null ? "—" : `${avgPct}%`}
              </p>
              <p className="mt-1.5 text-[0.72rem] text-[#66706a]">
                {avgPct === null
                  ? "Results awaiting publish"
                  : avgPct >= 75
                    ? "Steady progress"
                    : "Keep improving"}
              </p>
            </div>
            <ResultsSparkline values={resPcts} />
          </div>
          <p className="truncate border-t border-[#E5E7EB] pt-2.5 text-[0.72rem] text-[#55615a]">
            {res.data && res.data.length
              ? `Best: ${bestPct}% • ${res.data.length} graded ${res.data.length === 1 ? "subject" : "subjects"}`
              : "No marks published yet"}
          </p>
        </Link>
      </div>

      {/* Bottom 2-Column Main Grid */}
      <div className="grid items-start gap-5 lg:grid-cols-[1.08fr_1fr]">
        {/* Daily Briefing Timeline */}
        <section className={cn(PARENT_CARD, "flex flex-col p-0 overflow-hidden")}>
          <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-3">
            <h2 className="text-[1rem] font-bold text-[#142019]">
              {childFirst}’s Daily Briefing{" "}
              <span className="font-normal text-[#66706a]">• Live Updates</span>
            </h2>
          </div>

          {visibleBriefItems.length === 0 ? (
            <div className="px-5 py-6">
              <EmptyState title="No updates today" hint="New notices and tasks will show here." />
            </div>
          ) : (
            <ul className="relative px-5 pb-2">
              {visibleBriefItems.length > 1 ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-6 bottom-6 left-[37px] w-px bg-[#E5E7EB]"
                />
              ) : null}
              {visibleBriefItems.map((i) => {
                const m = BRIEF_META[i.kind];
                const I = m.Icon;
                const ctaHref = isParent ? m.href : m.href.replace("/parent/", "/student/");
                return (
                  <li
                    key={i.id}
                    className="relative flex flex-wrap items-center gap-3 py-3 sm:flex-nowrap"
                  >
                    <span
                      className={cn(
                        "relative z-10 grid size-9 flex-none place-items-center rounded-xl border",
                        m.dot,
                      )}
                    >
                      <I className="size-4" aria-hidden="true" />
                    </span>
                    <span
                      className={cn(
                        "hidden flex-none rounded-md px-2 py-0.5 text-[0.68rem] font-bold sm:inline-flex",
                        m.pill,
                      )}
                    >
                      {m.label}
                    </span>
                    <span className="min-w-0 flex-1 text-[0.84rem] leading-snug font-medium text-[#1b241f]">
                      {i.text}
                    </span>
                    {linkOn(ctaHref, off) ? (
                      <Link
                        href={ctaHref}
                        className="inline-flex h-7 flex-none items-center rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[0.72rem] font-semibold text-[#1b241f] transition-colors hover:border-[#0F6A4A] hover:bg-[#0F6A4A] hover:text-white"
                      >
                        {m.cta}
                      </Link>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-[#E5E7EB] px-5 py-3 text-center">
            <Link
              href={isParent ? "/parent/notices" : "/student/timetable"}
              className="inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-[#1b241f] transition-colors hover:text-[#0F6A4A]"
            >
              {isParent ? "View all notices" : "Open full timetable"}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Quick Access Modules • 2x3 Pastel Grid */}
        <section className={PARENT_CARD}>
          <h2 className="mb-4 text-[1rem] font-bold text-[#142019]">
            Quick Access Modules{" "}
            <span className="font-normal text-[#66706a]">
              • {isParent ? "Parent Shortcuts" : "Student Shortcuts"}
            </span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {shortcuts.map(({ href, label, hint, Icon, bg, iconBg }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-12px_rgba(10,51,35,0.22)]",
                  bg,
                )}
              >
                <span
                  className={cn(
                    "grid size-10 flex-none place-items-center rounded-xl shadow-xs",
                    iconBg,
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.84rem] font-bold text-[#142019]">
                    {label}
                  </span>
                  <span className="block truncate text-[0.7rem] text-[#5c6861]">{hint}</span>
                </span>
                <ArrowRight
                  className="size-3.5 flex-none text-[#7b8680] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0A3323]"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function FamilyAttendance() {
  const s = useServices();
  return (
    <ChildPage title="Attendance" description="Days present, absent and late for">
      {(id) => <AttendanceBody id={id} s={s} />}
    </ChildPage>
  );
}
function AttendanceBody({ id, s }: { id: string; s: ReturnType<typeof useServices> }) {
  const d = useAsync(() => s.family.attendance(id), [s, id]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  const total = d.data.presentDays + d.data.absentDays + d.data.lateDays;
  const pct = total ? Math.round((d.data.presentDays / total) * 100) : null;
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ParentKpiCard
          icon={CalendarCheck}
          iconTone="bg-[#e3f4ec] text-[#177a52]"
          label="Present"
          badge="Active"
          badgeTone="bg-[#e3f4ec] text-[#177a52]"
          value={String(d.data.presentDays)}
          hint={total ? `of ${total} school days` : "No days recorded"}
        />
        <ParentKpiCard
          icon={Bell}
          iconTone="bg-[#fde8e6] text-[#a93226]"
          label="Absent"
          badge={d.data.absentDays > 0 ? "Review" : "All clear"}
          badgeTone={
            d.data.absentDays > 0
              ? "bg-[#fde8e6] text-[#a93226]"
              : "bg-[#e3f4ec] text-[#177a52]"
          }
          value={String(d.data.absentDays)}
          hint="Days missed"
        />
        <ParentKpiCard
          icon={Clock}
          iconTone="bg-[#fef3dc] text-[#9b660b]"
          label="Late"
          badge={d.data.lateDays > 0 ? "Pending" : "On time"}
          badgeTone={
            d.data.lateDays > 0
              ? "bg-[#fef3dc] text-[#9b660b]"
              : "bg-[#e3f4ec] text-[#177a52]"
          }
          value={String(d.data.lateDays)}
          hint="Late arrivals"
        />
        <ParentKpiCard
          icon={BarChart3}
          iconTone="bg-[#ebe8fc] text-[#4c3aa6]"
          label="Attendance"
          badge={pct === null ? "Pending" : pct >= 85 ? "On track" : "Low"}
          badgeTone={
            pct === null
              ? "bg-[#f1f3f2] text-[#66706a]"
              : pct >= 85
                ? "bg-[#e3f4ec] text-[#177a52]"
                : "bg-[#fef3dc] text-[#9b660b]"
          }
          value={pct !== null ? `${pct}%` : "Not marked yet"}
          hint="Overall percentage"
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.4fr]">
        <section className={PARENT_CARD}>
          <h2 className="mb-1 text-[1rem] font-bold text-[#142019]">Summary breakdown</h2>
          <p className="mb-4 text-xs text-[#66706a]">Distribution of marked school days</p>
          <ParentSplitBar
            rows={[
              ["Present", d.data.presentDays, "bg-[#22a06b]"],
              ["Late", d.data.lateDays, "bg-[#f2a93b]"],
              ["Absent", d.data.absentDays, "bg-[#e05248]"],
            ]}
          />
        </section>

        <section className={cn(PARENT_CARD, "overflow-hidden p-0")}>
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-4">
            <div>
              <h2 className="text-[1rem] font-bold text-[#142019]">Recent days</h2>
              <p className="text-xs text-[#66706a]">Latest marked attendance entries</p>
            </div>
            <span className="rounded-full bg-[#F6F7F4] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#55615a]">
              {d.data.recent.length} days
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F6F7F4] text-[0.7rem] font-bold tracking-[0.06em] text-[#5c6861] uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    Date
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {d.data.recent.map((r) => (
                  <tr key={r.date} className="transition-colors hover:bg-[#fafbfa]">
                    <td className="px-5 py-3 font-medium text-[#142019]">{fmtDate(r.date)}</td>
                    <td className="px-5 py-3 text-right">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export function FamilyHomework() {
  const s = useServices();
  return (
    <ChildPage title="Homework" description="What is due for">
      {(id) => <HomeworkBody id={id} s={s} />}
    </ChildPage>
  );
}
function HomeworkBody({ id, s }: { id: string; s: ReturnType<typeof useServices> }) {
  const d = useAsync(() => s.family.homework(id), [s, id]);
  const [filter, setFilter] = useState<"all" | "pending" | "submitted" | "checked">("all");
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  if (d.data.length === 0) {
    return (
      <div className={PARENT_CARD}>
        <EmptyState title="No homework right now" />
      </div>
    );
  }
  const counts = {
    all: d.data.length,
    pending: d.data.filter((h) => h.status === "pending").length,
    submitted: d.data.filter((h) => h.status === "submitted").length,
    checked: d.data.filter((h) => h.status !== "pending" && h.status !== "submitted").length,
  };
  const visible = d.data.filter((h) =>
    filter === "all"
      ? true
      : filter === "checked"
        ? h.status !== "pending" && h.status !== "submitted"
        : h.status === filter,
  );
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-[0_2px_10px_-8px_rgba(10,51,35,0.12)]">
        {(
          [
            ["all", "All"],
            ["pending", "Pending"],
            ["submitted", "Submitted"],
            ["checked", "Approved"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
              filter === k
                ? "bg-[#0F6A4A] text-white"
                : "text-[#4a554f] hover:bg-[#F6F7F4] hover:text-[#142019]",
            )}
          >
            {label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[0.65rem] tabular-nums",
                filter === k ? "bg-white/20 text-white" : "bg-[#eaeeeb] text-[#4a554f]",
              )}
            >
              {counts[k]}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className={PARENT_CARD}>
          <EmptyState title="No homework in this view" />
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((h) => (
            <li key={h.id}>
              <div className={cn(PARENT_CARD, "flex h-full items-start justify-between gap-3 p-4")}>
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-10 flex-none place-items-center rounded-xl bg-[#fef3dc] text-[#9b660b]">
                    <Pencil className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#142019]">{h.title}</p>
                    <p className="mt-0.5 text-xs text-[#66706a]">
                      {h.subject} · due {fmtDate(h.due)}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  status={
                    h.status === "pending"
                      ? "pending"
                      : h.status === "submitted"
                        ? "submitted"
                        : "approved"
                  }
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FamilyResults() {
  const s = useServices();
  return (
    <ChildPage title="Results" description="Marks for">
      {(id) => <ResultsBody id={id} s={s} />}
    </ChildPage>
  );
}
function ResultsBody({ id, s }: { id: string; s: ReturnType<typeof useServices> }) {
  const d = useAsync(() => s.family.results(id), [s, id]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  const pcts = d.data.map((r) => (r.max ? Math.round((r.marks / r.max) * 100) : 0));
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : 0;
  const best = pcts.length ? Math.max(...pcts) : 0;
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <ParentKpiCard
          icon={BarChart3}
          iconTone="bg-[#e3f4ec] text-[#177a52]"
          label="Average Score"
          badge={avg >= 75 ? "Strong" : "Active"}
          badgeTone="bg-[#e3f4ec] text-[#177a52]"
          value={`${avg}%`}
          hint="Across graded assessments"
        />
        <ParentKpiCard
          icon={Award}
          iconTone="bg-[#fef3dc] text-[#9b660b]"
          label="Highest Score"
          badge="Top"
          badgeTone="bg-[#fef3dc] text-[#9b660b]"
          value={`${best}%`}
          hint="Best subject performance"
        />
        <ParentKpiCard
          icon={FileText}
          iconTone="bg-[#ebe8fc] text-[#4c3aa6]"
          label="Subjects Graded"
          badge="Published"
          badgeTone="bg-[#e3f4ec] text-[#177a52]"
          value={String(d.data.length)}
          hint="Assessments on record"
        />
      </div>

      <section className={cn(PARENT_CARD, "overflow-hidden p-0")}>
        <div className="border-b border-[#E5E7EB] px-5 py-4">
          <h2 className="text-[1rem] font-bold text-[#142019]">Subject marks</h2>
          <p className="text-xs text-[#66706a]">Detailed breakdown by assessment</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F6F7F4] text-[0.7rem] font-bold tracking-[0.06em] text-[#5c6861] uppercase">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Subject
                </th>
                <th scope="col" className="px-5 py-3">
                  Assessment
                </th>
                <th scope="col" className="min-w-44 px-5 py-3">
                  Score
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Marks
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Grade
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {d.data.map((r) => {
                const pct = r.max ? Math.round((r.marks / r.max) * 100) : 0;
                return (
                  <tr
                    key={`${r.subject}-${r.assessment}`}
                    className="transition-colors hover:bg-[#fafbfa]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#142019]">{r.subject}</td>
                    <td className="px-5 py-3.5 text-[#5c6861]">{r.assessment}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="block h-2 flex-1 overflow-hidden rounded-full bg-[#eaeeeb]">
                          <span
                            className={cn(
                              "block h-full rounded-full",
                              pct >= 75
                                ? "bg-[#0F6A4A]"
                                : pct >= 50
                                  ? "bg-[#e0a526]"
                                  : "bg-[#d9534f]",
                            )}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </span>
                        <span className="w-9 text-right text-xs font-semibold text-[#4a554f] tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold whitespace-nowrap text-[#142019] tabular-nums">
                      {r.marks}/{r.max}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex rounded-full bg-[#e3f4ec] px-2.5 py-0.5 text-xs font-bold text-[#177a52]">
                        {r.grade}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <DevNote>
        Report cards are published by the school through the backend. PDF report cards are not
        generated in this build.
      </DevNote>
    </div>
  );
}

export function FamilyFees() {
  const s = useServices();
  const role = useSession().user?.role;
  return (
    <ChildPage title="Fees" description="Fee ledger for">
      {(id) => (
        <>
          {role === "parent" && env.dataSource === "api" ? <FamilyBillCard /> : null}
          <FeesBody id={id} s={s} />
        </>
      )}
    </ChildPage>
  );
}
function FeesBody({ id, s }: { id: string; s: ReturnType<typeof useServices> }) {
  const d = useAsync(() => s.family.ledger(id), [s, id]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  const bal = d.data.at(-1)?.balance ?? 0;
  const charged = d.data.reduce((sum, r) => sum + r.debit, 0);
  const paid = d.data.reduce((sum, r) => sum + r.credit, 0);
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <ParentKpiCard
          icon={Coins}
          iconTone={bal > 0 ? "bg-[#fde8e6] text-[#a93226]" : "bg-[#e3f4ec] text-[#177a52]"}
          label="Balance due"
          badge={bal > 0 ? "Overdue" : "Paid"}
          badgeTone={bal > 0 ? "bg-[#fde8e6] text-[#a93226]" : "bg-[#e3f4ec] text-[#177a52]"}
          value={rupees(bal)}
          hint={
            bal > 0
              ? "Pay the school directly using the details below."
              : "All fees are settled"
          }
        />
        <ParentKpiCard
          icon={FileText}
          iconTone="bg-[#fef3dc] text-[#9b660b]"
          label="Total charged"
          badge="Ledger"
          badgeTone="bg-[#f1f3f2] text-[#66706a]"
          value={rupees(charged)}
          hint={`${d.data.filter((r) => r.debit > 0).length} fee invoices`}
        />
        <ParentKpiCard
          icon={IndianRupee}
          iconTone="bg-[#e3f4ec] text-[#177a52]"
          label="Total paid"
          badge="Confirmed"
          badgeTone="bg-[#e3f4ec] text-[#177a52]"
          value={rupees(paid)}
          hint={`${d.data.filter((r) => r.credit > 0).length} payments recorded`}
        />
      </div>

      {env.dataSource === "api" ? (
        <div className={cn("grid items-start gap-5", bal > 0 ? "lg:grid-cols-2" : "max-w-xl")}>
          {bal > 0 ? <PayCard amountRupees={bal} note="School fees" /> : null}
          <ProofUpload studentId={id} due={bal} />
        </div>
      ) : null}

      <ParentLedgerTable rows={d.data} />
    </div>
  );
}

export function FamilyTimetable() {
  const s = useServices();
  return (
    <ChildPage title="Timetable" description="Today’s periods for">
      {(id) => <TimetableBody id={id} s={s} />}
    </ChildPage>
  );
}
function TimetableBody({ id, s }: { id: string; s: ReturnType<typeof useServices> }) {
  const d = useAsync(() => s.family.timetable(id), [s, id]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  return <DayTable rows={d.data} />;
}

export function FamilyExams() {
  const s = useServices();
  return (
    <ChildPage title="Exams" description="Upcoming exams for">
      {(id) => <ExamsBody id={id} s={s} />}
    </ChildPage>
  );
}
function ExamsBody({ id, s }: { id: string; s: ReturnType<typeof useServices> }) {
  const d = useAsync(() => s.family.exams(id), [s, id]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  if (d.data.length === 0) {
    return (
      <div className={PARENT_CARD}>
        <EmptyState title="No upcoming exams" />
      </div>
    );
  }
  return (
    <section className={cn(PARENT_CARD, "overflow-hidden p-0")}>
      <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-4">
        <div>
          <h2 className="text-[1rem] font-bold text-[#142019]">Exam schedule</h2>
          <p className="text-xs text-[#66706a]">{d.data.length} upcoming exams</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F6F7F4] text-[0.7rem] font-bold tracking-[0.06em] text-[#5c6861] uppercase">
            <tr>
              <th scope="col" className="px-5 py-3">
                Subject
              </th>
              <th scope="col" className="px-5 py-3">
                Type
              </th>
              <th scope="col" className="px-5 py-3">
                Room
              </th>
              <th scope="col" className="px-5 py-3 text-right">
                Date
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {d.data.map((e) => (
              <tr key={e.id} className="transition-colors hover:bg-[#fafbfa]">
                <td className="px-5 py-3.5 font-semibold text-[#142019]">{e.subject}</td>
                <td className="px-5 py-3.5 text-[#5c6861]">{e.kind}</td>
                <td className="px-5 py-3.5 text-[#5c6861]">{e.room}</td>
                <td className="px-5 py-3.5 text-right font-semibold whitespace-nowrap text-[#0A3323]">
                  {fmtDate(e.date)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ParentPtm() {
  const s = useServices();
  const { toast } = useToast();
  const slots = useAsync(() => s.family.ptmSlots(), [s]);
  const [busy, setBusy] = useState<string | null>(null);
  const book = async (id: string) => {
    setBusy(id);
    try {
      const r = await s.family.bookPtm(id);
      toast({ title: "Slot booked", description: r.message });
      slots.reload();
    } catch (e) {
      toast({
        title: "Couldn’t book the slot",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="grid gap-5">
      <ParentSectionHeader
        title="Meet a teacher"
        description="Ask the principal or a teacher for a meeting, or choose a free slot."
      />
      {env.dataSource === "api" ? <ParentMeetingRequests /> : null}
      {slots.error ? (
        <ErrorState message={slots.error.message} onRetry={slots.reload} />
      ) : !slots.data ? (
        <LoadingBlock />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {slots.data.map((x) => (
            <li key={x.id}>
              <div
                className={cn(
                  PARENT_CARD,
                  "flex h-full flex-wrap items-center justify-between gap-3 p-4",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    name={x.teacher}
                    className="size-10 bg-[#e6ebe8] font-bold text-[#0A3323]"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#142019]">{x.teacher}</p>
                    <p className="text-xs text-[#66706a]">
                      {fmtDate(x.date)} · {x.time}
                    </p>
                  </div>
                </div>
                {x.booked ? (
                  <StatusBadge status="confirmed" />
                ) : (
                  <button
                    type="button"
                    className={PARENT_OUTLINE_BTN}
                    disabled={busy === x.id}
                    onClick={() => book(x.id)}
                  >
                    {busy === x.id ? "Booking…" : "Book this slot"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <DevNote>Booking is kept in the development mock. The teacher is not told.</DevNote>
    </div>
  );
}

/** The real backend issues bonafide, character and transfer certificates only. */
const CERTS: CertificateType[] =
  env.dataSource === "api"
    ? ["Bonafide", "Character", "Transfer"]
    : ["Bonafide", "Character", "Study", "Transfer"];
const reqSchema = z.object({
  type: z.enum(["Bonafide", "Character", "Study", "Transfer"]),
  purpose: z.string().trim().min(3, "Say what the certificate is for."),
});
type ReqForm = z.infer<typeof reqSchema>;

export function ParentCertificates() {
  const s = useServices();
  return (
    <ChildPage title="Certificates" description="Request a certificate for">
      {(id) => <CertBody id={id} s={s} />}
    </ChildPage>
  );
}
function CertBody({ id, s }: { id: string; s: ReturnType<typeof useServices> }) {
  const { toast } = useToast();
  const list = useAsync(() => s.family.certificateRequests(id), [s, id]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReqForm>({
    resolver: zodResolver(reqSchema),
    defaultValues: { type: "Bonafide", purpose: "" },
  });
  const onSubmit = async (v: ReqForm) => {
    try {
      const r = await s.family.requestCertificate(id, v.type, v.purpose);
      toast({ title: "Request recorded", description: r.message });
      reset();
      list.reload();
    } catch (e) {
      toast({
        title: "Couldn’t send the request",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    }
  };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className={PARENT_CARD}>
        <div className="mb-4">
          <h2 className="text-[1rem] font-bold text-[#142019]">Request a certificate</h2>
          <p className="text-xs text-[#66706a]">
            Choose the certificate type and tell the school office what it is for.
          </p>
        </div>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="grid content-start gap-4">
          <Field id="pc-type" label="Which certificate?">
            {(a) => (
              <Select {...a} {...register("type")} className="border-[#E5E7EB] bg-[#F6F7F4]/50">
                {CERTS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field id="pc-purpose" label="What is it for?" required error={errors.purpose?.message}>
            {(a) => (
              <Input
                {...a}
                {...register("purpose")}
                className="border-[#E5E7EB] bg-[#F6F7F4]/50"
              />
            )}
          </Field>
          <div className="pt-1">
            <button type="submit" disabled={isSubmitting} className={PARENT_PRIMARY_BTN}>
              Send request
            </button>
          </div>
          <DevNote>
            Requests go to the development mock only. The school does not receive them. Fees,
            approval and delivery are handled by the backend.
          </DevNote>
        </form>
      </section>

      <section className={PARENT_CARD}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[1rem] font-bold text-[#142019]">Your requests</h2>
            <p className="text-xs text-[#66706a]">Track approval status here</p>
          </div>
          {list.data ? (
            <span className="rounded-full bg-[#F6F7F4] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#55615a]">
              {list.data.length}
            </span>
          ) : null}
        </div>
        {!list.data ? (
          <LoadingBlock rows={2} />
        ) : list.data.length === 0 ? (
          <EmptyState
            title="No requests yet"
            hint="Requests you send show here with their status."
          />
        ) : (
          <ul className="divide-y divide-[#E5E7EB]">
            {list.data.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 flex-none place-items-center rounded-xl bg-[#e3f4ec] text-[#177a52]">
                    <Award className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#142019]">
                      {r.type} certificate
                    </span>
                    <span className="text-xs text-[#66706a]">
                      Requested {fmtDate(r.requestedOn)}
                    </span>
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
