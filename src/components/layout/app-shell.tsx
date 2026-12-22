"use client";

import { AppBanner } from "@/components/app/app-banner";
import { NotificationBell } from "@/components/app/notification-bell";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, FlaskConical, LifeBuoy, LogOut, Menu, Search, Settings, X } from "@/components/ui/icons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/shared/blocks";
import { isDemoHost } from "@/config/demo";
import { screenOn } from "@/config/features";
import {
  AREA_ROOT,
  ROLE_LABEL,
  NO_BACKEND_YET,
  SCREENS,
  canAccess,
  screenHref,
  screensFor,
  type ScreenDef,
} from "@/config/screens";
import { useServices } from "@/hooks/use-services";
import { env } from "@/config/env";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import type { Area, Role } from "@/types";
import { BrandLogo } from "./brand-logo";
import { SchoolFavicon, SchoolMark, SchoolSidebarBrand, useSchoolIdentity } from "./school-brand";
import { NAV_ICONS } from "./nav-icons";

/** How far the side menu was scrolled, kept while moving between pages. */
let menuScroll = 0;

const AREA_LABEL: Record<Area, string> = {
  platform: "Platform administration",
  school: "School administration",
  teacher: "Teacher workspace",
  parent: "Parent portal",
  student: "Student portal",
};

function useNav(area: Area, role: Role | undefined, off: string[] | undefined) {
  return useMemo(() => {
    const items = screensFor(area).filter(
      (s) =>
        s.nav &&
        role !== undefined &&
        canAccess(role, s) &&
        screenOn(s.id, off) &&
        // A screen that is not built yet is not offered in the menu of the live app.
        !(env.dataSource === "api" && s.status === "planned") &&
        !(env.dataSource === "api" && NO_BACKEND_YET.has(s.id) && !isDemoHost()),
    );
    const groups = new Map<string, ScreenDef[]>();
    for (const s of items.sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0))) {
      const g = s.nav?.group ?? "";
      groups.set(g, [...(groups.get(g) ?? []), s]);
    }
    return { items, groups: [...groups.entries()] };
  }, [area, role, off]);
}

const covers = (pathname: string, s: ScreenDef) => {
  const href = screenHref(s);
  if (s.path === "") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
};

/** Only the closest menu item lights up: on "fees/structure", not on "fees" as well. */
function isActive(pathname: string, s: ScreenDef) {
  if (!covers(pathname, s)) return false;
  const length = screenHref(s).length;
  return !SCREENS.some(
    (o) => o.area === s.area && o.nav && screenHref(o).length > length && covers(pathname, o),
  );
}

function Breadcrumbs({ area, pathname, role }: { area: Area; pathname: string; role?: Role }) {
  const rest = pathname.slice(AREA_ROOT[area].length).split("/").filter(Boolean);
  const crumbs: { label: string; href: string }[] = [{ label: "Home", href: AREA_ROOT[area] }];
  let acc = "";
  for (const seg of rest) {
    acc += `/${seg}`;
    const s = SCREENS.find((x) => x.area === area && screenHref(x) === `${AREA_ROOT[area]}${acc}`);
    crumbs.push({ label: s?.title ?? decodeURIComponent(seg), href: `${AREA_ROOT[area]}${acc}` });
  }
  if (crumbs.length < 2)
    return (
      <span className="text-muted text-sm">
        {area === "school" && role ? `${ROLE_LABEL[role]} workspace` : AREA_LABEL[area]}
      </span>
    );
  return (
    <nav aria-label="Breadcrumb" className="text-sm">
      <ol className="text-muted flex flex-wrap items-center gap-1.5">
        {crumbs.map((c, i) => (
          <li key={c.href} className="flex items-center gap-1.5">
            {i > 0 ? <span aria-hidden="true">/</span> : null}
            {i === crumbs.length - 1 ? (
              <span aria-current="page" className="text-ink font-semibold">
                {c.label}
              </span>
            ) : (
              <Link href={c.href} className="hover:text-ink underline-offset-4 hover:underline">
                {c.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function NavList({
  groups,
  pathname,
  onNavigate,
  large,
}: {
  groups: [string, ScreenDef[]][];
  pathname: string;
  onNavigate?: () => void;
  large?: boolean;
}) {
  return (
    <div className="grid gap-4">
      {groups.map(([group, items]) => (
        <div key={group}>
          {group ? (
            <p className="mb-1.5 px-3 text-[0.64rem] font-bold tracking-[0.12em] text-white/45 uppercase">
              {group}
            </p>
          ) : null}
          <ul className="grid gap-1">
            {items.map((s) => {
              const Icon = NAV_ICONS[s.nav?.icon ?? "layout"] ?? NAV_ICONS.layout!;
              const active = isActive(pathname, s);
              return (
                <li key={s.id}>
                  <Link
                    href={screenHref(s)}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group/nav flex scroll-mb-40 items-center gap-3 rounded-xl px-3 py-2 text-white/75 transition-[background-color,color] duration-150 hover:bg-white/[0.08] hover:text-white",
                      large ? "min-h-11 text-[0.95rem]" : "min-h-10 text-[0.86rem]",
                      active &&
                        "bg-gradient-to-r from-[#21a172] to-[#2eb583] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(33,161,114,0.65)] hover:from-[#21a172] hover:to-[#2eb583]",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-[17px] flex-none transition-colors",
                        active ? "text-white" : "text-white/60 group-hover/nav:text-white/90",
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate leading-tight">{s.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * The phone menu: a search box on top, and groups that fold shut so a long list of pages never has
 * to be scrolled through. The group you are in stays open.
 */
function MobileMenu({
  groups,
  pathname,
  onNavigate,
  large = true,
}: {
  groups: [string, ScreenDef[]][];
  pathname: string;
  onNavigate?: () => void;
  large?: boolean;
}) {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  // Overview (the dashboard) first, then the rest in their usual order.
  const ordered = [...groups].sort(
    (a, b) =>
      Number(b[0] === "Overview" || b[0] === "Main") -
      Number(a[0] === "Overview" || a[0] === "Main"),
  );
  const hits = term
    ? groups.flatMap(([, items]) =>
        items.filter((s) => `${s.title} ${s.description}`.toLowerCase().includes(term)),
      )
    : [];
  return (
    <div className="grid gap-3">
      <label className="relative block">
        <span className="sr-only">Search pages, tools, reports</span>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-white/45"
          aria-hidden="true"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search pages, tools, reports..."
          className="min-h-9 w-full rounded-xl border border-white/10 bg-white/[0.07] pr-11 pl-9 text-xs text-white placeholder:text-white/45 focus:border-[#2eb583]/60 focus:bg-white/[0.1] focus:outline-none"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-md border border-white/15 bg-black/20 px-1.5 py-0.5 text-[0.6rem] font-semibold text-white/50"
        >
          ⌘K
        </span>
      </label>
      {term ? (
        hits.length ? (
          <NavList
            groups={[["Results", hits]]}
            pathname={pathname}
            onNavigate={onNavigate}
            large={large}
          />
        ) : (
          <p className="px-3 text-xs text-white/60">Nothing matches “{q}”.</p>
        )
      ) : (
        <div className="grid gap-3">
          {ordered.map(([group, items], idx) => (
            <details
              key={group}
              open={idx === 0 || items.some((s) => isActive(pathname, s))}
              className="group/g"
            >
              <summary className="mb-1 flex min-h-7 cursor-pointer list-none items-center justify-between gap-2 px-3 text-[0.64rem] font-bold tracking-[0.12em] text-white/45 uppercase hover:text-white/75 [&::-webkit-details-marker]:hidden">
                <span>{group || "Menu"}</span>
                <ChevronDown
                  className="size-3.5 transition-transform group-open/g:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <NavList
                groups={[["", items]]}
                pathname={pathname}
                onNavigate={onNavigate}
                large={large}
              />
            </details>
          ))}
        </div>
      )}
    </div>
  );
}

/** Application shell: sidebar (desktop), drawer + bottom bar (mobile), breadcrumbs and a dev-data banner. */
export function AppShell({ area, children }: { area: Area; children: ReactNode }) {
  const { user, signOut } = useSession();
  const services = useServices();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const nav = useNav(area, user?.role, user?.disabledFeatures);
  const asideRef = useRef<HTMLElement>(null);
  const signedIn = !!user;
  const school = useSchoolIdentity(!!user?.tenantName);
  const schoolIdentity = user?.tenantName && school ? { ...school, name: user.tenantName } : null;
  // The menu is drawn again on every page, so it would jump back to the top. Keep where it was
  // scrolled, and make sure the page you are on is in view.
  useLayoutEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    el.scrollTop = menuScroll;
    el.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
    menuScroll = el.scrollTop;
  }, [signedIn, pathname, school]);
  if (!user) return null;

  const comfortable = area === "teacher" || area === "parent" || area === "student";
  const SCHOOL_TABS: [string, string][] = [
    ["school-home", "Home"],
    ["school-approvals", "Approvals"],
    ["school-attendance", "Attendance"],
    ["school-students", "Students"],
  ];
  const schoolTabs =
    area === "school"
      ? SCHOOL_TABS.flatMap(([id, label]) => {
          const hit = nav.items.find((s) => s.id === id);
          return hit ? [{ s: hit, label }] : [];
        })
      : [];
  const bottom =
    area === "school"
      ? schoolTabs.length >= 2
        ? schoolTabs.map((t) => t.s)
        : []
      : nav.items.filter((s) => s.nav?.group === nav.groups[0]?.[0]).slice(0, 5);
  const tabLabel = (s: ScreenDef) =>
    schoolTabs.find((t) => t.s.id === s.id)?.label ?? s.nav?.short ?? s.title.split(" ")[0];
  const withBar = bottom.length > 0;

  const userCard = (
    <div className="sticky -bottom-5 z-10 -mx-3.5 mt-auto -mb-5 border-t border-white/10 bg-[#072116]/95 px-3.5 pt-3 pb-4 backdrop-blur">
      <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] p-2.5">
        <Avatar name={user.name} className="size-9 bg-[#e6ebe8] text-[#0f3a29] font-bold" />
        <div className="min-w-0 flex-1 text-xs leading-tight">
          <p className="truncate font-semibold text-white">{user.name}</p>
          <p className="truncate text-[0.68rem] text-white/60">{ROLE_LABEL[user.role]}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[0.62rem] font-medium text-[#3cd096]">
            <span className="size-1.5 rounded-full bg-[#3cd096]" aria-hidden="true" /> Active
          </p>
        </div>
        <div className="flex items-center gap-1">
          {area === "school" ? (
            <Link
              href="/school/settings"
              aria-label="Settings"
              className="grid size-7 place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Settings className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
          <button
            type="button"
            aria-label="Sign out"
            onClick={() => {
              signOut();
              router.push("/sign-in");
            }}
            className="grid size-7 place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      {env.dataSource === "mock" ? (
        <Link
          href="/sign-in"
          className="mt-2 flex min-h-8 items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-2 text-[0.7rem] text-white/75 hover:bg-white/10 hover:text-white"
        >
          <FlaskConical className="size-3.5" aria-hidden="true" /> Switch dev role
        </Link>
      ) : null}
    </div>
  );

  const todayHeaderDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="app-shell bg-page min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      <SchoolFavicon logo={schoolIdentity?.logo} path={pathname} />
      <a
        href="#app-main"
        className="bg-ink fixed top-[-60px] left-4 z-[100] rounded-sm px-4 py-2.5 text-white focus:top-3"
      >
        Skip to main content
      </a>

      <aside
        ref={asideRef}
        onScroll={(e) => {
          menuScroll = e.currentTarget.scrollTop;
        }}
        className="on-dark bg-sidebar sticky top-0 hidden h-screen flex-col overflow-y-auto px-3.5 py-5 lg:flex"
        aria-label={`${AREA_LABEL[area]} navigation`}
      >
        {schoolIdentity ? (
          <SchoolSidebarBrand school={schoolIdentity} />
        ) : (
          <div className="mb-4 px-1">
            <BrandLogo onDark className="mb-1" />
            <p className="text-gold text-xs font-semibold tracking-wide">{AREA_LABEL[area]}</p>
          </div>
        )}
        <nav aria-label="Main" className="pb-5">
          <MobileMenu groups={nav.groups} pathname={pathname} large={comfortable} />
        </nav>
        {userCard}
      </aside>

      <div className="min-w-0">
        {services.mode === "mock" ? (
          <div className="border-warn/30 flex items-center gap-2 border-b bg-[#fbf3e1] px-4 py-1.5 text-xs text-[#6b4306]">
            <FlaskConical className="size-3.5 flex-none" aria-hidden="true" />
            <span>
              <strong>Development mock data.</strong> Nothing here is stored on a server and nobody
              is notified.
            </span>
          </div>
        ) : null}

        <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-3 border-b border-black/[0.06] bg-white/95 px-4 backdrop-blur lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <Dialog.Root open={open} onOpenChange={setOpen}>
              <Dialog.Trigger
                className="border-line text-ink grid size-10 flex-none place-items-center rounded-xl border lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="bg-ink/50 fixed inset-0 z-50 lg:hidden" />
                <Dialog.Content
                  aria-describedby={undefined}
                  className="on-dark bg-sidebar fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[88vw] flex-col overflow-y-auto px-3.5 py-5 lg:hidden"
                >
                  <Dialog.Title className="sr-only">Menu</Dialog.Title>
                  <div className="mb-4 flex items-start justify-between">
                    {schoolIdentity ? (
                      <SchoolSidebarBrand school={schoolIdentity} />
                    ) : (
                      <BrandLogo onDark />
                    )}
                    <Dialog.Close
                      className="grid size-9 flex-none place-items-center rounded-lg text-white hover:bg-white/10"
                      aria-label="Close menu"
                    >
                      <X className="size-5" aria-hidden="true" />
                    </Dialog.Close>
                  </div>
                  <nav aria-label="Main" className="pb-5">
                    <MobileMenu
                      groups={nav.groups}
                      pathname={pathname}
                      onNavigate={() => setOpen(false)}
                    />
                  </nav>
                  {userCard}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5 text-[0.95rem]">
                <Breadcrumbs area={area} pathname={pathname} role={user.role} />
              </div>
              <p className="text-muted hidden truncate text-[0.72rem] sm:block">
                {todayHeaderDate}
              </p>
            </div>
          </div>

          <AppBanner compact />

          <div className="ml-auto flex items-center gap-2 text-sm">
            <NotificationBell userId={user.id} role={user.role} />
            <Link
              href="/info/help"
              aria-label="Help centre"
              className="hidden size-9 place-items-center rounded-xl border border-black/[0.08] bg-white text-[#4f5953] transition-colors hover:bg-black/[0.04] sm:grid"
            >
              <LifeBuoy className="size-4" aria-hidden="true" />
            </Link>
            <span className="hidden items-center gap-2 rounded-xl border border-black/[0.08] bg-white py-1.5 pr-3 pl-2 text-xs font-semibold text-[#1b241f] sm:inline-flex">
              {schoolIdentity ? <SchoolMark school={schoolIdentity} size={20} /> : null}
              <span className="max-w-[140px] truncate">
                {(user.tenantName ?? "Platform").replace(/\s*\(fictional\)\s*/i, "")}
              </span>
              <ChevronDown className="size-3.5 text-[#7b847e]" aria-hidden="true" />
            </span>
            <span className="hidden items-center gap-2 pl-1 sm:flex">
              <Avatar name={user.name} className="size-9 bg-[#e6ebe8] font-bold text-[#143d2c]" />
              <span className="hidden leading-tight 2xl:block">
                <span className="block text-[0.8rem] font-bold text-[#1b241f]">{user.name}</span>
                <span className="text-muted block text-[0.68rem]">{ROLE_LABEL[user.role]}</span>
              </span>
            </span>
          </div>
        </header>

        <main
          id="app-main"
          className={cn(
            "min-w-0 overflow-x-clip px-3.5 py-5 sm:px-5 lg:px-7 lg:py-6",
            withBar && "pb-28 lg:pb-6",
            comfortable && "text-[1.02rem]",
          )}
        >
          <AppBanner />
          {children}
        </main>
      </div>

      {withBar ? (
        <nav
          aria-label="Quick navigation"
          className="border-line bg-paper fixed inset-x-0 bottom-0 z-40 grid border-t lg:hidden"
          style={{ gridTemplateColumns: `repeat(${bottom.length + 1}, minmax(0, 1fr))` }}
        >
          {bottom.map((s) => {
            const Icon = NAV_ICONS[s.nav?.icon ?? "layout"] ?? NAV_ICONS.layout!;
            const active = isActive(pathname, s);
            return (
              <Link
                key={s.id}
                href={screenHref(s)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-[0.64rem] font-semibold",
                  active ? "text-accent-ink" : "text-muted",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                <span className="max-w-full truncate">{tabLabel(s)}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-muted flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.64rem] font-semibold"
          >
            <Menu className="size-5" aria-hidden="true" />
            More
          </button>
        </nav>
      ) : null}
    </div>
  );
}
