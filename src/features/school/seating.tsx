"use client";

import { useState } from "react";
import { Download, Printer } from "@/components/ui/icons";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { Letterhead, useBrand } from "../shared/brand";
import { useData } from "../shared/use-data";
import { downloadCsv } from "../shared/csv";
import { readRooms, seatingPlan } from "./seating-plan";

interface Report {
  columns: string[];
  rows: (string | number)[][];
}

const SAMPLE: Report = {
  columns: ["Admission no.", "Name", "Class", "Gender", "Status"],
  rows: ["7 A", "7 B", "8 A"].flatMap((c, n) =>
    Array.from({ length: 8 }, (_, i) => [`${n}${i}`, `Student ${n * 8 + i + 1}`, c, "", "active"]),
  ),
};

const cardCls =
  "rounded-2xl border border-black/[0.08] bg-white p-5 shadow-[0_6px_24px_-16px_rgba(11,45,31,0.16)] sm:p-6";

const inputCls =
  "h-11 w-full rounded-xl border border-black/[0.12] bg-white px-3.5 text-sm text-[#142019] placeholder:text-[#86908a] transition-colors focus:border-[#187952] focus:outline-none focus:ring-2 focus:ring-[#187952]/15";

const labelCls = "text-[0.8rem] font-semibold text-[#1f2c25]";

/** Soft illustration of exam desks + clipboard checklist for the empty preview state. */
function SeatingEmptyArt() {
  return (
    <svg viewBox="0 0 180 120" className="h-[104px] w-[156px]" fill="none" aria-hidden="true">
      <circle cx="90" cy="62" r="46" fill="#f3efe5" />
      <g transform="translate(46 22)">
        <rect width="34" height="16" rx="3" fill="#e5d7be" stroke="#536059" strokeWidth="1.8" />
        <line x1="6" y1="16" x2="6" y2="26" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="28" y1="16" x2="28" y2="26" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g transform="translate(98 22)">
        <rect width="34" height="16" rx="3" fill="#e5d7be" stroke="#536059" strokeWidth="1.8" />
        <line x1="6" y1="16" x2="6" y2="26" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="28" y1="16" x2="28" y2="26" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g transform="translate(46 58)">
        <rect width="34" height="16" rx="3" fill="#e5d7be" stroke="#536059" strokeWidth="1.8" />
        <line x1="6" y1="16" x2="6" y2="26" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="28" y1="16" x2="28" y2="26" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g transform="translate(88 38) rotate(6)">
        <rect width="48" height="60" rx="6" fill="#fffdf8" stroke="#536059" strokeWidth="2" />
        <rect x="14" y="-5" width="20" height="10" rx="3" fill="#c9d6cf" stroke="#536059" strokeWidth="1.6" />
        <circle cx="13" cy="20" r="3" fill="#77b394" />
        <line x1="21" y1="20" x2="39" y2="20" stroke="#9aa7a0" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="13" cy="33" r="3" fill="#77b394" />
        <line x1="21" y1="33" x2="39" y2="33" stroke="#9aa7a0" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="13" cy="46" r="3" fill="#d9a86c" />
        <line x1="21" y1="46" x2="33" y2="46" stroke="#c3ccc7" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function SeatingPage() {
  const d = useData<Report>("/reports/builder?dataset=students", SAMPLE);
  const [classes, setClasses] = useState<string[]>([]);
  const [rooms, setRooms] = useState("Room 1: 20\nRoom 2: 20");
  const [exam, setExam] = useState("Examination seating plan");
  const [when, setWhen] = useState("");
  const { brand } = useBrand();

  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;

  const at = (name: string) => d.data!.columns.indexOf(name);
  const active = d.data.rows.filter((r) => r[at("Status")] === "active" && r[at("Class")]);
  const labels = [...new Set(active.map((r) => String(r[at("Class")])))].sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true }),
  );
  const plan = seatingPlan(
    active
      .filter((r) => classes.includes(String(r[at("Class")])))
      .map((r) => ({ name: String(r[at("Name")]), classLabel: String(r[at("Class")]) })),
    readRooms(rooms),
  );
  const any = plan.rooms.some((r) => r.seats.length);

  return (
    <div className="grid w-full gap-5">
      <div className="no-print grid gap-5">
        <div>
          <h1 className="font-sans text-[1.65rem] leading-tight font-bold tracking-tight text-[#142019]">
            Exam seating
          </h1>
          <p className="mt-1 text-sm text-[#66706a]">
            Mix classes across rooms, then print or download the plan.
          </p>
        </div>

        <div className="grid w-full gap-5 lg:grid-cols-2">
          <section className={cn(cardCls, "flex flex-col gap-4")}>
            <h2 className="text-[1.05rem] font-bold text-[#142019]">Classes writing the exam</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {labels.map((c) => {
                const checked = classes.includes(c);
                return (
                  <label
                    key={c}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors",
                      checked
                        ? "border-[#187952] bg-[#eef8f3] text-[#11593c]"
                        : "border-black/[0.09] bg-[#f9fbfa] text-[#1b241f] hover:border-[#187952]/50",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setClasses(
                          e.target.checked ? [...classes, c] : classes.filter((x) => x !== c),
                        )
                      }
                      className="accent-[#187952]"
                    />
                    {c}
                  </label>
                );
              })}
            </div>
          </section>

          <section className={cn(cardCls, "grid gap-3.5")}>
            <div className="grid gap-1.5">
              <label htmlFor="rooms" className={labelCls}>
                Rooms and seats
              </label>
              <textarea
                id="rooms"
                rows={4}
                value={rooms}
                onChange={(e) => setRooms(e.target.value)}
                className="w-full rounded-xl border border-black/[0.12] bg-white px-3.5 py-2.5 text-sm text-[#142019] focus:border-[#187952] focus:ring-2 focus:ring-[#187952]/15 focus:outline-none"
              />
              <p className="text-[0.72rem] text-[#6f7a73]">One room on each line: Room 1: 30</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label htmlFor="seat-exam" className={labelCls}>
                  Heading on the printout
                </label>
                <input
                  id="seat-exam"
                  value={exam}
                  onChange={(e) => setExam(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="seat-when" className={labelCls}>
                  Date and time (optional)
                </label>
                <input
                  id="seat-when"
                  placeholder="12 Dec 2026, 9:00 am"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </section>
        </div>

        {any ? (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#134d34] px-4 text-xs font-semibold text-white shadow-[0_6px_14px_-8px_rgba(19,77,52,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0e3b27]"
            >
              <Printer className="size-3.5" aria-hidden="true" />
              Print plan
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCsv("seating.csv", [
                  ["Room", "Seat", "Student", "Class"],
                  ...plan.rooms.flatMap((r) =>
                    r.seats.map((s, i) => [r.room, i + 1, s.name, s.classLabel]),
                  ),
                ])
              }
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-black/[0.12] bg-white px-4 text-xs font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download CSV
            </button>
          </div>
        ) : null}
      </div>

      {!any ? (
        <section className="no-print flex flex-col items-center justify-center rounded-2xl border border-black/[0.08] bg-white px-6 py-14 text-center shadow-[0_4px_20px_-14px_rgba(11,45,31,0.14)]">
          <SeatingEmptyArt />
          <p className="mt-2 font-sans text-base font-bold text-[#142019]">
            Choose classes and rooms to see the plan
          </p>
        </section>
      ) : (
        <div className="print-sheet rounded-2xl border border-black/[0.08] bg-white p-5 shadow-[0_4px_20px_-14px_rgba(11,45,31,0.14)] sm:p-6">
          <Letterhead brand={brand} title={exam} subtitle={when || undefined} />
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {plan.rooms
              .filter((r) => r.seats.length)
              .map((r) => (
                <section
                  key={r.room}
                  className="break-inside-avoid overflow-hidden rounded-xl border border-black/[0.09]"
                >
                  <h3 className="flex justify-between bg-[#134d34] px-4 py-2 text-sm font-semibold text-white">
                    <span>{r.room}</span>
                    <span>{r.seats.length} students</span>
                  </h3>
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="bg-[#f3f6f4] text-[0.7rem] font-semibold tracking-wider text-[#4d5952] uppercase">
                        <th className="w-16 border-b border-black/[0.07] px-3 py-2 text-center">
                          Seat
                        </th>
                        <th className="border-b border-black/[0.07] px-3 py-2">Student</th>
                        <th className="border-b border-black/[0.07] px-3 py-2">Class</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06]">
                      {r.seats.map((s, i) => (
                        <tr key={i} className="hover:bg-[#f7faf8]">
                          <td className="px-3 py-2 text-center font-semibold text-[#142019] tabular-nums">
                            {i + 1}
                          </td>
                          <td className="px-3 py-2 font-medium text-[#1b241f]">{s.name}</td>
                          <td className="px-3 py-2 text-xs text-[#5d6861]">{s.classLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="border-t border-black/[0.07] bg-[#f9fbfa] px-4 py-2 text-xs text-[#66706a]">
                    Invigilator: ______________________
                  </p>
                </section>
              ))}
          </div>
        </div>
      )}

      {plan.unseated.length ? (
        <p
          role="alert"
          className="rounded-xl border border-[#f3c2bd] bg-[#fdf2f1] px-4 py-3 text-sm font-semibold text-[#9a2a1c]"
        >
          {plan.unseated.length} student(s) have no seat. Add a room or more seats.
        </p>
      ) : null}
    </div>
  );
}
