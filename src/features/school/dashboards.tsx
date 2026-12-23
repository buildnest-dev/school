"use client";

import {
  ArrowRight,
  BookOpen,
  Bus,
  CalendarCheck,
  ChartColumn,
  ClipboardCheck,
  Coins,
  Library,
  Megaphone,
  RefreshCw,
  Route,
  BookText,
  Undo2,
  type LucideIcon,
} from "@/components/ui/icons";
import Link from "next/link";
import { BarList, PageHeader, StatGrid } from "@/components/shared/blocks";
import { WelcomeBanner, greeting } from "@/components/shared/welcome-banner";
import { SetupCard } from "./owner-dashboard";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { useServices } from "@/hooks/use-services";
import { useSession } from "@/hooks/use-session";
import { env, todayIso } from "@/config/env";
import { linkOn } from "@/config/features";
import { cn } from "@/lib/utils";
import { firstName, fmtDate, todayLabel } from "../shared/format";
import { OwnerDashboard } from "./owner-dashboard";

const SHORTCUT_THEMES = [
  { bg: "bg-[#f2fbf7] border-[#d3ede1] hover:border-[#1ba673]/50", iconBg: "bg-[#1ba673] text-white" },
  { bg: "bg-[#fffaf0] border-[#f6e3ba] hover:border-[#e6a026]/50", iconBg: "bg-[#e6a026] text-white" },
  { bg: "bg-[#f6f4fe] border-[#ddd7f7] hover:border-[#6f5ed3]/50", iconBg: "bg-[#6f5ed3] text-white" },
  { bg: "bg-[#fef4f3] border-[#f7d3d0] hover:border-[#df5750]/50", iconBg: "bg-[#df5750] text-white" },
  { bg: "bg-[#fdf3f8] border-[#f2d0e2] hover:border-[#d84d90]/50", iconBg: "bg-[#d84d90] text-white" },
  { bg: "bg-[#f2f7fe] border-[#cfe0fa] hover:border-[#2e7ee6]/50", iconBg: "bg-[#2e7ee6] text-white" },
];

const QUICK_ICON: Record<string, LucideIcon> = {
  "/school/approvals": ClipboardCheck,
  "/school/reports": ChartColumn,
  "/school/rollover": RefreshCw,
  "/school/notices/new": Megaphone,
  "/school/attendance": CalendarCheck,
  "/school/fees": Coins,
  "/school/fees/ledger": BookText,
  "/school/fees/refunds": Undo2,
  "/school/library": Library,
  "/school/library/loans": BookOpen,
  "/school/transport": Bus,
  "/school/transport/routes": Route,
};

const QUICK: Record<string, { href: string; label: string }[]> = {
  school_owner: [
    { href: "/school/approvals", label: "Approval inbox" },
    { href: "/school/reports", label: "Reports" },
    { href: "/school/rollover", label: "Year rollover" },
  ],
  principal: [
    { href: "/school/approvals", label: "Approval inbox" },
    { href: "/school/notices/new", label: "Compose notice" },
    { href: "/school/attendance", label: "Attendance" },
  ],
  vice_principal: [
    { href: "/school/attendance", label: "Attendance" },
    { href: "/school/timetable", label: "Timetable" },
    { href: "/school/students", label: "Students" },
  ],
  admission_officer: [
    { href: "/school/admissions/new", label: "New admission" },
    { href: "/school/admissions", label: "Admissions" },
    { href: "/school/new-admissions", label: "New admissions" },
    { href: "/school/students", label: "Students" },
  ],
  hr: [
    { href: "/school/staff", label: "Staff" },
    { href: "/school/leave", label: "Staff leave" },
    { href: "/school/calendar", label: "Calendar" },
  ],
  reception: [
    { href: "/school/admissions/new", label: "New admission" },
    { href: "/school/admissions", label: "Admissions" },
    { href: "/school/notices", label: "Notices" },
    { href: "/school/calendar", label: "Calendar" },
  ],
  accountant: [
    { href: "/school/fees", label: "Fee collection" },
    { href: "/school/fees/ledger", label: "Student ledger" },
    { href: "/school/fees/refunds", label: "Refunds" },
  ],
  librarian: [
    { href: "/school/library", label: "Catalogue" },
    { href: "/school/library/loans", label: "Issues & returns" },
  ],
  transport: [
    { href: "/school/transport/live", label: "Live buses" },
    { href: "/school/transport", label: "Vehicles" },
    { href: "/school/transport/routes", label: "Routes" },
  ],
  bus_helper: [{ href: "/school/bus", label: "Start a bus trip" }],
};

export function SchoolHome() {
  const { user } = useSession();
  // The owner has a whole-school home of their own (live system only).
  if (user?.role === "school_owner" && env.dataSource === "api") return <OwnerDashboard />;
  return <StaffHome />;
}

function StaffHome() {
  const s = useServices();
  const { user } = useSession();
  const role = user?.role ?? "principal";
  const d = useAsync(() => s.dashboards.school(role), [s, role]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock label="Loading the dashboard" />;
  const data = d.data;
  const off = user?.disabledFeatures;
  const quick = (QUICK[role] ?? []).filter((q) => linkOn(q.href, off));
  const showAttendance =
    (role === "school_owner" || role === "principal" || role === "vice_principal") &&
    linkOn("/school/attendance", off);
  return (
    <div className="grid gap-5">
      <WelcomeBanner
        eyebrow={todayLabel(todayIso())}
        title={`${greeting()}, ${firstName(user?.name ?? "")}!`}
        subtitle="Here is what needs your attention today."
        actions={quick.map((q, i) => {
          const Icon = QUICK_ICON[q.href] ?? ClipboardCheck;
          return (
            <Link
              key={q.href}
              href={q.href}
              className={
                i === 0
                  ? "inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-[#f7d87c] to-[#e7bd4f] px-4 text-[0.82rem] font-bold text-[#0A3323] shadow-[0_8px_20px_-8px_rgba(247,216,124,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:from-[#fae193] hover:to-[#ecc65e]"
                  : "inline-flex h-10 items-center gap-2 rounded-xl border border-white/25 bg-black/25 px-4 text-[0.82rem] font-semibold text-white backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-black/35"
              }
            >
              <Icon className="size-4 flex-none" aria-hidden="true" />
              {q.label}
            </Link>
          );
        })}
      />
      {role === "principal" ? <SetupCard /> : null}
      <StatGrid stats={data.stats} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {showAttendance ? (
          <Card>
            <CardHeader title="Attendance today" hint="By wing" />
            <BarList rows={data.attendanceByWing} />
          </Card>
        ) : null}
        {(role === "school_owner" || role === "principal" || role === "accountant") &&
        (role !== "accountant" || linkOn("/school/fees", off)) ? (
          <Card>
            <CardHeader
              title="Waiting for a decision"
              action={
                <Link
                  href={role === "accountant" ? "/school/fees/refunds" : "/school/approvals"}
                  className="inline-flex h-8 items-center rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-colors hover:border-[#0F6A4A] hover:bg-[#0F6A4A] hover:text-white"
                >
                  {role === "accountant" ? "Open refunds" : "Open inbox"}
                </Link>
              }
            />
            {data.pendingApprovals.length === 0 ? (
              <EmptyState title="Nothing waiting" />
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {data.pendingApprovals.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <Link
                      href={
                        a.kind === "Certificate"
                          ? "/school/certificates"
                          : a.kind === "Refund"
                            ? "/school/fees/refunds"
                            : "/school/approvals"
                      }
                      className="min-w-0 truncate text-[#1b241f] hover:text-[#0F6A4A]"
                    >
                      <strong className="font-semibold">{a.kind}</strong> · {a.subject}
                    </Link>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : null}
        <Card className="lg:col-span-2">
          <CardHeader title="Quick Access Modules" hint="Jump straight to frequent workflows" />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quick.map((q, i) => {
              const Icon = QUICK_ICON[q.href] ?? ClipboardCheck;
              const t = SHORTCUT_THEMES[i % SHORTCUT_THEMES.length]!;
              return (
                <li key={q.href}>
                  <Link
                    href={q.href}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-12px_rgba(10,51,35,0.22)]",
                      t.bg,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-10 flex-none place-items-center rounded-xl shadow-xs",
                        t.iconBg,
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1 text-[0.86rem] font-bold text-[#142019]">
                      {q.label}
                    </span>
                    <ArrowRight
                      className="size-4 flex-none text-[#7b8680] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0A3323]"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className={showAttendance ? "lg:col-span-2" : ""}>
          <CardHeader title="Coming up" hint="Upcoming school events and dates" />
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {data.upcoming.map((e) => (
              <li
                key={e.id}
                className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] py-2.5 text-sm"
              >
                <span className="truncate font-medium text-[#1b241f]">{e.title}</span>
                <span className="flex-none text-xs font-semibold text-[#55615a]">
                  {fmtDate(e.date)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export function PlatformHome() {
  const s = useServices();
  const d = useAsync(() => s.dashboards.platform(), [s]);
  // The overview answer carries no service list, so it is read from the status endpoint.
  const health = useAsync(() => s.platform.status(), [s]);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock label="Loading the overview" />;
  const data = d.data;
  const total = data.tenantsByStatus.reduce((n, x) => n + x.count, 0) || 1;
  return (
    <div className="grid gap-5">
      <WelcomeBanner
        title="Platform overview"
        subtitle="All schools on the platform. This view belongs to the software provider, not to any one school."
        badge="ZAQSA Team"
      />
      <StatGrid stats={data.stats} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Schools by status" hint="Current tenant lifecycle" />
          <BarList
            rows={data.tenantsByStatus.map((x) => ({
              label: x.label[0]!.toUpperCase() + x.label.slice(1),
              pct: Math.round((x.count / total) * 100),
              text: String(x.count),
            }))}
          />
        </Card>
        <Card>
          <CardHeader
            title="Service health"
            hint="Core integrations & availability"
            action={
              <Link
                href="/platform/status"
                className="inline-flex h-8 items-center rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-colors hover:border-[#0F6A4A] hover:bg-[#0F6A4A] hover:text-white"
              >
                Details
              </Link>
            }
          />
          <ul className="divide-y divide-[#E5E7EB]">
            {(health.data ?? []).map((x) => (
              <li key={x.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-medium text-[#1b241f]">{x.name}</span>
                <StatusBadge status={x.state} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export function PlatformStatus() {
  const s = useServices();
  const d = useAsync(() => s.platform.status(), [s]);
  return (
    <>
      <PageHeader
        title="System status"
        description="Integrations marked “Not connected” are not available yet. Nothing here pretends otherwise."
      />
      {d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock />
      ) : (
        <ul className="grid max-w-2xl gap-3">
          {d.data.map((x) => (
            <li key={x.name}>
              <Card className="flex items-center justify-between gap-3">
                <span>
                  <span className="block font-semibold">{x.name}</span>
                  <span className="text-muted text-sm">{x.note}</span>
                </span>
                <StatusBadge status={x.state} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
