"use client";

import {
  ArrowRight,
  Bell,
  CalendarCheck,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Pencil,
  Plane,
} from "@/components/ui/icons";
import Link from "next/link";
import { WelcomeBanner, greeting } from "@/components/shared/welcome-banner";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { env, todayIso } from "@/config/env";
import { linkOn } from "@/config/features";
import { useAsync } from "@/hooks/use-async";
import { useServices } from "@/hooks/use-services";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import { todayLabel } from "../shared/format";

const CARD =
  "rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)]";

export function TeacherHome() {
  const off = useSession().user?.disabledFeatures;
  const s = useServices();
  const home = useAsync(() => s.teacher.home(), [s]);
  const classes = useAsync(() => s.teacher.classes(), [s]);

  if (home.error) return <ErrorState message={home.error.message} onRetry={home.reload} />;
  if (!home.data || !classes.data) return <LoadingBlock label="Loading your day" />;
  const h = home.data;
  const next = classes.data.find((c) => c.id === h.nextAttendanceClassId);

  const shortcuts = [
    {
      href: "/teacher/homework/new",
      icon: Pencil,
      title: "Add Homework",
      hint: "Set work for a class",
      bg: "bg-[#fffaf0] border-[#f6e3ba] hover:border-[#e6a026]/50",
      iconBg: "bg-[#e6a026] text-white",
    },
    {
      href: "/teacher/marks",
      icon: ClipboardList,
      title: "Enter Marks",
      hint: "Record scores for your classes",
      bg: "bg-[#f6f4fe] border-[#ddd7f7] hover:border-[#6f5ed3]/50",
      iconBg: "bg-[#6f5ed3] text-white",
    },
    ...(env.dataSource === "api"
      ? [
          {
            href: "/teacher/today",
            icon: Clock,
            title: "Today’s Timetable",
            hint: "Periods, rooms & schedule",
            bg: "bg-[#f2fbf7] border-[#d3ede1] hover:border-[#1ba673]/50",
            iconBg: "bg-[#1ba673] text-white",
          },
        ]
      : [
          {
            href: "/teacher/leave",
            icon: Plane,
            title: "Request Leave",
            hint: "Ask for time off",
            bg: "bg-[#f2f7fe] border-[#cfe0fa] hover:border-[#2e7ee6]/50",
            iconBg: "bg-[#2e7ee6] text-white",
          },
        ]),
  ].filter((t) => linkOn(t.href, off));

  return (
    <div className="grid gap-5">
      <WelcomeBanner
        eyebrow={`${todayLabel(todayIso())} • Teacher Workspace`}
        title={`${greeting()}, ${h.greetingName}!`}
        subtitle={`You have ${h.classesToday} ${h.classesToday === 1 ? "class" : "classes"} today and ${h.pending.length} pending ${h.pending.length === 1 ? "task" : "tasks"}.`}
        badge="Teacher Workspace"
        actions={
          <>
            {next ? (
              <Link
                href={`/teacher/attendance/${next.id}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-[#f7d87c] to-[#e7bd4f] px-4 text-[0.82rem] font-bold text-[#0A3323] shadow-[0_8px_20px_-8px_rgba(247,216,124,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#fae193] hover:to-[#ecc65e]"
              >
                <CalendarCheck className="size-4 flex-none" aria-hidden="true" />
                Mark Attendance — {next.label}
              </Link>
            ) : null}
            {linkOn("/teacher/homework/new", off) ? (
              <Link
                href="/teacher/homework/new"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-black/25 px-4 text-[0.82rem] font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-black/35"
              >
                <Pencil className="size-4 flex-none" aria-hidden="true" />
                Add Homework
              </Link>
            ) : null}
            {linkOn("/teacher/marks", off) ? (
              <Link
                href="/teacher/marks"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-black/25 px-4 text-[0.82rem] font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-black/35"
              >
                <ClipboardList className="size-4 flex-none" aria-hidden="true" />
                Enter Marks
              </Link>
            ) : null}
          </>
        }
      />

      {/* 4-Card KPI Summary Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-[#E5E7EB] border-t-[3px] border-t-[#1d9f6f] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[0.8rem] font-semibold text-[#3f4a43]">
              <span className="grid size-8 place-items-center rounded-lg bg-[#e3f4ec] text-[#177a52]">
                <Clock className="size-4" aria-hidden="true" />
              </span>
              Classes Today
            </span>
            <span className="rounded-full bg-[#e3f4ec] px-2 py-0.5 text-[0.64rem] font-bold text-[#177a52]">
              Active
            </span>
          </div>
          <p className="text-[1.7rem] leading-tight font-bold text-[#142019] tabular-nums">
            {h.classesToday}
          </p>
          <p className="border-t border-[#E5E7EB] pt-2 text-xs text-[#66706a]">
            Scheduled lessons today
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-[#E5E7EB] border-t-[3px] border-t-[#e5a230] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[0.8rem] font-semibold text-[#3f4a43]">
              <span className="grid size-8 place-items-center rounded-lg bg-[#fef3dc] text-[#9b660b]">
                <ClipboardCheck className="size-4" aria-hidden="true" />
              </span>
              Pending Tasks
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[0.64rem] font-bold",
                h.pending.length > 0
                  ? "bg-[#fef3dc] text-[#9b660b]"
                  : "bg-[#e3f4ec] text-[#177a52]",
              )}
            >
              {h.pending.length > 0 ? "Action needed" : "All done"}
            </span>
          </div>
          <p className="text-[1.7rem] leading-tight font-bold text-[#142019] tabular-nums">
            {h.pending.length}
          </p>
          <p className="border-t border-[#E5E7EB] pt-2 text-xs text-[#66706a]">
            Waiting for your update
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-[#E5E7EB] border-t-[3px] border-t-[#df5e56] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[0.8rem] font-semibold text-[#3f4a43]">
              <span className="grid size-8 place-items-center rounded-lg bg-[#fde8e6] text-[#a93226]">
                <CalendarCheck className="size-4" aria-hidden="true" />
              </span>
              Attendance Next
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[0.64rem] font-bold",
                next ? "bg-[#fde8e6] text-[#a93226]" : "bg-[#e3f4ec] text-[#177a52]",
              )}
            >
              {next ? "Pending" : "Done"}
            </span>
          </div>
          <p className="truncate text-[1.45rem] leading-tight font-bold text-[#142019]">
            {next ? next.label : "All marked"}
          </p>
          <p className="truncate border-t border-[#E5E7EB] pt-2 text-xs text-[#66706a]">
            {next ? `${next.period} · ${next.time}` : "Today’s attendance complete"}
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-[#E5E7EB] border-t-[3px] border-t-[#7c6dd8] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-[0.8rem] font-semibold text-[#3f4a43]">
              <span className="grid size-8 place-items-center rounded-lg bg-[#ebe8fc] text-[#4c3aa6]">
                <Bell className="size-4" aria-hidden="true" />
              </span>
              School Notices
            </span>
            <span className="rounded-full bg-[#ebe8fc] px-2 py-0.5 text-[0.64rem] font-bold text-[#4c3aa6]">
              Updates
            </span>
          </div>
          <p className="text-[1.7rem] leading-tight font-bold text-[#142019] tabular-nums">
            {h.notices.length}
          </p>
          <p className="border-t border-[#E5E7EB] pt-2 text-xs text-[#66706a]">
            Recent school announcements
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <section className={CARD}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[1rem] font-bold text-[#142019]">Today’s classes</h2>
              <p className="text-xs text-[#66706a]">{classes.data.length} scheduled periods</p>
            </div>
            <Link
              href="/teacher/today"
              className="inline-flex h-8 items-center rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-colors hover:border-[#0F6A4A] hover:bg-[#0F6A4A] hover:text-white"
            >
              Full timetable
            </Link>
          </div>
          <ul className="divide-y divide-[#E5E7EB]">
            {classes.data.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 flex-none place-items-center rounded-xl bg-[#e3f4ec] text-xs font-bold text-[#0A3323]">
                    {c.period.replace(/\D/g, "") || "P"}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#142019]">
                      {c.label} · {c.subject}
                    </span>
                    <span className="block truncate text-xs text-[#66706a]">
                      {c.period} · {c.time} · {c.room}
                    </span>
                  </div>
                </div>
                <Link
                  href={`/teacher/attendance/${c.id}`}
                  className="inline-flex h-8 items-center rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-colors hover:border-[#0F6A4A] hover:bg-[#0F6A4A] hover:text-white"
                >
                  Attendance
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-5">
          <section className={CARD}>
            <h2 className="mb-3 text-[1rem] font-bold text-[#142019]">
              Quick Actions <span className="font-normal text-[#66706a]">• Teacher Shortcuts</span>
            </h2>
            <div className="grid gap-3">
              {shortcuts.map(({ href, icon: I, title, hint, bg, iconBg }) => (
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
                    <I className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.86rem] font-bold text-[#142019]">{title}</span>
                    <span className="block text-xs text-[#5c6861]">{hint}</span>
                  </span>
                  <ArrowRight
                    className="size-4 flex-none text-[#7b8680] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0A3323]"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>

          <section className={CARD}>
            <div className="mb-3">
              <h2 className="text-[1rem] font-bold text-[#142019]">Still to do</h2>
              <p className="text-xs text-[#66706a]">Small tasks waiting for you</p>
            </div>
            {h.pending.length === 0 ? (
              <EmptyState title="Nothing waiting" hint="You’re all caught up." />
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {h.pending.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={p.href}
                      className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm font-medium text-[#1b241f] transition-colors hover:text-[#0F6A4A]"
                    >
                      <span>{p.label}</span>
                      <ArrowRight className="size-4 flex-none text-[#7b8680]" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* School Notices */}
      <section className={CARD}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[1rem] font-bold text-[#142019]">School notices</h2>
            <p className="text-xs text-[#66706a]">Latest updates for staff</p>
          </div>
          <Link
            href="/teacher/notices"
            className="inline-flex h-8 items-center rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-colors hover:border-[#0F6A4A] hover:bg-[#0F6A4A] hover:text-white"
          >
            All notices
          </Link>
        </div>
        <ul className="divide-y divide-[#E5E7EB]">
          {h.notices.map((n) => (
            <li key={n.id} className="flex items-center gap-3 py-2.5 text-sm text-[#1b241f]">
              <span className="size-2 flex-none rounded-full bg-[#1ba673]" aria-hidden="true" />
              <span>{n.title}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
