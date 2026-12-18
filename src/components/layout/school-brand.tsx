"use client";

import Image from "next/image";
import { useEffect } from "react";
import { env } from "@/config/env";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";

export interface SchoolIdentity {
  name: string;
  logo: string | null;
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

/** The round school logo, or the first letter of the school's name. */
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
      className="bg-deep-green text-accent-light inline-flex flex-none items-center justify-center rounded-md font-bold"
    >
      {school.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Top of the sidebar for a school: its logo and name, with ZAQSA School shown as the platform. */
export function SchoolSidebarBrand({ school }: { school: SchoolIdentity }) {
  return (
    <div className="mb-5 px-1">
      <div className="flex items-center gap-3">
        <SchoolMark school={school} size={52} />
        <p className="text-sm leading-tight font-bold text-white">{school.name}</p>
      </div>
      <div className="mt-4 grid gap-1">
        <span className="text-on-dark text-[0.68rem] tracking-wide whitespace-nowrap uppercase">
          Powered by
        </span>
        <Image
          src="/brand/logo-light.png"
          alt="ZAQSA School"
          width={600}
          height={198}
          className="h-10 w-auto"
        />
      </div>
    </div>
  );
}
