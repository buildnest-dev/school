"use client";

import { useId } from "react";
import Image from "next/image";
import { useEffect, type CSSProperties } from "react";
import { env } from "@/config/env";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { useSession } from "@/hooks/use-session";

export interface SchoolIdentity {
  name: string;
  logo: string | null;
  brandColor?: string | null;
  banner?: { v: string; focus: "left" | "center" | "right" } | null;
}

const FOCUS = { left: "object-left", center: "object-center", right: "object-right" } as const;

/**
 * The photo behind a dashboard welcome banner: the school's own when it has uploaded one,
 * otherwise the built-in campus picture. It always covers the banner (cropped, never stretched);
 * the school chooses which side stays in view.
 */
export function BannerPhoto() {
  const school = useSchoolIdentity(!!useSession().user?.tenantName);
  const own = school?.banner;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={own ? `${env.apiBaseUrl}/school/banner?v=${own.v}` : "/brand/parent-campus-banner.jpg"}
      alt=""
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${own ? FOCUS[own.focus] : "object-right"}`}
    />
  );
}

/**
 * CSS custom properties that repaint the sidebar, active menu item and main buttons in the
 * school's own colour. Nothing for an unset or malformed colour, so the ZAQSA green stays.
 */
export function brandStyle(color: string | null | undefined): CSSProperties | undefined {
  if (!color || !/^#[0-9a-fA-F]{6}$/.test(color)) return undefined;
  return {
    "--brand": color,
    "--brand-2": `color-mix(in oklab, ${color} 82%, white)`,
    "--brand-deep": `color-mix(in oklab, ${color} 30%, #04140d)`,
    "--color-accent": `color-mix(in oklab, ${color} 78%, black)`,
    "--color-accent-ink": `color-mix(in oklab, ${color} 62%, black)`,
  } as CSSProperties;
}

/** The signed-in school's name and logo (nothing for the ZAQSA team, which has no school). */
export function useSchoolIdentity(enabled: boolean) {
  const live = enabled && env.dataSource === "api";
  const d = useAsync<SchoolIdentity | null>(
    () => (live ? apiRequest<SchoolIdentity>("/school/branding") : Promise.resolve(null)),
    [live],
  );
  return d.data ?? null;
}

/** Shows the school's logo as the page icon of the tab while a school's dashboard is open. */
export function SchoolFavicon({ logo, path }: { logo: string | null | undefined; path: string }) {
  useEffect(() => {
    if (!logo) return;
    const old = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
    old.forEach((l) => l.remove());
    const link = document.createElement("link");
    link.rel = "icon";
    link.href = logo;
    link.dataset.school = "1";
    document.head.appendChild(link);
    return () => {
      link.remove();
      old.forEach((l) => document.head.appendChild(l));
    };
  }, [logo, path]);
  return null;
}

/** The round/square school logo, or the first letter of the school's name. */
export function SchoolMark({ school, size = 28 }: { school: SchoolIdentity; size?: number }) {
  return school.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={school.logo}
      alt=""
      style={{ width: size, height: size }}
      className="flex-none rounded-md bg-white object-contain"
    />
  ) : (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size / 2 }}
      className="inline-flex flex-none items-center justify-center rounded-md bg-[#12452f] font-bold text-[#e8c673]"
    >
      {school.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Ornate golden crest shield with laurel leaves when no custom logo is uploaded. */
function SchoolCrest({ letter }: { letter: string }) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 96 86" className="size-[68px]" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3d98c" />
          <stop offset="0.5" stopColor="#d4a648" />
          <stop offset="1" stopColor="#a87924" />
        </linearGradient>
      </defs>
      {/* Left laurel wreath */}
      <g stroke={`url(#${gradId})`} strokeWidth="1.8" strokeLinecap="round" fill={`url(#${gradId})`} fillOpacity="0.22">
        <path d="M22 66C14 56 12 40 19 26" fill="none" />
        <ellipse cx="14" cy="54" rx="4.5" ry="2.2" transform="rotate(-35 14 54)" />
        <ellipse cx="12" cy="43" rx="4.5" ry="2.2" transform="rotate(-12 12 43)" />
        <ellipse cx="14" cy="32" rx="4.5" ry="2.2" transform="rotate(14 14 32)" />
        <ellipse cx="21" cy="63" rx="4.5" ry="2.2" transform="rotate(-55 21 63)" />
      </g>
      {/* Right laurel wreath */}
      <g stroke={`url(#${gradId})`} strokeWidth="1.8" strokeLinecap="round" fill={`url(#${gradId})`} fillOpacity="0.22">
        <path d="M74 66C82 56 84 40 77 26" fill="none" />
        <ellipse cx="82" cy="54" rx="4.5" ry="2.2" transform="rotate(35 82 54)" />
        <ellipse cx="84" cy="43" rx="4.5" ry="2.2" transform="rotate(12 84 43)" />
        <ellipse cx="82" cy="32" rx="4.5" ry="2.2" transform="rotate(-14 82 32)" />
        <ellipse cx="75" cy="63" rx="4.5" ry="2.2" transform="rotate(55 75 63)" />
      </g>
      {/* Center shield */}
      <path
        d="M48 12L70 20V43C70 57 60 67 48 73C36 67 26 57 26 43V20L48 12Z"
        fill="#0d3524"
        stroke={`url(#${gradId})`}
        strokeWidth="2.8"
      />
      <path
        d="M48 18L64 24V42C64 53 56 61 48 66C40 61 32 53 32 42V24L48 18Z"
        stroke="#f3d98c"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      <text
        x="48"
        y="50"
        textAnchor="middle"
        fill="#f3d98c"
        fontSize="30"
        fontWeight="700"
        fontFamily="Georgia, serif"
      >
        {letter}
      </text>
      {/* Bottom ribbon */}
      <path d="M31 74C38 78 58 78 65 74" stroke={`url(#${gradId})`} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Top of the sidebar for a school: centered golden crest, name, subtitle and Powered by ZAQSA pill. */
export function SchoolSidebarBrand({
  school,
  subtitle = "School Administration",
}: {
  school: SchoolIdentity;
  subtitle?: string;
}) {
  const initial = school.name.trim().charAt(0).toUpperCase() || "S";
  return (
    <div className="mb-4 flex flex-col items-center px-2 pt-1 text-center">
      {school.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={school.logo}
          alt=""
          className="size-16 rounded-2xl bg-white object-contain p-1.5 shadow-lg ring-2 ring-[#d4a648]/40"
        />
      ) : (
        <SchoolCrest letter={initial} />
      )}
      <p className="mt-2.5 text-[1rem] leading-tight font-bold tracking-tight text-white">
        {school.name.replace(/\s*\(fictional\)\s*/i, "")}
      </p>
      <p className="mt-0.5 text-[0.62rem] font-semibold tracking-[0.14em] text-white/55 uppercase">
        {subtitle}
      </p>
      <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#d4a648]/35 bg-[#123d2b]/70 px-3 py-1">
        <span className="text-[0.55rem] font-semibold tracking-[0.14em] text-[#f3d98c]/85 uppercase">
          Powered by
        </span>
        <Image
          src="/brand/logo-light.png"
          alt="ZAQSA School"
          width={600}
          height={198}
          className="h-3 w-auto"
        />
      </div>
    </div>
  );
}
