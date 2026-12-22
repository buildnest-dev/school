"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { todayIso } from "@/config/env";
import { apiRequest } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const KINDS = [
  { v: "holiday", label: "Holiday", hint: "School is closed", dot: "bg-[#e7a49a]" },
  { v: "exam", label: "Exam", hint: "Tests and exams", dot: "bg-[#e7c46a]" },
  { v: "event", label: "Event", hint: "Function, sports, trip", dot: "bg-[#9fcf7a]" },
  { v: "meeting", label: "Meeting", hint: "PTM, staff meeting", dot: "bg-[#8fb8e8]" },
] as const;
const WHO = [
  { v: "all", label: "Everyone" },
  { v: "staff", label: "Staff only" },
  { v: "parents", label: "Parents" },
  { v: "students", label: "Students" },
] as const;

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function Choice<T extends string>({
  legend,
  value,
  onChange,
  items,
}: {
  legend: string;
  value: T;
  onChange: (v: T) => void;
  items: readonly { v: T; label: string; hint?: string; dot?: string }[];
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-semibold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {items.map((i) => (
          <button
            key={i.v}
            type="button"
            aria-pressed={value === i.v}
            onClick={() => onChange(i.v)}
            className={cn(
              "flex min-h-12 items-center gap-2 rounded-xl border px-3 text-left text-sm",
              value === i.v ? "border-ink bg-paper ring-ink ring-1" : "border-line bg-surface",
            )}
          >
            {i.dot ? (
              <span className={cn("size-3 rounded-full", i.dot)} aria-hidden="true" />
            ) : null}
            <span>
              <span className="block font-semibold">{i.label}</span>
              {i.hint ? <span className="text-muted block text-xs">{i.hint}</span> : null}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Adds an entry to the school calendar. A holiday that runs for several days is added in one go. */
export function AddCalendarEvent({ onCreated }: { onCreated: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [from, setFrom] = useState(todayIso());
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]["v"]>("event");
  const [who, setWho] = useState<(typeof WHO)[number]["v"]>("all");
  const [busy, setBusy] = useState(false);
  const last = to && to >= from ? to : from;
  const days = Math.round((Date.parse(last) - Date.parse(from)) / 86_400_000) + 1;
  const tooLong = days > 31;
  const save = async () => {
    setBusy(true);
    try {
      for (let i = 0; i < days; i++)
        await apiRequest("/calendar/events", {
          method: "POST",
          body: {
            date: addDays(from, i),
            title: days > 1 ? `${title.trim()} (day ${i + 1} of ${days})` : title.trim(),
            kind,
            audience: who,
          },
        });
      toast({ title: days > 1 ? `Added ${days} days to the calendar` : "Added to the calendar" });
      setOpen(false);
      setTitle("");
      setTo("");
      onCreated();
    } catch (e) {
      toast({
        title: "Couldn’t add it",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#187952] px-4 text-xs font-semibold text-white shadow-[0_6px_14px_-8px_rgba(24,121,82,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#11593c] active:translate-y-0"
      >
        + Add to calendar
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Add to the calendar"
        description="Choose what it is, when it happens and who will see it."
      >
        <div className="grid gap-4">
          <Field id="ce-title" label="What is happening" required>
            {(a) => (
              <Input
                {...a}
                autoComplete="off"
                placeholder="Annual day, Diwali holidays, Unit test 2…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
          </Field>
          <Choice legend="Kind" value={kind} onChange={setKind} items={KINDS} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="ce-from" label="From" required>
              {(a) => (
                <Input {...a} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              )}
            </Field>
            <Field id="ce-to" label="Until (if it runs for days)">
              {(a) => (
                <Input
                  {...a}
                  type="date"
                  min={from}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              )}
            </Field>
          </div>
          <Choice legend="Who sees it" value={who} onChange={setWho} items={WHO} />
          <p className="text-muted text-xs" aria-live="polite">
            {tooLong
              ? "At most 31 days at a time."
              : days > 1
                ? `This adds ${days} days, one entry for each.`
                : "This adds one entry."}
          </p>
          <Button disabled={busy || tooLong || title.trim().length < 2} onClick={save}>
            {busy ? "Adding…" : "Add to calendar"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
