"use client";

import { useData } from "./use-data";

export interface Brand {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  udiseCode: string | null;
  brandColor?: string | null;
  banner?: { v: string; focus: "left" | "center" | "right" } | null;
  logo: string | null;
  principalSign: string | null;
  templates: Record<string, string | null>;
}

const SAMPLE: Brand = {
  name: "Sample School",
  address: null,
  phone: null,
  email: null,
  udiseCode: null,
  logo: null,
  principalSign: null,
  templates: {},
};

/** The school's name, address, logo and uploaded certificate designs. */
export function useBrand() {
  const d = useData<Brand>("/school/branding", SAMPLE);
  return { brand: d.data ?? SAMPLE, ready: Boolean(d.data), reload: d.reload };
}

/** Round badge with the logo, or the first letter of the school's name when there is none. */
export function LogoMark({ brand, size = 64 }: { brand: Brand; size?: number }) {
  return brand.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={brand.logo}
      alt={`${brand.name} logo`}
      style={{ width: size, height: size }}
      className="object-contain"
    />
  ) : (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size / 2 }}
      className="bg-ink font-display inline-flex items-center justify-center rounded-full text-white"
    >
      {brand.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Letterhead printed at the top of every bill, report card and certificate. */
export function Letterhead({
  brand,
  title,
  subtitle,
}: {
  brand: Brand;
  title?: string;
  subtitle?: string;
}) {
  const lines = [brand.address, [brand.phone, brand.email].filter(Boolean).join(" · ")].filter(
    Boolean,
  );
  return (
    <header className="border-ink border-b-2 pb-3">
      <div className="flex items-center gap-4">
        <LogoMark brand={brand} />
        <div className="min-w-0 flex-1 text-center">
          <h2 className="text-ink font-display text-2xl leading-tight font-bold tracking-wide uppercase">
            {brand.name}
          </h2>
          {lines.map((l) => (
            <p key={l} className="text-muted text-xs">
              {l}
            </p>
          ))}
          {brand.udiseCode ? <p className="text-muted text-xs">UDISE+ {brand.udiseCode}</p> : null}
        </div>
        <span aria-hidden="true" className="w-16 shrink-0" />
      </div>
      {title ? (
        <div className="mt-3 text-center">
          <p className="text-ink inline-block rounded border px-4 py-1 text-sm font-bold tracking-[0.2em] uppercase">
            {title}
          </p>
          {subtitle ? <p className="text-muted mt-1 text-xs">{subtitle}</p> : null}
        </div>
      ) : null}
    </header>
  );
}
