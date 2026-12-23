"use client";

import { useEffect } from "react";
import { Avatar } from "@/components/shared/blocks";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { useSession } from "@/hooks/use-session";
import { apiRequest } from "@/lib/api/client";
import { BusMap } from "../shared/bus-map";
import { PARENT_CARD, ParentSectionHeader } from "./ui";

interface Trip {
  id: string;
  route: string;
  bus: string;
  direction: string;
  directionLabel: string;
  status: string;
  helper: string;
  location: { lat: number; lng: number; at: string | null } | null;
  childStatus: string;
  childStatusLabel: string;
  note: string | null;
  childAt: string | null;
}
interface Kid {
  id: string;
  name: string;
  usesBus: boolean;
  route: string | null;
  bus: string | null;
  stop: string | null;
  pickupTime: string | null;
  trips: Trip[];
}

const time = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : "";

/**
 * Bus tracking for a parent (every child) or a student (themself): which bus, who the helper is
 * today, where the child is on the trip and, while it runs, where the bus is on the map.
 */
export function FamilyBus() {
  const { user } = useSession();
  const d = useAsync(() => apiRequest<{ items: Kid[] }>("/me/bus"), []);
  const { reload } = d;
  useEffect(() => {
    const t = setInterval(reload, 15_000);
    return () => clearInterval(t);
  }, [reload]);
  return (
    <div className="grid gap-5">
      <ParentSectionHeader
        backHref={user?.role === "student" ? "/student" : "/parent"}
        title="Bus tracking"
        description="Which bus your child is on today, where they are on the trip, and where the bus is right now."
      />
      {d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock rows={3} />
      ) : d.data.items.length === 0 ? (
        <div className={PARENT_CARD}>
          <EmptyState title="No child found" hint="Ask the school office." />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {d.data.items.map((k) => (
            <section key={k.id} className={`${PARENT_CARD} grid gap-3`}>
              <div className="flex items-center gap-3">
                <Avatar name={k.name} className="size-10 bg-[#e6ebe8] font-bold text-[#0A3323]" />
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-[#142019]">{k.name}</p>
                  {k.usesBus ? (
                    <p className="text-xs text-[#66706a]">
                      {k.route} · bus {k.bus ?? "not linked"} · stop {k.stop}
                      {k.pickupTime ? ` · pick-up ${k.pickupTime}` : ""}
                    </p>
                  ) : (
                    <p className="text-xs text-[#66706a]">Does not use the school bus.</p>
                  )}
                </div>
              </div>
              {k.usesBus && k.trips.length === 0 ? (
                <p className="rounded-xl bg-[#F6F7F4] px-3.5 py-2.5 text-sm text-[#4a554f]">
                  The bus has not started today.
                </p>
              ) : null}
              {k.trips.map((t) => (
                <div
                  key={t.id}
                  className="grid gap-2 rounded-xl border border-[#E5E7EB] bg-[#F6F7F4]/50 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-[#142019]">{t.directionLabel}</p>
                    <span
                      className={
                        t.status === "running"
                          ? "rounded-full bg-[#e3f4ec] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#177a52]"
                          : "rounded-full bg-[#f1f3f2] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#66706a]"
                      }
                    >
                      {t.status === "running" ? "Bus is running" : "Trip ended"} · helper {t.helper}
                    </span>
                  </div>
                  <p className="text-sm text-[#3f4a43]">
                    <strong>{k.name.split(" ")[0]}:</strong> {t.childStatusLabel}
                    {t.childAt ? ` (${time(t.childAt)})` : ""}
                    {t.note ? `. ${t.note}` : ""}
                  </p>
                  {t.status === "running" && t.location ? (
                    <BusMap lat={t.location.lat} lng={t.location.lng} at={t.location.at} />
                  ) : t.status === "running" ? (
                    <p className="text-xs text-[#66706a]">
                      The bus has not shared its location yet.
                    </p>
                  ) : null}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
