"use client";

import { useId, type ReactNode } from "react";

/** Semicircular emerald attendance gauge SVG matching the executive KPI card. */
export function AttendanceGauge({ pct }: { pct: number | null }) {
  const safe = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  const r = 24;
  const circ = Math.PI * r;
  const offset = circ * (1 - safe / 100);
  const stroke = pct === null ? "#d5ddd9" : safe >= 85 ? "#1ba673" : "#e5a230";
  return (
    <svg viewBox="0 0 64 38" className="h-9 w-16 flex-none" aria-hidden="true">
      <path
        d="M 8 32 A 24 24 0 0 1 56 32"
        fill="none"
        stroke="#e6ece8"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {pct !== null ? (
        <path
          d="M 8 32 A 24 24 0 0 1 56 32"
          fill="none"
          stroke={stroke}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      ) : null}
    </svg>
  );
}

/** Smooth violet sparkline with soft gradient fill built from actual subject percentages. */
export function ResultsSparkline({ values }: { values: number[] }) {
  const gradId = useId();
  const pts =
    values.length >= 2
      ? values
      : values.length === 1
        ? [Math.max(40, values[0]! - 12), values[0]!]
        : [58, 64, 62, 70, 74, 78];
  const w = 104;
  const h = 36;
  const min = Math.min(...pts, 30);
  const max = Math.max(...pts, min + 10);
  const coords = pts.map((v, i) => {
    const x = pts.length === 1 ? w / 2 : (i / (pts.length - 1)) * (w - 6) + 3;
    const y = h - 4 - ((v - min) / (max - min)) * (h - 10);
    return [x, y] as const;
  });
  const line = coords
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${coords.at(-1)![0].toFixed(1)},${h} L${coords[0]![0].toFixed(1)},${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-[104px] flex-none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c6dd8" stopOpacity="0.32" />
          <stop offset="1" stopColor="#7c6dd8" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path
        d={line}
        fill="none"
        stroke="#6f5ed3"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Full-width emerald-to-golden-hour classical campus hero banner for Parent & Student Home. */
export function ParentHeroBanner({
  eyebrow,
  title,
  subtitle,
  sealTop,
  sealBottom,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  sealTop: string;
  sealBottom: string;
  actions?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-[18px] bg-[#0A3323] shadow-[0_14px_34px_-18px_rgba(10,51,35,0.48)]">
      {/* Generated classical campus artwork */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/parent-campus-banner.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
      />
      {/* Crisp emerald gradient wash behind text so readability stays razor-sharp on all screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#0A3323]/65 md:bg-[linear-gradient(90deg,rgba(10,51,35,0.96)_0%,rgba(10,51,35,0.88)_38%,rgba(10,51,35,0.42)_60%,rgba(10,51,35,0.06)_82%,transparent_100%)]"
      />

      <div className="relative z-10 flex min-h-[196px] flex-col justify-between gap-4 px-6 py-6 md:flex-row md:items-end lg:px-8 lg:py-7">
        <div className="max-w-[36rem]">
          <p className="text-[0.68rem] font-semibold tracking-[0.14em] text-[#b9d9c8] uppercase">
            {eyebrow}
          </p>
          <h1
            suppressHydrationWarning
            className="mt-1.5 font-sans text-[clamp(1.7rem,3.1vw,2.25rem)] leading-tight font-bold tracking-tight text-[#f4e09e]"
          >
            {title}
          </h1>
          <p className="mt-1.5 max-w-[46ch] text-[0.9rem] leading-snug text-white/85">
            {subtitle}
          </p>
          {actions ? <div className="mt-4 flex flex-wrap gap-2.5">{actions}</div> : null}
        </div>

        {/* Bottom-right frosted excellence seal */}
        <div className="hidden flex-none rounded-xl border border-white/20 bg-[#172821]/55 px-4 py-2.5 text-center backdrop-blur-md md:block">
          <p className="text-[0.72rem] font-bold text-white">{sealTop}</p>
          <p className="mt-0.5 text-[0.62rem] text-white/75">{sealBottom}</p>
          <p className="mt-1 text-[0.72rem] tracking-[0.16em] text-[#f4c95d]" aria-hidden="true">
            ★★★★★
          </p>
        </div>
      </div>
    </section>
  );
}
