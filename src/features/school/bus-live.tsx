"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { BusMap } from "../shared/bus-map";

interface Row {
  id: string;
  route: string;
  bus: string;
  directionLabel: string;
  status: string;
  helper: string;
  riders: number;
  waiting: number;
  boarded: number;
  atSchool: number;
  dropped: number;
  leftMidway: number;
  absent: number;
  location: { lat: number; lng: number; at: string | null } | null;
}

/** Every bus that has run today: where it is, who is on it and how many children are where. */
export function LiveBuses() {
  const d = useAsync(() => apiRequest<{ items: Row[] }>("/bus/trips"), []);
  const [open, setOpen] = useState<string | null>(null);
  const { reload } = d;
  useEffect(() => {
    const t = setInterval(reload, 15_000);
    return () => clearInterval(t);
  }, [reload]);
  return (
    <>
      <PageHeader
        title="Live buses"
        description="Today’s trips, updated every few seconds. A bus shows on the map while its helper has the trip open."
      />
      {d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock rows={3} />
      ) : d.data.items.length === 0 ? (
        <EmptyState
          title="No bus has started today"
          hint="A trip appears here as soon as a helper starts it."
        />
      ) : (
        <ul className="grid max-w-3xl gap-3">
          {d.data.items.map((t) => (
            <li key={t.id}>
              <Card className="grid gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {t.route} <span className="text-muted text-sm font-normal">{t.bus}</span>
                    </p>
                    <p className="text-muted text-sm">
                      {t.directionLabel} · helper {t.helper}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${t.status === "running" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-100 text-slate-600"}`}
                  >
                    {t.status === "running" ? "Running" : "Ended"}
                  </span>
                </div>
                <p className="text-sm">
                  {t.riders} children: {t.boarded} on the bus, {t.waiting} waiting,{" "}
                  {t.atSchool + t.dropped} reached, {t.leftMidway} left on the way, {t.absent} not
                  travelling.
                </p>
                {t.location ? (
                  <button
                    type="button"
                    className="text-left text-sm underline"
                    onClick={() => setOpen(open === t.id ? null : t.id)}
                  >
                    {open === t.id ? "Hide the map" : "Show on the map"}
                  </button>
                ) : (
                  <p className="text-muted text-xs">No location yet.</p>
                )}
                {open === t.id && t.location ? (
                  <BusMap lat={t.location.lat} lng={t.location.lng} at={t.location.at} />
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
