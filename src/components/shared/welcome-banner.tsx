import type { ReactNode } from "react";

/** Wide executive welcome banner shared across School, Teacher, Platform, Parent & Student dashboards. */
export function WelcomeBanner({
  title,
  subtitle,
  badge = "Academic Excellence",
  actions,
  eyebrow,
}: {
  title: string;
  subtitle: string;
  /** A small line above the greeting, usually today's date. */
  eyebrow?: string;
  badge?: string;
  actions?: ReactNode;
}) {
  return (
    <section className="relative mb-5 overflow-hidden rounded-[18px] bg-[#0A3323] shadow-[0_14px_34px_-18px_rgba(10,51,35,0.48)]">
      {/* Classical golden-hour campus illustration */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/parent-campus-banner.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
      />
      {/* Crisp emerald gradient wash behind text so contrast stays razor-sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#0A3323]/65 md:bg-[linear-gradient(90deg,rgba(10,51,35,0.96)_0%,rgba(10,51,35,0.88)_38%,rgba(10,51,35,0.42)_60%,rgba(10,51,35,0.06)_82%,transparent_100%)]"
      />
      <div className="relative z-10 flex min-h-[184px] flex-col justify-between gap-4 px-6 py-6 md:flex-row md:items-end lg:px-8 lg:py-7">
        <div className="max-w-[38rem]">
          {eyebrow ? (
            <p className="text-[0.68rem] font-semibold tracking-[0.14em] text-[#b9d9c8] uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1
            suppressHydrationWarning
            className="mt-1.5 font-sans text-[clamp(1.65rem,3vw,2.2rem)] leading-tight font-bold tracking-tight text-[#f4e09e]"
          >
            {title}
          </h1>
          <p className="mt-1.5 max-w-[48ch] text-[0.9rem] leading-snug text-white/85">
            {subtitle}
          </p>
          {actions ? <div className="mt-4 flex flex-wrap gap-2.5">{actions}</div> : null}
        </div>

        {/* Bottom-right frosted excellence seal */}
        <div className="hidden flex-none rounded-xl border border-white/20 bg-[#172821]/55 px-4 py-2.5 text-center backdrop-blur-md md:block">
          <p className="text-[0.72rem] font-bold text-white">{badge}</p>
          <p className="mt-0.5 text-[0.62rem] text-white/75">Verified Portal</p>
          <p className="mt-1 text-[0.72rem] tracking-[0.16em] text-[#f4c95d]" aria-hidden="true">
            ★★★★★
          </p>
        </div>
      </div>
    </section>
  );
}

/** "Good morning", "Good afternoon" or "Good evening" for the hour of the day. */
export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
