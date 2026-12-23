"use client";

import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  FlaskConical,
  GraduationCap,
  Upload,
  Users,
} from "@/components/ui/icons";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { env } from "@/config/env";
import { cn } from "@/lib/utils";
import type { AuditEntry, CalendarEvent, Stat } from "@/types";

/** Page title, description and contextual actions. Every screen starts with one. */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-[0.68rem] font-bold tracking-[0.12em] text-[#0F6A4A] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-sans text-[clamp(1.6rem,3vw,1.9rem)] leading-tight font-bold tracking-tight text-[#142019]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-[64ch] text-sm text-[#66706a]">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

const STAT_ICONS = [Users, GraduationCap, CalendarCheck, Coins];

/** Picks an icon from the words in the label, so a fee card never shows a person. */
function statIcon(label: string, i: number) {
  const l = label.toLowerCase();
  if (/fee|collect|₹|rupee|paid|refund|payment/.test(l)) return Coins;
  if (/attend|present|absent/.test(l)) return CalendarCheck;
  if (/teacher|staff|class/.test(l)) return GraduationCap;
  if (/student|enrol|school|child/.test(l)) return Users;
  if (/overdue|pending|approval|waiting|request|open/.test(l)) return Clock;
  return STAT_ICONS[i % STAT_ICONS.length]!;
}

const STAT_ACCENTS = [
  { top: "border-t-[#1d9f6f]", icon: "bg-[#e3f4ec] text-[#177a52]", badge: "bg-[#e3f4ec] text-[#177a52]" },
  { top: "border-t-[#e5a230]", icon: "bg-[#fef3dc] text-[#9b660b]", badge: "bg-[#fef3dc] text-[#9b660b]" },
  { top: "border-t-[#df5e56]", icon: "bg-[#fde8e6] text-[#a93226]", badge: "bg-[#fde8e6] text-[#a93226]" },
  { top: "border-t-[#7c6dd8]", icon: "bg-[#ebe8fc] text-[#4c3aa6]", badge: "bg-[#ebe8fc] text-[#4c3aa6]" },
];

export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s, i) => {
        const Icon = statIcon(s.label, i);
        const a = STAT_ACCENTS[i % STAT_ACCENTS.length]!;
        return (
          <div
            key={s.label}
            className={cn(
              "flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-[#E5E7EB] border-t-[3px] bg-white p-4 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-14px_rgba(10,51,35,0.22)] sm:p-5",
              a.top,
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <dt className="flex min-w-0 items-center gap-2 text-[0.8rem] font-semibold text-[#3f4a43]">
                <span
                  aria-hidden="true"
                  className={cn("grid size-8 flex-none place-items-center rounded-lg", a.icon)}
                >
                  <Icon className="size-4" />
                </span>
                <span className="truncate">{s.label}</span>
              </dt>
            </div>
            <div>
              <dd className="text-[clamp(1.3rem,2.3vw,1.65rem)] leading-tight font-bold tracking-tight break-words text-[#142019] tabular-nums">
                {s.value}
              </dd>
              {s.hint ? (
                <dd className="mt-1 border-t border-[#E5E7EB] pt-2 text-xs text-[#66706a]">
                  {s.hint}
                </dd>
              ) : null}
            </div>
          </div>
        );
      })}
    </dl>
  );
}

/** Horizontal bars with the value written out (never colour alone). */
export function BarList({ rows }: { rows: { label: string; pct: number; text?: string }[] }) {
  return (
    <ul className="grid gap-3.5">
      {rows.map((r) => (
        <li
          key={r.label}
          className="grid grid-cols-[minmax(88px,120px)_1fr_auto] items-center gap-3 text-sm"
        >
          <span className="truncate font-medium text-[#2c3831]">{r.label}</span>
          <span className="block h-2.5 overflow-hidden rounded-full bg-[#eaeeeb]">
            <span
              className="block h-full rounded-full bg-gradient-to-r from-[#0F6A4A] to-[#21a172]"
              style={{ width: `${Math.min(100, r.pct)}%` }}
            />
          </span>
          <span className="text-right font-bold text-[#142019] tabular-nums">
            {r.text ?? `${r.pct}%`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Explains that a result came from the development mock, not a server. */
export function DevNote({ children }: { children: ReactNode }) {
  // With the live backend there is no mock to explain, so the note would only confuse.
  if (env.dataSource === "api") return null;
  return (
    <p className="border-warn/40 flex items-start gap-2 rounded-md border bg-[#fbf3e1] px-3 py-2 text-sm text-[#6b4306]">
      <FlaskConical className="mt-0.5 size-4 flex-none" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/** Multi-step progress indicator. */
export function Stepper({
  steps,
  current,
  onSelect,
}: {
  steps: string[];
  current: number;
  onSelect?: (i: number) => void;
}) {
  return (
    <ol className="grid gap-2 sm:grid-cols-3 lg:grid-cols-9" aria-label="Progress">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={s} aria-current={state === "current" ? "step" : undefined}>
            <button
              type="button"
              disabled={!onSelect || i > current}
              onClick={() => onSelect?.(i)}
              className={cn(
                "flex w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left text-xs font-semibold transition-colors",
                state === "current" && "border-ink bg-ink text-white",
                state === "done" && "border-ok/50 bg-[#e3f1ea] text-[#1d5a41] hover:bg-[#d4eadf]",
                state === "todo" && "border-line bg-surface text-muted",
              )}
            >
              <span className="grid size-5 flex-none place-items-center rounded-full border text-[0.65rem]">
                {state === "done" ? "✓" : i + 1}
              </span>
              <span className="leading-tight">{s}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Development file picker: shows the chosen file name; nothing is uploaded anywhere. */
export function FileUpload({ label, hint }: { label: string; hint?: string }) {
  const id = useId();
  const [name, setName] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor={id} className="text-ink mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <label
        htmlFor={id}
        className="border-line bg-surface hover:border-ink flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed p-4 text-center text-sm"
      >
        <Upload className="text-muted size-5" aria-hidden="true" />
        <span className="font-semibold">{name ?? "Choose a file"}</span>
        <span className="text-muted text-xs">
          {hint ?? "Development preview only: the file is not uploaded."}
        </span>
      </label>
      <input
        id={id}
        type="file"
        className="sr-only"
        onChange={(e) => setName(e.target.files?.[0]?.name ?? null)}
      />
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-ink text-accent-light grid size-9 flex-none place-items-center rounded-full text-xs font-bold",
        className,
      )}
    >
      {initials}
    </span>
  );
}

export function AuditHistory({ entries }: { entries: AuditEntry[] }) {
  return (
    <ol className="border-line relative grid gap-4 border-l pl-5">
      {entries.map((e) => (
        <li key={e.id} className="relative text-sm">
          <span
            aria-hidden="true"
            className="border-accent bg-surface absolute top-1.5 -left-[26px] size-2.5 rounded-full border-2"
          />
          <p>
            <strong>{e.actor}</strong> {e.action.toLowerCase()}{" "}
            <span className="text-ink font-medium">{e.target}</span>
          </p>
          <time className="text-muted text-xs">{e.at}</time>
        </li>
      ))}
    </ol>
  );
}

const KIND_STYLE: Record<CalendarEvent["kind"], string> = {
  holiday: "bg-[#fde8e6] text-[#9a2a1c]",
  exam: "bg-[#fef3dc] text-[#9b660b]",
  event: "bg-[#e3f4ec] text-[#177a52]",
  meeting: "bg-[#ebe8fc] text-[#4c3aa6]",
};
const KIND_DOT: Record<CalendarEvent["kind"], string> = {
  holiday: "bg-[#d9534f]",
  exam: "bg-[#e0a526]",
  event: "bg-[#187952]",
  meeting: "bg-[#7c6dd8]",
};
const KIND_LABEL: Record<CalendarEvent["kind"], string> = {
  holiday: "Holiday",
  exam: "Exam",
  event: "Event",
  meeting: "Meeting",
};
export const kindLabel = (k: CalendarEvent["kind"]) => KIND_LABEL[k];

function CalendarEmptyArt() {
  return (
    <svg viewBox="0 0 180 130" className="h-[116px] w-[160px]" fill="none" aria-hidden="true">
      <circle cx="90" cy="68" r="48" fill="#f3efe5" />
      <g stroke="#9ab0a1" strokeWidth="1.5" strokeLinecap="round" fill="#d3e0d6" fillOpacity="0.65">
        <path d="M44 92C34 80 32 68 36 56" fill="none" />
        <ellipse cx="36" cy="74" rx="6" ry="3" transform="rotate(-38 36 74)" />
        <path d="M136 90C146 78 148 66 144 54" fill="none" />
        <ellipse cx="144" cy="72" rx="6" ry="3" transform="rotate(35 144 72)" />
      </g>
      {/* Calendar sheet */}
      <g transform="translate(50 32)">
        <rect width="74" height="66" rx="10" fill="#fffdf8" stroke="#536059" strokeWidth="2" />
        <rect width="74" height="18" rx="8" fill="#dce6e0" stroke="#536059" strokeWidth="1.8" />
        <rect x="16" y="-6" width="6" height="12" rx="3" fill="#536059" />
        <rect x="52" y="-6" width="6" height="12" rx="3" fill="#536059" />
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3, 4].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={10 + c * 11.5}
              y={26 + r * 8.5}
              width="7"
              height="5"
              rx="1.5"
              fill={r === 1 && c === 2 ? "#77b394" : "#dfe5e1"}
            />
          )),
        )}
      </g>
      {/* Small clock badge */}
      <g transform="translate(106 18)">
        <circle cx="14" cy="14" r="13" fill="#fffdf8" stroke="#536059" strokeWidth="1.8" />
        <path d="M14 8V14L18 16" stroke="#536059" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      {/* Small bell badge */}
      <g transform="translate(100 76)">
        <circle cx="16" cy="16" r="14" fill="#e3f0e8" stroke="#536059" strokeWidth="1.6" />
        <path
          d="M16 9C13 9 11 11.5 11 14.5V18L9.5 20H22.5L21 18V14.5C21 11.5 19 9 16 9Z"
          fill="#fffdf8"
          stroke="#536059"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="21.5" r="1.5" fill="#536059" />
      </g>
    </svg>
  );
}

/** Month grid with event markers and a list of that month's events (keyboard-friendly). */
export function MonthCalendar({ events, initial }: { events: CalendarEvent[]; initial: string }) {
  const [ym, setYm] = useState(() => initial.slice(0, 7));
  const [yearStr, monthStr] = ym.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr) - 1;
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(year, month + 1, 0).getDate();
  const byDate = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    for (const e of events) m.set(e.date, [...(m.get(e.date) ?? []), e]);
    return m;
  }, [events]);
  const monthEvents = events
    .filter((e) => e.date.startsWith(ym))
    .sort((a, b) => a.date.localeCompare(b.date));
  const shift = (d: number) => {
    const n = new Date(year, month + d, 1);
    setYm(`${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`);
  };
  const title = first.toLocaleString("en-IN", { month: "long", year: "numeric" });
  const cardCls =
    "min-w-0 rounded-2xl border border-black/[0.08] bg-white p-4 shadow-[0_6px_24px_-16px_rgba(11,45,31,0.16)] sm:p-5";

  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <section className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-sans text-[1.05rem] font-bold text-[#142019]" aria-live="polite">
              {title}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shift(-1)}
                aria-label="Previous month"
                className="grid size-8 place-items-center rounded-lg border border-black/[0.12] bg-white text-[#1b241f] transition-colors hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => shift(1)}
                aria-label="Next month"
                className="grid size-8 place-items-center rounded-lg border border-black/[0.12] bg-white text-[#1b241f] transition-colors hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setYm(initial.slice(0, 7))}
              className="h-8 rounded-lg border border-black/[0.12] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-colors hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
            >
              Today
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5" aria-label="Event types">
            {(["holiday", "exam", "event", "meeting"] as const).map((k) => (
              <span
                key={k}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#f8faf9] px-2.5 py-1 text-[0.68rem] font-semibold text-[#4d5952]"
              >
                <span className={cn("size-2 rounded-full", KIND_DOT[k])} aria-hidden="true" />
                {KIND_LABEL[k]}
              </span>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="min-w-[460px]">
            <div
              className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[0.72rem] font-semibold text-[#66706a]"
              aria-hidden="true"
            >
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: startOffset }, (_, i) => (
                <span key={`b${i}`} className="min-h-16 sm:min-h-20" />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const date = `${ym}-${String(i + 1).padStart(2, "0")}`;
                const ev = byDate.get(date);
                const isToday = date === initial;
                return (
                  <div
                    key={date}
                    className={cn(
                      "min-h-16 rounded-xl border p-1.5 text-xs transition-colors sm:min-h-20 sm:p-2",
                      isToday
                        ? "border-[#187952] bg-[#f3faf6] ring-1 ring-[#187952]/30"
                        : ev
                          ? "border-black/[0.1] bg-[#fbfcfa]"
                          : "border-black/[0.07] bg-white hover:bg-[#f9fbfa]",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-6 items-center justify-center rounded-lg text-[0.72rem] font-semibold tabular-nums",
                        isToday ? "bg-[#187952] text-white" : "text-[#2c3831]",
                      )}
                    >
                      {i + 1}
                    </span>
                    {ev?.slice(0, 2).map((e) => (
                      <span
                        key={e.id}
                        className={cn(
                          "mt-1 flex items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[0.62rem] font-semibold",
                          KIND_STYLE[e.kind],
                        )}
                        title={e.title}
                      >
                        <span
                          className={cn("size-1.5 flex-none rounded-full", KIND_DOT[e.kind])}
                          aria-hidden="true"
                        />
                        <span className="truncate">{e.title}</span>
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className={cn(cardCls, "flex flex-col")}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-sans text-[1.05rem] font-bold text-[#142019]">
              Events in {title}
            </h2>
            <p className="text-xs text-[#6f7a73]">
              {monthEvents.length === 0
                ? "No events scheduled"
                : `${monthEvents.length} scheduled`}
            </p>
          </div>
          <span className="rounded-full bg-[#edf1ee] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#4e5b53]">
            {monthEvents.length} {monthEvents.length === 1 ? "event" : "events"}
          </span>
        </div>

        {monthEvents.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <CalendarEmptyArt />
            <p className="mt-2 font-sans text-sm font-bold text-[#142019]">
              Nothing scheduled this month
            </p>
            <p className="mt-1 max-w-[30ch] text-xs text-[#6f7a73]">
              No exams, holidays, or meetings have been added for {title}.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-black/[0.06]">
            {monthEvents.map((e) => (
              <li key={e.id} className="flex items-start gap-3 py-3 text-sm">
                <span className="flex w-11 flex-none flex-col rounded-xl border border-black/[0.09] bg-[#f8faf9] py-1.5 text-center text-base leading-tight font-bold text-[#142019] tabular-nums">
                  {Number(e.date.slice(8))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[#142019]">{e.title}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#66706a]">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.64rem] font-semibold",
                        KIND_STYLE[e.kind],
                      )}
                    >
                      <span
                        className={cn("size-1.5 rounded-full", KIND_DOT[e.kind])}
                        aria-hidden="true"
                      />
                      {kindLabel(e.kind)}
                    </span>
                    <span className="capitalize">· {e.audience}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** Warns before the tab is closed or reloaded while there are unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
}

/** Focus the first element matching `selector` when `deps` change (e.g. after a validation error). */
export function useFocusOnError(selector: string, trigger: unknown) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.querySelector<HTMLElement>(selector)?.focus();
  }, [selector, trigger]);
}
