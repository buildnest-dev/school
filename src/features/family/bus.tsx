"use client";

import { useEffect } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { BusMap } from "../shared/bus-map";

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
  const d = useAsync(() => apiRequest<{ items: Kid[] }>("/me/bus"), []);
  const { reload } = d;
  useEffect(() => {
    const t = setInterval(reload, 15_000);
    return () => clearInterval(t);
  }, [reload]);
  return (
    <>
      <PageHeader
        title="Bus tracking"
        description="Which bus your child is on today, where they are on the trip, and where the bus is right now."
      />
      {d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock rows={3} />
      ) : d.data.items.length === 0 ? (
        <EmptyState title="No child found" hint="Ask the school office." />
      ) : (
        <div className="grid max-w-2xl gap-4">
          {d.data.items.map((k) => (
            <Card key={k.id} className="grid gap-3 p-4">
              <div>
                <p className="text-lg font-semibold">{k.name}</p>
                {k.usesBus ? (
                  <p className="text-muted text-sm">
                    {k.route} · bus {k.bus ?? "not linked"} · stop {k.stop}
                    {k.pickupTime ? ` · pick-up ${k.pickupTime}` : ""}
                  </p>
                ) : (
                  <p className="text-muted text-sm">Does not use the school bus.</p>
                )}
              </div>
              {k.usesBus && k.trips.length === 0 ? (
                <p className="text-sm">The bus has not started today.</p>
              ) : null}
              {k.trips.map((t) => (
                <div key={t.id} className="grid gap-2 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{t.directionLabel}</p>
                    <span className="text-muted text-xs">
                      {t.status === "running" ? "Bus is running" : "Trip ended"} · helper {t.helper}
                    </span>
                  </div>
                  <p className="text-sm">
                    <strong>{k.name.split(" ")[0]}:</strong> {t.childStatusLabel}
                    {t.childAt ? ` (${time(t.childAt)})` : ""}
                    {t.note ? `. ${t.note}` : ""}
                  </p>
                  {t.status === "running" && t.location ? (
                    <BusMap lat={t.location.lat} lng={t.location.lng} at={t.location.at} />
                  ) : t.status === "running" ? (
                    <p className="text-muted text-xs">The bus has not shared its location yet.</p>
                  ) : null}
                </div>
              ))}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
