"use client";

import { useAsync } from "@/hooks/use-async";
import { useServices } from "@/hooks/use-services";
import { useActiveChild } from "./child";

/** Live summary metrics for the active child, shared across sidebar badges, top bar and home. */
export function useParentPulse(enabled: boolean) {
  const s = useServices();
  const a = useActiveChild(enabled);
  const cid = enabled ? a.child?.id : undefined;

  const att = useAsync(
    () => (cid ? s.family.attendance(cid) : Promise.resolve(undefined)),
    [s, cid],
  );
  const hw = useAsync(
    () => (cid ? s.family.homework(cid) : Promise.resolve(undefined)),
    [s, cid],
  );
  const ledger = useAsync(
    () => (cid ? s.family.ledger(cid) : Promise.resolve(undefined)),
    [s, cid],
  );

  const totalDays = att.data
    ? att.data.presentDays + att.data.absentDays + att.data.lateDays
    : 0;
  const attPct = totalDays && att.data ? Math.round((att.data.presentDays / totalDays) * 100) : null;
  const hwDue = hw.data ? hw.data.filter((h) => h.status === "pending").length : 0;
  const feeDue = ledger.data?.at(-1)?.balance ?? 0;

  return {
    child: a.child,
    children: a.children,
    select: a.select,
    isParent: a.isParent,
    attPct,
    latestStatus: att.data?.recent[0]?.status ?? null,
    hwDue,
    feeDue,
    ready: !!cid && !att.loading && !hw.loading && !ledger.loading,
  };
}
