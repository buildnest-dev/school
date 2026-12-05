"use client";

import { PageHeader } from "@/components/shared/blocks";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { fmtDate, rupees } from "../shared/format";
import { ApiAction, QuickAdd } from "../shared/quick-add";

interface EventRow {
  id: string;
  name: string;
  date: string;
  owner: string;
  budget: number;
  status: string;
}

const STEPS = ["planning", "confirmed", "done"] as const;
const TONE: Record<string, string> = {
  planning: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  done: "bg-slate-100 text-slate-600 border-slate-200",
};

const today = () => new Date().toISOString().slice(0, 10);

function daysTo(iso: string) {
  const n = Math.round(
    (new Date(`${iso}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) /
      86_400_000,
  );
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n > 1) return `In ${n} days`;
  return `${-n} day${n === -1 ? "" : "s"} ago`;
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="p-4">
      <p className="text-muted text-xs tracking-wider uppercase">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </Card>
  );
}

function EventCard({ e, reload }: { e: EventRow; reload: () => void }) {
  const d = new Date(`${e.date}T00:00:00`);
  return (
    <Card className="flex flex-wrap items-center gap-4 p-4">
      <div className="bg-ink w-16 shrink-0 rounded-lg py-2 text-center text-white">
        <p className="text-xl leading-none font-semibold">{d.getDate()}</p>
        <p className="text-xs uppercase">{d.toLocaleDateString("en-IN", { month: "short" })}</p>
        <p className="text-[10px] opacity-70">{d.getFullYear()}</p>
      </div>
      <div className="min-w-[10rem] flex-1">
        <p className="font-semibold">{e.name}</p>
        <p className="text-muted text-sm">
          {fmtDate(e.date)} · {daysTo(e.date)}
        </p>
        <p className="text-muted text-sm">In charge: {e.owner}</p>
      </div>
      <div className="text-sm">
        <p className="text-muted text-xs uppercase">Budget</p>
        <p className="font-medium">{e.budget ? rupees(e.budget) : "Not set"}</p>
      </div>
      <span
        className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${TONE[e.status] ?? ""}`}
      >
        {e.status}
      </span>
      <div className="flex flex-wrap gap-2">
        {STEPS.filter((s) => s !== e.status).map((s) => (
          <ApiAction
            key={s}
            label={`Mark ${s}`}
            method="PATCH"
            endpoint={`/events/${e.id}`}
            body={{ status: s }}
            onDone={reload}
          />
        ))}
        <ApiAction label="Remove" method="DELETE" endpoint={`/events/${e.id}`} onDone={reload} />
      </div>
    </Card>
  );
}

/** Events and functions: a summary, what is coming up, and what is already done. */
export function EventsBoard() {
  const d = useAsync(() => apiRequest<{ items: EventRow[] }>("/events"), []);
  const all = d.data?.items ?? [];
  const upcoming = all.filter((e) => e.status !== "done" && e.date >= today());
  const overdue = all.filter((e) => e.status !== "done" && e.date < today());
  const done = all.filter((e) => e.status === "done").reverse();
  const budget = all.filter((e) => e.status !== "done").reduce((s, e) => s + e.budget, 0);
  const group = (title: string, rows: EventRow[], hint?: string) =>
    rows.length ? (
      <section className="mb-6">
        <h2 className="mb-1 text-sm font-semibold tracking-wider uppercase">{title}</h2>
        {hint ? <p className="text-muted mb-2 text-xs">{hint}</p> : null}
        <div className="grid gap-3">
          {rows.map((e) => (
            <EventCard key={e.id} e={e} reload={d.reload} />
          ))}
        </div>
      </section>
    ) : null;
  return (
    <>
      <PageHeader
        title="Events & functions"
        description="Plan annual day, sports day and other functions: who is in charge, the date and the budget."
        actions={
          <QuickAdd
            label="Add event"
            title="Add an event"
            endpoint="/events"
            onCreated={d.reload}
            fields={[
              { key: "name", label: "Event name", placeholder: "Annual day" },
              { key: "date", label: "Date", type: "date" },
              { key: "owner", label: "Who is in charge" },
              { key: "budget", label: "Budget (rupees)", type: "number", required: false },
            ]}
          />
        }
      />
      {d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock />
      ) : all.length === 0 ? (
        <EmptyState title="No events yet" hint="Press Add event to plan your first function." />
      ) : (
        <>
          <div className="mb-6 grid gap-3 sm:grid-cols-4">
            <Tile label="Coming up" value={upcoming.length} />
            <Tile
              label="Still planning"
              value={all.filter((e) => e.status === "planning").length}
            />
            <Tile label="Budget (open events)" value={rupees(budget)} />
            <Tile label="Done" value={done.length} />
          </div>
          {group(
            "Needs attention",
            overdue,
            "The date has passed but the event is not marked done.",
          )}
          {group("Coming up", upcoming)}
          {group("Done", done)}
        </>
      )}
    </>
  );
}
