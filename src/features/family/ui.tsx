"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** Shared crisp white SaaS card surface matching the School Administration redesign. */
export const PARENT_CARD =
  "rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_4px_20px_-14px_rgba(10,51,35,0.16)]";

export const PARENT_CARD_INTERACTIVE = cn(
  PARENT_CARD,
  "transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F6A4A]/40 hover:shadow-[0_12px_26px_-14px_rgba(10,51,35,0.22)]",
);

export const PARENT_PRIMARY_BTN =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0F6A4A] px-4 text-sm font-semibold text-white shadow-[0_6px_16px_-8px_rgba(15,106,74,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1B5E42] hover:shadow-[0_10px_22px_-8px_rgba(15,106,74,0.65)] active:translate-y-0 disabled:pointer-events-none disabled:opacity-50";

export const PARENT_OUTLINE_BTN =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F6A4A] hover:bg-[#0F6A4A] hover:text-white hover:shadow-[0_8px_18px_-8px_rgba(15,106,74,0.5)] active:translate-y-0 disabled:pointer-events-none disabled:opacity-50";

/** Clean "Back to Dashboard" navigation pill rendered above subpage headings. */
export function ParentBackLink({
  href = "/parent",
  label = "Back to Dashboard",
}: {
  href?: string;
  label?: string;
}) {
  return (
    <div className="no-print mb-3">
      <Link
        href={href}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#3f4a43] shadow-[0_1px_2px_rgba(10,51,35,0.04)] transition-colors hover:border-[#0F6A4A]/40 hover:bg-[#f1f7f4] hover:text-[#0A3323]"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        {label}
      </Link>
    </div>
  );
}

/** 4-column executive KPI card matching the school dashboard design system. */
export function ParentKpiCard({
  icon: Icon,
  iconTone,
  label,
  badge,
  badgeTone,
  value,
  hint,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconTone: string;
  label: string;
  badge: string;
  badgeTone: string;
  value: string;
  hint: string;
  href?: string;
}) {
  const inner = (
    <div
      className={cn(
        "flex h-full min-w-0 flex-col justify-between gap-2.5 p-4 sm:p-5",
        href ? PARENT_CARD_INTERACTIVE : PARENT_CARD,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-[0.8rem] font-semibold text-[#3f4a43]">
          <span className={cn("grid size-8 flex-none place-items-center rounded-lg", iconTone)}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate">{label}</span>
        </span>
        <span
          className={cn(
            "flex-none rounded-full px-2 py-0.5 text-[0.65rem] font-bold whitespace-nowrap",
            badgeTone,
          )}
        >
          {badge}
        </span>
      </div>
      <div>
        <p className="text-[clamp(1.2rem,2.1vw,1.5rem)] leading-tight font-bold tracking-tight break-words text-[#142019] tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs text-[#6b7670]">{hint}</p>
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6A4A] rounded-xl">
      {inner}
    </Link>
  ) : (
    inner
  );
}

/** Segmented color bar + dot legend matching OwnerDashboard's attendance breakdown. */
export function ParentSplitBar({ rows }: { rows: [string, number, string][] }) {
  const total = rows.reduce((n, r) => n + r[1], 0);
  return (
    <div className="grid gap-3.5">
      <div
        className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-[#eaeeeb]"
        role="img"
        aria-label={rows.map(([l, n]) => `${l} ${n}`).join(", ")}
      >
        {total === 0
          ? rows.map(([l, , c]) => <span key={l} className={cn(c, "flex-1 opacity-75")} />)
          : rows.map(([l, n, c]) =>
              n > 0 ? (
                <span key={l} className={c} style={{ width: `${(n / total) * 100}%` }} />
              ) : null,
            )}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {rows.map(([l, n, c]) => (
          <li key={l} className="min-w-0">
            <span className="flex items-center gap-1.5 text-[0.72rem] text-[#66706a]">
              <span className={cn("size-2 flex-none rounded-full", c)} aria-hidden="true" />
              <span className="truncate">{l}</span>
            </span>
            <strong className="mt-1 block text-base font-bold text-[#142019] tabular-nums">
              {n}
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Consistent header block for non-ChildPage parent screens. */
export function ParentSectionHeader({
  title,
  description,
  backHref = "/parent",
  backLabel = "Back to Dashboard",
  actions,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <ParentBackLink href={backHref} label={backLabel} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-sans text-[clamp(1.6rem,3vw,1.9rem)] leading-tight font-bold tracking-tight text-[#142019]">
            {title}
          </h1>
          {description ? <p className="mt-1 max-w-[64ch] text-sm text-[#66706a]">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
