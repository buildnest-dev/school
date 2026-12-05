"use client";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";

export interface DayRow {
  period: string;
  time: string;
  subject: string;
  classLabel?: string;
  room?: string;
  teacher?: string;
}

/** "09:00–09:40" (24 hour) → minutes since midnight, or null when it cannot be read. */
function span(time: string): [number, number] | null {
  const m = /(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/.exec(time);
  if (!m) return null;
  return [Number(m[1]) * 60 + Number(m[2]), Number(m[3]) * 60 + Number(m[4])];
}

/**
 * Today's lessons as a proper timetable: period, time, subject, teacher, room. The lesson that is
 * on right now is highlighted.
 */
export function DayTable({
  rows,
  showClass = false,
  now = new Date(),
}: {
  rows: DayRow[];
  /** A teacher sees which class each lesson is in. */
  showClass?: boolean;
  now?: Date;
}) {
  if (!rows.length)
    return (
      <EmptyState title="No lessons today" hint="There is nothing on the timetable for today." />
    );
  const minutes = now.getHours() * 60 + now.getMinutes();
  return (
    <Card className="overflow-hidden p-0">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Today’s timetable</caption>
        <thead>
          <tr className="bg-ink text-xs tracking-wider text-white uppercase">
            <th scope="col" className="px-4 py-3">
              Period
            </th>
            <th scope="col" className="px-4 py-3">
              Time
            </th>
            <th scope="col" className="px-4 py-3">
              Subject
            </th>
            {showClass ? (
              <th scope="col" className="px-4 py-3">
                Class
              </th>
            ) : (
              <th scope="col" className="px-4 py-3">
                Teacher
              </th>
            )}
            <th scope="col" className="px-4 py-3">
              Room
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const s = span(r.time);
            const live = s !== null && minutes >= s[0] && minutes < s[1];
            return (
              <tr
                key={`${r.period}-${i}`}
                aria-current={live ? "true" : undefined}
                className={`border-line border-b last:border-b-0 ${live ? "bg-[#eef7d9] font-semibold" : i % 2 ? "bg-paper/50" : ""}`}
              >
                <th scope="row" className="px-4 py-3 whitespace-nowrap">
                  {r.period}
                  {live ? (
                    <span className="bg-ink ml-2 rounded-full px-2 py-0.5 text-[10px] text-white">
                      Now
                    </span>
                  ) : null}
                </th>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">{r.time || "—"}</td>
                <td className="px-4 py-3">{r.subject}</td>
                <td className="px-4 py-3">
                  {showClass
                    ? r.classLabel && r.classLabel !== "—"
                      ? r.classLabel
                      : "—"
                    : r.teacher || "—"}
                </td>
                <td className="px-4 py-3">{r.room || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
