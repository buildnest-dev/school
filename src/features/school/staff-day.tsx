"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
} from "@/components/ui/icons";
import { Avatar, PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { todayIso } from "@/config/env";
import { cn } from "@/lib/utils";
import { fmtDate } from "../shared/format";
import { sampleId, useData } from "../shared/use-data";

interface StaffRow {
  staffId: string;
  name: string;
  role: string;
  status: string;
  onApprovedLeave: boolean;
  monthPresent: number;
  monthAbsent: number;
  monthLeave: number;
}
interface StaffDay {
  date: string;
  saved: boolean;
  rows: StaffRow[];
}

const MARKS = [
  ["present", "Present"],
  ["absent", "Absent"],
  ["late", "Late"],
  ["half_day", "Half day"],
  ["leave", "On leave"],
] as const;

const sampleDay = (date: string): StaffDay => ({
  date,
  saved: false,
  rows: ["Kavita Iyer", "Arjun Menon", "Sana Sheikh", "Ramesh Gupta"].map((name, i) => ({
    staffId: `s-${i + 1}`,
    name,
    role: "teacher",
    status: i === 2 ? "leave" : "present",
    onApprovedLeave: i === 2,
    monthPresent: 18 - i,
    monthAbsent: i,
    monthLeave: i === 2 ? 2 : 0,
  })),
});

function DatePick({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Input
      type="date"
      aria-label="Date"
      className="max-w-48"
      value={value}
      onChange={(e) => e.target.value && onChange(e.target.value)}
    />
  );
}

const AVATAR_TONES = [
  "bg-[#e3f4ec] text-[#177a52]",
  "bg-[#fef3dc] text-[#9b660b]",
  "bg-[#e5eefb] text-[#1e4a8a]",
  "bg-[#ebe8fc] text-[#4c3aa6]",
  "bg-[#d9ebe6] text-[#145848]",
  "bg-[#fde8e6] text-[#9a2a1c]",
];

const STATUS_STYLE: Record<string, string> = {
  present: "border-[#b8dfc9] bg-[#eef8f3] text-[#146544]",
  absent: "border-[#f3c2bd] bg-[#fdf2f1] text-[#9a2a1c]",
  late: "border-[#f4daa0] bg-[#fff8e6] text-[#8d5d08]",
  half_day: "border-[#f0caa7] bg-[#fff4e9] text-[#964d14]",
  leave: "border-[#cfc8f5] bg-[#f3f1fd] text-[#4c3aa6]",
};

const cardCls =
  "rounded-2xl border border-black/[0.08] bg-white shadow-[0_4px_20px_-14px_rgba(11,45,31,0.16)]";

const outlineBtn =
  "inline-flex h-10 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-4 text-xs font-semibold text-[#1b241f] shadow-[0_2px_8px_-4px_rgba(11,45,31,0.1)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";

const saveBtn =
  "inline-flex h-10 items-center gap-2 rounded-xl bg-[#134d34] px-4 text-xs font-semibold text-white shadow-[0_6px_16px_-8px_rgba(19,77,52,0.8)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0e3b27] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50";

function StaffDayBody({
  date,
  onDateChange,
}: {
  date: string;
  onDateChange: (v: string) => void;
}) {
  const d = useData<StaffDay>(`/staff-attendance?date=${date}`, sampleDay(date));
  const [changed, setChanged] = useState<Record<string, string>>({});
  const [roleFilter, setRoleFilter] = useState("");

  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  if (!d.data.rows.length) return <EmptyState title="No staff yet" />;

  const allRows = d.data.rows.map((r) => ({ ...r, status: changed[r.staffId] ?? r.status }));
  const roles = [...new Set(allRows.map((r) => r.role))];
  const rows = roleFilter ? allRows.filter((r) => r.role === roleFilter) : allRows;

  const presentCount = allRows.filter((r) => r.status === "present").length;
  const absentLeaveCount = allRows.filter(
    (r) => r.status === "absent" || r.status === "leave",
  ).length;
  const lateHalfCount = allRows.filter(
    (r) => r.status === "late" || r.status === "half_day",
  ).length;

  const save = () =>
    d.send(
      "PUT",
      "/staff-attendance",
      { date, rows: allRows.map((r) => ({ staffId: r.staffId, status: r.status })) },
      (cur) => ({ ...cur, saved: true, rows: allRows }),
      "Staff attendance saved",
    );

  const markAllPresent = () => {
    const next: Record<string, string> = {};
    for (const r of allRows) next[r.staffId] = "present";
    setChanged(next);
  };

  const exportPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = 595.28;
    const m = 40;
    // Deep emerald letterhead bar
    doc.setFillColor(19, 77, 52);
    doc.rect(0, 0, pageW, 74, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Staff Attendance Report", m, 36);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Date: ${fmtDate(date)}  |  Status: ${isSaved ? "Saved" : "Not saved yet"}`, m, 54);

    // Summary row
    let y = 104;
    doc.setFillColor(244, 246, 244);
    doc.roundedRect(m, y - 16, pageW - m * 2, 34, 6, 6, "F");
    doc.setTextColor(20, 32, 25);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(
      `Total: ${allRows.length}    Present: ${presentCount}    Absent / Leave: ${absentLeaveCount}    Late / Half Day: ${lateHalfCount}`,
      m + 12,
      y + 5,
    );

    // Table header
    y += 42;
    doc.setFillColor(230, 244, 238);
    doc.rect(m, y - 14, pageW - m * 2, 24, "F");
    doc.setTextColor(17, 89, 60);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("Staff Member", m + 8, y + 2);
    doc.text("Role", m + 190, y + 2);
    doc.text("This Month (P / A / L)", m + 280, y + 2);
    doc.text("Status", pageW - m - 64, y + 2);

    // Rows
    y += 24;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const labelMap = Object.fromEntries(MARKS) as Record<string, string>;
    for (const r of rows) {
      if (y > 790) {
        doc.addPage();
        y = 52;
      }
      doc.setTextColor(20, 32, 25);
      doc.setFont("helvetica", "bold");
      doc.text(r.name, m + 8, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(79, 89, 83);
      doc.text(r.role.replace(/_/g, " "), m + 190, y);
      doc.text(`${r.monthPresent} / ${r.monthAbsent} / ${r.monthLeave}`, m + 280, y);
      doc.setFont("helvetica", "bold");
      doc.text(labelMap[r.status] ?? r.status, pageW - m - 64, y);
      doc.setDrawColor(230, 234, 231);
      doc.line(m, y + 9, pageW - m, y + 9);
      y += 24;
    }

    doc.save(`staff-attendance-${date}.pdf`);
  };

  const dirty = Object.keys(changed).length > 0;
  const isSaved = d.data.saved && !dirty;

  return (
    <div className="grid w-full gap-5">
      <div>
        <Link
          href="/school"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3.5 text-xs font-semibold text-[#1b241f] shadow-[0_2px_8px_-4px_rgba(11,45,31,0.1)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>

      {/* Header row with status pill and date selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-sans text-[1.65rem] leading-tight font-bold tracking-tight text-[#142019]">
            Staff attendance
          </h1>
          <p className="mt-1 text-sm text-[#66706a]">Mark who is in today.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
              isSaved ? "bg-[#e3f4ec] text-[#177a52]" : "bg-[#fef3dc] text-[#9b660b]",
            )}
          >
            {isSaved ? (
              <>
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Saved for this day
              </>
            ) : (
              <>
                <AlertTriangle className="size-3.5" aria-hidden="true" />
                {dirty ? "Unsaved changes" : "Not saved yet"}
              </>
            )}
          </span>
          <input
            type="date"
            aria-label="Date"
            value={date}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            className="h-9 rounded-xl border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] focus:border-[#187952] focus:outline-none"
          />
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={cn(cardCls, "p-4 sm:p-5")}>
          <p className="text-xs font-medium text-[#66706a]">Total Staff</p>
          <p className="mt-1 text-2xl font-bold text-[#142019] tabular-nums">{allRows.length}</p>
          <p className="mt-0.5 text-xs text-[#7b847e]">All registered staff</p>
        </div>
        <div className={cn(cardCls, "p-4 sm:p-5")}>
          <p className="text-xs font-medium text-[#66706a]">Present Today</p>
          <p className="mt-1 text-2xl font-bold text-[#177a52] tabular-nums">{presentCount}</p>
          <p className="mt-0.5 text-xs text-[#7b847e]">Marked present</p>
        </div>
        <div className={cn(cardCls, "p-4 sm:p-5")}>
          <p className="text-xs font-medium text-[#66706a]">Absent / Leave</p>
          <p className="mt-1 text-2xl font-bold text-[#142019] tabular-nums">{absentLeaveCount}</p>
          <p className="mt-0.5 text-xs text-[#7b847e]">
            {absentLeaveCount === 0 ? "No absences reported" : "Reported away today"}
          </p>
        </div>
        <div className={cn(cardCls, "p-4 sm:p-5")}>
          <p className="text-xs font-medium text-[#66706a]">Late / Half Day</p>
          <p className="mt-1 text-2xl font-bold text-[#142019] tabular-nums">{lateHalfCount}</p>
          <p className="mt-0.5 text-xs text-[#7b847e]">
            {isSaved ? "Saved to payroll" : "Pending save"}
          </p>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={markAllPresent} className={outlineBtn}>
            <CheckCircle2 className="size-3.5 text-[#177a52]" aria-hidden="true" />
            Mark all present
          </button>

          <select
            aria-label="Filter by department or role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-10 rounded-xl border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] focus:border-[#187952] focus:outline-none"
          >
            <option value="">All roles</option>
            {roles.map((role) => (
              <option key={role} value={role} className="capitalize">
                {role.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={save}
            disabled={d.busy || date > todayIso()}
            className={saveBtn}
          >
            Save attendance
          </button>
          <button type="button" onClick={exportPdf} className={outlineBtn}>
            <Download className="size-3.5" aria-hidden="true" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Full-width Staff Table Card */}
      <div className={cn(cardCls, "overflow-x-auto")}>
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-black/[0.07] bg-[#f8faf9] text-xs font-semibold text-[#4d5952]">
            <tr>
              <th className="px-5 py-3.5">Staff Member</th>
              <th className="px-4 py-3.5">Department / Role</th>
              <th className="px-4 py-3.5">Attendance This Month</th>
              <th className="px-4 py-3.5">Note</th>
              <th className="px-5 py-3.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06]">
            {rows.map((r, i) => (
              <tr key={r.staffId} className="transition-colors hover:bg-[#f7faf8]">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={r.name}
                      className={cn(
                        "size-10 flex-none text-xs font-bold",
                        AVATAR_TONES[i % AVATAR_TONES.length],
                      )}
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#142019]">{r.name}</p>
                      <p className="truncate text-xs text-[#6f7a73] capitalize">
                        {r.role.replace(/_/g, " ")}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs font-medium text-[#3f4b44] capitalize">
                  {r.role.replace(/_/g, " ")}
                </td>
                <td className="px-4 py-3.5 text-xs text-[#5d6861] tabular-nums">
                  This month: {r.monthPresent} present · {r.monthAbsent} absent · {r.monthLeave}{" "}
                  leave
                </td>
                <td className="px-4 py-3.5">
                  {r.onApprovedLeave ? (
                    <span className="rounded-full bg-[#f3f1fd] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#4c3aa6]">
                      Leave approved today
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#f4f6f4] px-2.5 py-0.5 text-[0.7rem] font-medium text-[#66706a]">
                      {isSaved ? "Recorded" : "Ready to mark"}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <select
                    aria-label={`Attendance of ${r.name}`}
                    value={r.status}
                    onChange={(e) => setChanged({ ...changed, [r.staffId]: e.target.value })}
                    className={cn(
                      "h-9 cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-colors focus:outline-none",
                      STATUS_STYLE[r.status] ?? "border-black/[0.12] bg-white text-[#1b241f]",
                    )}
                  >
                    {MARKS.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={save}
              disabled={d.busy || date > todayIso()}
              className={saveBtn}
            >
              Save attendance
            </button>
            <button type="button" onClick={exportPdf} className={outlineBtn}>
              <Download className="size-3.5" aria-hidden="true" />
              Download PDF
            </button>
          </div>
          <p className="text-xs text-[#6f7a73]">Changes will be reflected in monthly payroll.</p>
        </div>
      </div>
    </div>
  );
}

export function StaffAttendancePage() {
  const [date, setDate] = useState(todayIso());
  return <StaffDayBody key={date} date={date} onDateChange={setDate} />;
}

interface Need {
  sectionId: string;
  slot: number;
  period: string;
  classLabel: string;
  subject: string;
  absent: string;
  coverId: string | null;
  cover: string;
  free: { id: string; name: string }[];
}
interface CoverData {
  date: string;
  away: string[];
  needs: Need[];
}

const sampleCover = (date: string): CoverData => ({
  date,
  away: ["Sana Sheikh"],
  needs: [
    {
      sectionId: "8a",
      slot: 2,
      period: "Period 2",
      classLabel: "8 A",
      subject: "Science",
      absent: "Sana Sheikh",
      coverId: null,
      cover: "",
      free: [
        { id: "s-2", name: "Arjun Menon" },
        { id: "s-4", name: "Ramesh Gupta" },
      ],
    },
  ],
});

function CoverBody({ date }: { date: string }) {
  const d = useData<CoverData>(`/substitutions?date=${date}`, sampleCover(date));
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  if (!d.data.needs.length)
    return (
      <EmptyState
        title="No lesson needs cover"
        hint={
          d.data.away.length
            ? `${d.data.away.join(", ")} away, with no lessons on this day.`
            : "Mark staff attendance or approve leave, and their lessons appear here."
        }
      />
    );
  const arrange = (n: Need, id: string) => {
    const name = n.free.find((t) => t.id === id)?.name ?? "";
    return d.send(
      "POST",
      "/substitutions",
      { date, sectionId: n.sectionId, slot: n.slot, coverStaffId: id },
      (cur) => ({
        ...cur,
        needs: cur.needs.map((x) =>
          x.sectionId === n.sectionId && x.slot === n.slot
            ? { ...x, coverId: sampleId(), cover: name }
            : x,
        ),
      }),
      "Cover arranged",
    );
  };
  return (
    <ul className="grid max-w-3xl gap-3">
      {d.data.needs.map((n) => (
        <li key={`${n.sectionId}-${n.slot}`}>
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-ink font-semibold">
                {n.period} · {n.classLabel} · {n.subject}
              </p>
              <p className="text-muted text-sm">{n.absent} is away</p>
            </div>
            {n.coverId ? (
              <div className="flex items-center gap-2 text-sm">
                <span>Covered by {n.cover}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={d.busy}
                  onClick={() =>
                    d.send(
                      "DELETE",
                      `/substitutions/${n.coverId}`,
                      undefined,
                      (cur) => ({
                        ...cur,
                        needs: cur.needs.map((x) =>
                          x.coverId === n.coverId ? { ...x, coverId: null, cover: "" } : x,
                        ),
                      }),
                      "Cover removed",
                    )
                  }
                >
                  Change
                </Button>
              </div>
            ) : n.free.length ? (
              <Select
                aria-label={`Cover for ${n.classLabel} ${n.period}`}
                className="w-56"
                value=""
                disabled={d.busy}
                onChange={(e) => e.target.value && void arrange(n, e.target.value)}
              >
                <option value="">Choose a free teacher</option>
                {n.free.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            ) : (
              <span className="text-bad text-sm font-medium">No teacher is free</span>
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function CoverPage() {
  const [date, setDate] = useState(todayIso());
  return (
    <>
      <PageHeader
        title="Cover lessons"
        description="Give the lessons of absent teachers to someone who is free."
        actions={<DatePick value={date} onChange={setDate} />}
      />
      <CoverBody key={date} date={date} />
    </>
  );
}

interface MyCover {
  id: string;
  slot: number;
  period: string;
  classLabel: string;
  subject: string;
  room: string;
}

function MyCoverBody({ date }: { date: string }) {
  const d = useData<{ date: string; mine: MyCover[] }>(`/substitutions?date=${date}`, {
    date,
    mine: [
      {
        id: "x1",
        slot: 3,
        period: "Period 3",
        classLabel: "7 B",
        subject: "Mathematics",
        room: "R-12",
      },
    ],
  });
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={2} />;
  if (!d.data.mine.length) return <EmptyState title={`No cover lessons on ${fmtDate(date)}`} />;
  return (
    <Card className="max-w-2xl">
      <CardHeader title="You are covering" />
      <ul className="grid gap-2">
        {d.data.mine.map((c) => (
          <li key={c.id} className="text-sm">
            <span className="text-ink font-semibold">{c.period}</span> · {c.classLabel} ·{" "}
            {c.subject}
            {c.room ? ` · ${c.room}` : ""}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function TeacherCovers() {
  const [date, setDate] = useState(todayIso());
  return (
    <>
      <PageHeader
        title="Cover lessons"
        description="Classes you take for an absent colleague."
        actions={<DatePick value={date} onChange={setDate} />}
      />
      <MyCoverBody key={date} date={date} />
    </>
  );
}
