"use client";

import { useSyncExternalStore } from "react";
import { WelcomeBanner } from "@/components/shared/welcome-banner";
import { Select } from "@/components/ui/field";
import { LoadingBlock, ErrorState } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { useServices } from "@/hooks/use-services";
import { useSession } from "@/hooks/use-session";
import type { Child } from "@/types";
import { ParentSectionHeader } from "./ui";

/** Tiny store for "which child is selected" (a UI preference, not data). */
let selected: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const setSelected = (id: string) => {
  selected = id;
  listeners.forEach((l) => l());
};

/**
 * The child whose information is shown. Parents may only see children listed on their session
 * (`childIds`); students see themselves. The backend must enforce the same rule.
 */
export function useActiveChild(enabled = true) {
  const s = useServices();
  const { user } = useSession();
  const pick = useSyncExternalStore(
    subscribe,
    () => selected,
    () => null,
  );
  // Off for staff screens: the server refuses them the children list.
  const list = useAsync(
    () => (enabled ? s.family.children() : Promise.resolve([])),
    [s, enabled],
  );
  const allowed: Child[] =
    s.mode === "api"
      ? (list.data ?? [])
      : (list.data ?? []).filter((c) =>
          user?.role === "student" ? c.id === "c-aarav" : (user?.childIds ?? []).includes(c.id),
        );
  const child = allowed.find((c) => c.id === pick) ?? allowed[0];
  return {
    child,
    children: allowed,
    loading: list.loading,
    error: list.error,
    reload: list.reload,
    select: setSelected,
    isParent: user?.role === "parent",
  };
}

/** Page header with the child selector for parents with more than one child. */
export function ChildPage({
  title,
  description,
  banner,
  eyebrow,
  bannerActions,
  children,
}: {
  title: string;
  description?: string;
  /** Show the welcome banner (home pages) instead of the plain page title. */
  banner?: boolean;
  eyebrow?: string;
  bannerActions?: React.ReactNode;
  children: (childId: string) => React.ReactNode;
}) {
  const a = useActiveChild();
  if (a.error) return <ErrorState message={a.error.message} onRetry={a.reload} />;
  if (a.loading || !a.child) return <LoadingBlock />;
  const backHref = a.isParent ? "/parent" : "/student";
  const picker =
    a.isParent && a.children.length > 1 ? (
      <div className="flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 shadow-[0_2px_10px_-6px_rgba(10,51,35,0.12)]">
        <label htmlFor="child-select" className="text-[0.68rem] font-bold tracking-[0.06em] text-[#5c6861] uppercase">
          Showing
        </label>
        <Select
          id="child-select"
          value={a.child.id}
          onChange={(e) => a.select(e.target.value)}
          className="min-h-9 min-w-44 border-[#E5E7EB] bg-[#F6F7F4] text-sm font-semibold text-[#142019]"
        >
          {a.children.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · Class {c.classSection}
            </option>
          ))}
        </Select>
      </div>
    ) : null;
  return (
    <>
      {banner ? (
        <>
          <WelcomeBanner
            eyebrow={eyebrow}
            title={`${title}!`}
            subtitle={`${description ?? ""} ${a.child.name}, Class ${a.child.classSection}.`.trim()}
            badge={a.isParent ? "Parent Portal" : "Student Portal"}
            actions={bannerActions}
          />
          {picker ? <div className="mb-5 flex flex-wrap items-center justify-between gap-3">{picker}</div> : null}
        </>
      ) : (
        <ParentSectionHeader
          title={title}
          description={`${description ?? ""} ${a.child.name}, Class ${a.child.classSection}.`.trim()}
          backHref={backHref}
          backLabel="Back to Dashboard"
          actions={picker}
        />
      )}
      {children(a.child.id)}
    </>
  );
}
