"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";

interface RouteRow {
  id: string;
  name: string;
  bus: string;
  riders: number;
  trips: { id: string; direction: string; status: string; helper: string }[];
}
interface Rider {
  studentId: string;
  name: string;
  stop: string;
  status: string;
  note: string | null;
}
interface Trip {
  id: string;
  route: string;
  bus: string;
  direction: string;
  directionLabel: string;
  status: string;
  helper: string;
  riders: Rider[];
}

const LABEL: Record<string, string> = {
  waiting: "Waiting",
  boarded: "On the bus",
  at_school: "Reached school",
  dropped: "Dropped",
  left_midway: "Left on the way",
  absent: "Not travelling",
};
const TONE: Record<string, string> = {
  boarded: "bg-emerald-50 text-emerald-800 border-emerald-200",
  at_school: "bg-emerald-50 text-emerald-800 border-emerald-200",
  dropped: "bg-sky-50 text-sky-800 border-sky-200",
  left_midway: "bg-red-50 text-red-800 border-red-200",
  absent: "bg-slate-100 text-slate-600 border-slate-200",
  waiting: "bg-amber-50 text-amber-800 border-amber-200",
};

/** Shares the phone's position while the trip runs (every 15 seconds, only while this page is open). */
function useShareLocation(tripId: string | null, on: boolean) {
  const [state, setState] = useState<"off" | "sharing" | "denied" | "unsupported">("off");
  const last = useRef(0);
  useEffect(() => {
    if (!tripId || !on) return;
    if (!("geolocation" in navigator)) {
      const t = setTimeout(() => setState("unsupported"), 0);
      return () => clearTimeout(t);
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setState("sharing");
        if (Date.now() - last.current < 15_000) return;
        last.current = Date.now();
        void apiRequest(`/bus/trips/${tripId}/location`, {
          method: "POST",
          body: { lat: p.coords.latitude, lng: p.coords.longitude },
        }).catch(() => undefined);
      },
      (e) => setState(e.code === 1 ? "denied" : "off"),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [tripId, on]);
  return state;
}

function TripView({ id, onLeave }: { id: string; onLeave: () => void }) {
  const { toast } = useToast();
  const d = useAsync(() => apiRequest<Trip>(`/bus/trips/${id}`), [id]);
  const [busy, setBusy] = useState("");
  const [left, setLeft] = useState<{ id: string; note: string } | null>(null);
  const running = d.data?.status === "running";
  const share = useShareLocation(id, running);
  const { reload } = d;
  useEffect(() => {
    const t = setInterval(reload, 20_000);
    return () => clearInterval(t);
  }, [reload]);

  const mark = async (studentId: string, status: string, note?: string) => {
    setBusy(studentId);
    try {
      await apiRequest(`/bus/trips/${id}/riders/${studentId}`, {
        method: "PATCH",
        body: { status, ...(note ? { note } : {}) },
      });
      setLeft(null);
      reload();
    } catch (e) {
      toast({
        title: "Couldn’t save",
        description: e instanceof Error ? e.message : "Try again.",
        tone: "error",
      });
    } finally {
      setBusy("");
    }
  };
  const finish = async () => {
    try {
      await apiRequest(`/bus/trips/${id}/finish`, { method: "POST", body: {} });
      toast({ title: "Trip ended" });
      onLeave();
    } catch (e) {
      toast({
        title: "Can’t end the trip yet",
        description: e instanceof Error ? e.message : "Try again.",
        tone: "error",
      });
    }
  };

  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock rows={4} />;
  const t = d.data;
  const morning = t.direction === "to_school";
  const count = (s: string) => t.riders.filter((r) => r.status === s).length;
  return (
    <div className="grid max-w-2xl gap-4">
      <Card className="grid gap-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-lg font-semibold">
              {t.route} <span className="text-muted text-sm font-normal">{t.bus}</span>
            </p>
            <p className="text-muted text-sm">
              {t.directionLabel} · helper {t.helper}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onLeave}>
            Change bus
          </Button>
        </div>
        <p className="text-sm">
          {morning
            ? `${count("boarded") + count("at_school")} on the bus, ${count("waiting")} still to pick up`
            : `${count("boarded")} on the bus, ${count("dropped") + count("left_midway")} dropped, ${count("waiting")} not yet on`}
          .
        </p>
        {running ? (
          <p className="text-xs">
            {share === "sharing"
              ? "Sharing the bus location with parents."
              : share === "denied"
                ? "Location is blocked. Allow location for this site so parents can see the bus."
                : share === "unsupported"
                  ? "This phone cannot share its location."
                  : "Waiting for the phone’s location…"}
          </p>
        ) : (
          <p className="text-muted text-sm">This trip has ended.</p>
        )}
      </Card>

      <ul className="grid gap-2">
        {t.riders.map((r) => (
          <li key={r.studentId}>
            <Card className="grid gap-2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {r.name} <span className="text-muted text-sm font-normal">{r.stop}</span>
                </p>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs ${TONE[r.status] ?? ""}`}
                >
                  {LABEL[r.status] ?? r.status}
                </span>
              </div>
              {r.note ? <p className="text-muted text-xs">{r.note}</p> : null}
              {running ? (
                <div className="flex flex-wrap gap-2">
                  {r.status !== "boarded" && r.status !== "at_school" && r.status !== "dropped" ? (
                    <Button
                      size="sm"
                      disabled={busy === r.studentId}
                      onClick={() => mark(r.studentId, "boarded")}
                    >
                      On the bus
                    </Button>
                  ) : null}
                  {!morning && r.status === "boarded" ? (
                    <Button
                      size="sm"
                      disabled={busy === r.studentId}
                      onClick={() => mark(r.studentId, "dropped")}
                    >
                      Dropped at stop
                    </Button>
                  ) : null}
                  {r.status === "boarded" ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setLeft({ id: r.studentId, note: "" })}
                    >
                      Left on the way
                    </Button>
                  ) : null}
                  {r.status === "waiting" ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy === r.studentId}
                      onClick={() => mark(r.studentId, "absent")}
                    >
                      Not coming
                    </Button>
                  ) : null}
                </div>
              ) : null}
              {left?.id === r.studentId ? (
                <div className="flex flex-wrap gap-2">
                  <Input
                    aria-label="Where did the child leave the bus?"
                    placeholder="Where? e.g. Near the market, with the father"
                    value={left.note}
                    onChange={(e) => setLeft({ id: r.studentId, note: e.target.value })}
                  />
                  <Button
                    size="sm"
                    disabled={!left.note.trim()}
                    onClick={() => mark(r.studentId, "left_midway", left.note.trim())}
                  >
                    Save
                  </Button>
                </div>
              ) : null}
            </Card>
          </li>
        ))}
      </ul>
      {running ? (
        <div>
          <Button onClick={finish}>
            {morning ? "Reached school: end the trip" : "All dropped: end the trip"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The bus helper's page. The helper signs in, chooses which bus they are on and whether it is the
 * morning or the evening run, then marks each child as they get on, get off or leave on the way.
 * If the helper changes, the new helper simply starts the same bus and takes the trip over.
 */
export function BusHelper() {
  const { toast } = useToast();
  const list = useAsync(() => apiRequest<{ items: RouteRow[] }>("/bus/routes"), []);
  const [active, setActive] = useState<string | null>(null);
  const start = useCallback(
    async (routeId: string, direction: string) => {
      try {
        const r = await apiRequest<{ id: string; takenOver: boolean }>("/bus/trips", {
          method: "POST",
          body: { routeId, direction },
        });
        if (r.takenOver) toast({ title: "You have taken over this trip" });
        setActive(r.id);
      } catch (e) {
        toast({
          title: "Couldn’t start the trip",
          description: e instanceof Error ? e.message : "Try again.",
          tone: "error",
        });
      }
    },
    [toast],
  );
  return (
    <>
      <PageHeader
        title="Bus trip"
        description="Choose the bus you are on and start the trip. Mark each child as they get on and off; their parents are told at once."
      />
      {active ? (
        <TripView
          id={active}
          onLeave={() => {
            setActive(null);
            list.reload();
          }}
        />
      ) : list.error ? (
        <ErrorState message={list.error.message} onRetry={list.reload} />
      ) : !list.data ? (
        <LoadingBlock rows={3} />
      ) : list.data.items.length === 0 ? (
        <p className="text-muted text-sm">
          No bus has been set up yet. Ask the transport in-charge.
        </p>
      ) : (
        <ul className="grid max-w-2xl gap-3">
          {list.data.items.map((r) => (
            <li key={r.id}>
              <Card className="grid gap-3 p-4">
                <div>
                  <p className="text-lg font-semibold">{r.name}</p>
                  <p className="text-muted text-sm">
                    {r.bus} · {r.riders} children
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["to_school", "to_home"] as const).map((dir) => {
                    const trip = r.trips.find((t) => t.direction === dir);
                    return (
                      <Button
                        key={dir}
                        variant={trip?.status === "ended" ? "ghost" : "primary"}
                        onClick={() => (trip ? setActive(trip.id) : start(r.id, dir))}
                      >
                        {trip
                          ? trip.status === "running"
                            ? `${dir === "to_school" ? "Morning" : "Evening"} trip: open`
                            : `${dir === "to_school" ? "Morning" : "Evening"} trip: view`
                          : dir === "to_school"
                            ? "Start morning trip"
                            : "Start evening trip"}
                      </Button>
                    );
                  })}
                </div>
                {r.trips.some((t) => t.status === "ended") ? (
                  <div className="flex flex-wrap gap-2">
                    {r.trips
                      .filter((t) => t.status === "ended")
                      .map((t) => (
                        <Button
                          key={t.id}
                          size="sm"
                          variant="ghost"
                          onClick={() => start(r.id, t.direction)}
                        >
                          Open the {t.direction === "to_school" ? "morning" : "evening"} trip again
                        </Button>
                      ))}
                  </div>
                ) : null}
                {r.trips.some((t) => t.status === "running") ? (
                  <div className="flex flex-wrap gap-2">
                    {r.trips
                      .filter((t) => t.status === "running")
                      .map((t) => (
                        <Button
                          key={t.id}
                          size="sm"
                          variant="ghost"
                          onClick={() => start(r.id, t.direction)}
                        >
                          I am the helper now ({t.direction === "to_school" ? "morning" : "evening"}
                          , was {t.helper})
                        </Button>
                      ))}
                  </div>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
