"use client";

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
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-[0_4px_20px_-14px_rgba(10,51,35,0.14)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Today’s timetable</caption>
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F6F7F4] text-[0.7rem] font-bold tracking-[0.06em] text-[#5c6861] uppercase">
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
          <tbody className="divide-y divide-[#E5E7EB]">
            {rows.map((r, i) => {
              const s = span(r.time);
              const live = s !== null && minutes >= s[0] && minutes < s[1];
              return (
                <tr
                  key={`${r.period}-${i}`}
                  aria-current={live ? "true" : undefined}
                  className={
                    live
                      ? "bg-[#e9f6ef] font-semibold text-[#0A3323]"
                      : "transition-colors hover:bg-[#fafbfa]"
                  }
                >
                  <th scope="row" className="px-4 py-3 whitespace-nowrap text-[#142019]">
                    {r.period}
                    {live ? (
                      <span className="ml-2 rounded-full bg-[#0F6A4A] px-2 py-0.5 text-[10px] font-bold text-white">
                        Now
                      </span>
                    ) : null}
                  </th>
                  <td className="px-4 py-3 whitespace-nowrap text-[#4a554f] tabular-nums">
                    {r.time || "—"}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#142019]">{r.subject}</td>
                  <td className="px-4 py-3 text-[#4a554f]">
                    {showClass
                      ? r.classLabel && r.classLabel !== "—"
                        ? r.classLabel
                        : "—"
                      : r.teacher || "—"}
                  </td>
                  <td className="px-4 py-3 text-[#5c6861]">{r.room || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
