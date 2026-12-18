"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiRequest } from "@/lib/api/client";

const PLANS = ["trial", "starter", "growth", "premium"];

export interface PlanDetail {
  plan: string;
  planPeriod: string;
  subscription: string;
  periodEnd: string | null;
  graceDays: number;
  maxStudents: number | null;
}

const today = () => new Date().toISOString().slice(0, 10);
const lastDay = (start: string, days: number) =>
  new Date(Date.parse(`${start}T00:00:00Z`) + (days - 1) * 86_400_000).toISOString().slice(0, 10);

/**
 * The team changes or renews a school's plan: which plan, how it is billed, the first day, how many
 * days it runs (the last active day is shown before saving), the grace days and the student limit.
 */
export function ChangePlan({
  endpoint,
  current,
  onDone,
}: {
  endpoint: string;
  current: PlanDetail;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState({
    plan: current.plan,
    planPeriod: current.planPeriod,
    subscription: current.subscription === "trial" ? "trial" : "active",
    startsOn: today(),
    planDays: "30",
    graceDays: String(current.graceDays),
    maxStudents: current.maxStudents ? String(current.maxStudents) : "",
  });
  const set = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: v }));
  const days = Number(f.planDays);
  const preview =
    /^\d{4}-\d{2}-\d{2}$/.test(f.startsOn) && days > 0
      ? `Last active day: ${lastDay(f.startsOn, days)}. Access pauses the next day${Number(f.graceDays) ? ` plus ${f.graceDays} grace day(s)` : ""}.`
      : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!(days > 0)) return setError("Enter how many days the plan runs.");
    setBusy(true);
    try {
      await apiRequest(endpoint, {
        method: "PATCH",
        body: {
          plan: f.plan,
          planPeriod: f.planPeriod,
          subscription: f.subscription,
          startsOn: f.startsOn,
          planDays: days,
          graceDays: Number(f.graceDays) || 0,
          maxStudents: f.maxStudents.trim() ? Number(f.maxStudents) : null,
        },
      });
      toast({ title: "Plan saved" });
      setOpen(false);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Change plan
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => !busy && setOpen(o)}
        title="Change plan"
        description={`Now: ${current.plan}, ${current.planPeriod}${current.periodEnd ? `, last active day ${current.periodEnd}` : ""}.`}
      >
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="cp-plan" label="Plan">
              {(a) => (
                <Select {...a} value={f.plan} onChange={(e) => set("plan", e.target.value)}>
                  {PLANS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field id="cp-period" label="Billed">
              {(a) => (
                <Select
                  {...a}
                  value={f.planPeriod}
                  onChange={(e) => set("planPeriod", e.target.value)}
                >
                  <option value="monthly">monthly</option>
                  <option value="yearly">yearly</option>
                </Select>
              )}
            </Field>
            <Field id="cp-sub" label="Status of plan">
              {(a) => (
                <Select
                  {...a}
                  value={f.subscription}
                  onChange={(e) => set("subscription", e.target.value)}
                >
                  <option value="trial">trial</option>
                  <option value="active">paid and active</option>
                  <option value="cancelled">cancelled</option>
                </Select>
              )}
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="cp-start" label="Plan starts on">
              {(a) => (
                <Input
                  {...a}
                  type="date"
                  value={f.startsOn}
                  onChange={(e) => set("startsOn", e.target.value)}
                />
              )}
            </Field>
            <Field id="cp-days" label="Number of days">
              {(a) => (
                <Input
                  {...a}
                  inputMode="numeric"
                  value={f.planDays}
                  onChange={(e) => set("planDays", e.target.value)}
                />
              )}
            </Field>
          </div>
          {preview ? <p className="text-muted text-sm">{preview}</p> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="cp-grace" label="Grace days after the plan ends">
              {(a) => (
                <Input
                  {...a}
                  inputMode="numeric"
                  value={f.graceDays}
                  onChange={(e) => set("graceDays", e.target.value)}
                />
              )}
            </Field>
            <Field id="cp-max" label="Student limit (empty = no limit)">
              {(a) => (
                <Input
                  {...a}
                  inputMode="numeric"
                  value={f.maxStudents}
                  onChange={(e) => set("maxStudents", e.target.value)}
                />
              )}
            </Field>
          </div>
          {error ? (
            <p role="alert" className="text-bad text-sm font-medium">
              {error}
            </p>
          ) : null}
          <Button type="submit" block disabled={busy}>
            {busy ? "Saving…" : "Save plan"}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
