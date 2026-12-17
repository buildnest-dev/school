"use client";

import Link from "next/link";
import { StatGrid } from "@/components/shared/blocks";
import { WelcomeBanner, greeting } from "@/components/shared/welcome-banner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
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

/** "School setup 2 of 3": the next unfinished step, until everything is done. */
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
  return (
    <Card className="mb-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {next ? (
            <>
              <p className="text-muted text-xs font-bold tracking-wide uppercase">
                School setup · {done} of {list.length} done
              </p>
              <p className="text-ink text-lg font-bold">Next up: {next.label}</p>
              <p className="text-muted text-sm">{next.detail}</p>
            </>
          ) : (
            <>
              <p className="text-muted text-xs font-bold tracking-wide uppercase">School setup</p>
              <p className="text-ink text-lg font-bold">Everything is set up</p>
            </>
          )}
          {d.data.periodEnd ? (
            <p className="text-muted mt-1 text-sm">
              {paused
                ? `Your plan ended on ${d.data.periodEnd}. Ask ZAQSA to renew it.`
                : `Plan runs until ${d.data.periodEnd}.`}
            </p>
          ) : null}
        </div>
        {next ? (
          <Button asChild size="sm">
            <Link href={SETUP_LINK[next.key] ?? "/school/settings"}>Continue</Link>
          </Button>
        ) : null}
      </div>
      {list.length ? (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/5" aria-hidden="true">
          <div className="bg-accent h-full" style={{ width: `${(done / list.length) * 100}%` }} />
        </div>
      ) : null}
    </Card>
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
  present: { label: "In school", tone: "bg-[#e3f3d3] text-[#2f6b0f]" },
  late: { label: "Late", tone: "bg-[#fdf0cf] text-[#7a5200]" },
  half_day: { label: "Half day", tone: "bg-[#fdf0cf] text-[#7a5200]" },
  leave: { label: "On leave", tone: "bg-[#e5eefb] text-[#1e4a8a]" },
  absent: { label: "Absent", tone: "bg-[#fbe0dc] text-[#9a2a1c]" },
  not_marked: { label: "Not marked yet", tone: "bg-black/5 text-[#6b5a50]" },
  no_record: { label: "No staff record", tone: "bg-black/5 text-[#6b5a50]" },
};

function Pill({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.not_marked!;
  return (
    <span
      className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", s.tone)}
    >
      {s.label}
    </span>
  );
}

function Split({ rows }: { rows: [string, number, string][] }) {
  const total = rows.reduce((n, r) => n + r[1], 0);
  return (
    <div className="grid gap-3">
      <div
        className="flex h-3 overflow-hidden rounded-full bg-black/5"
        role="img"
        aria-label={rows.map(([l, n]) => `${l} ${n}`).join(", ")}
      >
        {rows.map(([l, n, c]) =>
          n && total ? (
            <span key={l} className={c} style={{ width: `${(n / total) * 100}%` }} />
          ) : null,
        )}
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
        {rows.map(([l, n, c]) => (
          <li key={l} className="flex items-center gap-2">
            <span className={cn("size-2.5 rounded-full", c)} aria-hidden="true" />
            <span className="text-muted">{l}</span>
            <strong className="text-ink ml-auto tabular-nums">{n}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Row = ({ left, sub, right }: { left: string; sub?: string; right: React.ReactNode }) => (
  <li className="flex items-center justify-between gap-3 py-2">
    <span className="min-w-0">
      <span className="text-ink block truncate text-sm font-semibold">{left}</span>
      {sub ? <span className="text-muted block truncate text-xs">{sub}</span> : null}
    </span>
    {right}
  </li>
);

/** The owner's home: who is in school today, the principal's day, salaries, money and decisions. */
export function OwnerDashboard() {
  const { user } = useSession();
  const d = useData<Owner>("/dashboards/owner", SAMPLE);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock label="Loading the dashboard" />;
  const o = d.data;
  const off = user?.disabledFeatures;
  const quick = [
    { href: "/school/approvals", label: "Approval inbox" },
    { href: "/school/reports", label: "Reports" },
    { href: "/school/payroll", label: "Payroll" },
  ].filter((q) => linkOn(q.href, off));
  const sPct = o.students.marked
    ? Math.round(((o.students.present + o.students.late) / o.students.marked) * 100)
    : null;
  const staffIn = o.staff.present + o.staff.late + o.staff.halfDay;
  const waiting = o.approvals.certificates + o.approvals.refunds + o.approvals.leave;
  return (
    <>
      <WelcomeBanner
        eyebrow={todayLabel(todayIso())}
        title={`${greeting()}, ${firstName(user?.name ?? "")}!`}
        subtitle="Your whole school today: who is here, what is paid and what needs you."
        actions={quick.map((q) => (
          <Button key={q.href} asChild variant="light" size="sm">
            <Link href={q.href}>{q.label}</Link>
          </Button>
        ))}
      />
      <SetupCard />
      <StatGrid
        stats={[
          {
            label: "Students in school",
            value: sPct === null ? "—" : `${o.students.present + o.students.late}`,
            hint:
              sPct === null
                ? `${o.students.total} enrolled · no class has marked yet`
                : `of ${o.students.marked} marked · ${sPct}% · ${o.students.absent} absent`,
          },
          {
            label: "Staff in school",
            value: o.staff.notMarked === o.staff.total ? "—" : String(staffIn),
            hint:
              o.staff.notMarked === o.staff.total
                ? `${o.staff.total} on the register · attendance not marked yet`
                : `of ${o.staff.total} · ${o.staff.absent} absent · ${o.staff.leave} on leave`,
          },
          {
            label: "Fees collected today",
            value: rupees(o.money.collectedToday),
            hint: `${rupees(o.money.collectedMonth)} this month`,
          },
          {
            label: "Fees outstanding",
            value: rupees(o.money.outstanding),
            hint: `${o.money.overdueInvoices} invoice(s) overdue`,
          },
        ]}
      />

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Students today"
            hint={`${o.students.total} enrolled`}
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/school/attendance">Attendance</Link>
              </Button>
            }
          />
          <Split
            rows={[
              ["Present", o.students.present, "bg-[#2f5b3c]"],
              ["Late", o.students.late, "bg-[#e0a526]"],
              ["Absent", o.students.absent, "bg-[#c8402f]"],
              ["Leave", o.students.leave, "bg-[#3a6fb8]"],
              ["Not marked", Math.max(0, o.students.total - o.students.marked), "bg-black/15"],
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
            <p className="text-muted mt-4 text-sm">
              <strong className="text-ink">Not marked yet:</strong>{" "}
              {o.students.classesNotMarked.join(", ")}
            </p>
          ) : null}
        </Card>

        <Card>
          <CardHeader
            title="Staff today"
            hint={`${o.staff.total} on the register`}
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/school/staff">Staff</Link>
              </Button>
            }
          />
          {o.staff.leaders.length ? (
            <ul className="divide-line mb-3 divide-y rounded-2xl bg-black/[0.03] px-3">
              {o.staff.leaders.map((l) => (
                <Row
                  key={l.name + l.role}
                  left={l.name}
                  sub={l.role}
                  right={<Pill status={l.status} />}
                />
              ))}
            </ul>
          ) : null}
          <Split
            rows={[
              ["In school", o.staff.present, "bg-[#2f5b3c]"],
              ["Late", o.staff.late, "bg-[#e0a526]"],
              ["Half day", o.staff.halfDay, "bg-[#e0a526]/60"],
              ["Leave", o.staff.leave, "bg-[#3a6fb8]"],
              ["Absent", o.staff.absent, "bg-[#c8402f]"],
              ["Not marked", o.staff.notMarked, "bg-black/15"],
            ]}
          />
          {o.staff.absentList.length ? (
            <ul className="divide-line mt-4 divide-y">
              {o.staff.absentList.map((s) => (
                <Row key={s.name} left={s.name} sub={s.role} right={<Pill status={s.status} />} />
              ))}
            </ul>
          ) : null}
        </Card>
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Salaries"
            hint={`${o.pay.month} · visible to you only`}
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/school/payroll">Payroll</Link>
              </Button>
            }
          />
          <dl className="mb-3 grid grid-cols-3 gap-3 text-sm">
            {[
              ["Monthly salary bill", o.pay.monthlyBill],
              ["Paid this month", o.pay.paid],
              ["Waiting to be paid", o.pay.draft],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-2xl bg-black/[0.03] p-3">
                <dt className="text-muted text-xs">{k}</dt>
                <dd className="text-ink text-lg font-bold tabular-nums">{rupees(Number(v))}</dd>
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
            <p className="text-muted text-sm">No salaries are set up yet. Add them in Payroll.</p>
          )}
        </Card>

        <div className="grid gap-5">
          <Card>
            <CardHeader title="Waiting for a decision" />
            {waiting === 0 ? (
              <p className="text-muted text-sm">Nothing is waiting.</p>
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
            <Button asChild variant="light" size="sm" className="mt-3">
              <Link href="/school/approvals">Open approval inbox</Link>
            </Button>
          </Card>
          <Card>
            <CardHeader
              title="Admissions"
              action={
                <Button asChild variant="ghost" size="sm">
                  <Link href="/school/admissions">Open</Link>
                </Button>
              }
            />
            <ul className="divide-line divide-y">
              <Row left="Applications in progress" right={<strong>{o.admissions.open}</strong>} />
              <Row left="Ready to admit" right={<strong>{o.admissions.readyToAdmit}</strong>} />
              <Row
                left="New students this month"
                right={<strong>{o.admissions.enrolledThisMonth}</strong>}
              />
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
