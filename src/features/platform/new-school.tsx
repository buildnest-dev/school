"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { ApiError, apiRequest } from "@/lib/api/client";

const BOARDS = ["CBSE", "ICSE", "ISC", "NIOS", "IB", "CAMBRIDGE"];
interface BoardRow {
  code: string;
  name: string;
  kind: string;
}
/** A board typed or chosen on the demo form: a board in the list, or "Other: <name>". */
const boardFromLead = (b?: string) =>
  !b ? {} : b.startsWith("Other: ") ? { board: "OTHER", boardOther: b.slice(7) } : { board: b };
const PLANS = ["trial", "starter", "growth", "premium"];

/** The school year starts on 1 April, so before April we are still in the year that began last year. */
function currentYearLabel() {
  const d = new Date();
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

const slugFrom = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);

const empty = () => ({
  name: "",
  slug: "",
  ownerName: "",
  ownerEmail: "",
  principalName: "",
  principalEmail: "",
  startsOn: "",
  planDays: "",
  phone: "",
  address: "",
  board: "CBSE",
  boardOther: "",
  yearLabel: currentYearLabel(),
  plan: "trial",
});

/**
 * Creates a school: its workspace, first campus, first academic year and an owner login. The owner
 * gets an e-mail with a link to set their password. Needs the live backend.
 */
export function NewSchool({
  onCreated,
  prefill,
  label = "New school",
  variant,
}: {
  onCreated: () => void;
  /** Details already collected, for example from a website enquiry. */
  prefill?: {
    name?: string;
    ownerName?: string;
    ownerEmail?: string;
    phone?: string;
    address?: string;
    board?: string;
  };
  label?: string;
  variant?: "primary" | "ghost";
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  const lastDay =
    form.startsOn && Number(form.planDays) > 0
      ? new Date(
          Date.parse(`${form.startsOn}T00:00:00Z`) + (Number(form.planDays) - 1) * 86_400_000,
        )
          .toISOString()
          .slice(0, 10)
      : "";
  const set = (k: keyof ReturnType<typeof empty>, v: string) =>
    setForm((f) => ({
      ...f,
      [k]: v,
      ...(k === "name" && !slugTouched ? { slug: slugFrom(v) } : {}),
    }));
  // The state boards come from the board list; it loads only when the dialog opens.
  const boards = useAsync(
    () => (open ? apiRequest<BoardRow[]>("/boards") : Promise.resolve([] as BoardRow[])),
    [open],
  );
  const all = boards.data ?? [];
  const national: { code: string; label: string }[] = all.length
    ? all.filter((b) => b.kind !== "state").map((b) => ({ code: b.code, label: b.code }))
    : BOARDS.map((b) => ({ code: b, label: b }));
  const stateBoards = all
    .filter((b) => b.kind === "state")
    .map((b) => ({ code: b.code, label: b.name }));
  const bind = (k: keyof ReturnType<typeof empty>) => ({
    value: form[k],
    onChange: (e: { target: { value: string } }) => set(k, e.target.value),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await apiRequest("/platform/schools", {
        method: "POST",
        body: {
          name: form.name,
          slug: form.slug,
          ownerName: form.ownerName,
          ownerEmail: form.ownerEmail,
          ...(form.principalName.trim()
            ? {
                principalName: form.principalName.trim(),
                principalEmail: form.principalEmail.trim(),
              }
            : {}),
          ...(form.startsOn && Number(form.planDays) > 0
            ? { startsOn: form.startsOn, planDays: Number(form.planDays) }
            : {}),
          ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
          ...(form.address.trim() ? { address: form.address.trim() } : {}),
          ...(form.board === "OTHER"
            ? { boardCodes: [], otherBoard: form.boardOther.trim() }
            : { boardCodes: [form.board] }),
          yearLabel: form.yearLabel,
          plan: form.plan,
        },
      });
      toast({
        title: "School created",
        description: `Private password links were sent to ${form.ownerEmail}${form.principalEmail.trim() ? ` and ${form.principalEmail.trim()}` : ""}.`,
      });
      setOpen(false);
      setForm(empty());
      setSlugTouched(false);
      onCreated();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      toast({
        title: "Couldn’t create the school",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant={variant}
        onClick={() => {
          if (prefill) {
            setForm({
              ...empty(),
              name: prefill.name ?? "",
              slug: slugFrom(prefill.name ?? ""),
              ownerName: prefill.ownerName ?? "",
              ownerEmail: prefill.ownerEmail ?? "",
              phone: prefill.phone ?? "",
              address: prefill.address ?? "",
              ...boardFromLead(prefill.board),
            });
            setSlugTouched(false);
          }
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => !busy && setOpen(o)}
        title="New school"
        description="Creates the school's workspace and e-mails the owner (and the principal) a private link to set a password."
      >
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <Field id="ns-name" label="School name" required error={errors.name?.[0]}>
            {(a) => <Input {...a} autoComplete="off" {...bind("name")} />}
          </Field>
          <Field
            id="ns-slug"
            label="Address name"
            required
            hint={`Becomes ${form.slug || "name"}.school.zaqsa.com. Lowercase letters, digits and hyphens.`}
            error={errors.slug?.[0]}
          >
            {(a) => (
              <Input
                {...a}
                autoComplete="off"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", e.target.value.toLowerCase());
                }}
              />
            )}
          </Field>
          <Field id="ns-owner" label="Owner's name" required error={errors.ownerName?.[0]}>
            {(a) => <Input {...a} autoComplete="off" {...bind("ownerName")} />}
          </Field>
          <Field id="ns-email" label="Owner's e-mail" required error={errors.ownerEmail?.[0]}>
            {(a) => <Input {...a} type="email" autoComplete="off" {...bind("ownerEmail")} />}
          </Field>
          <Field
            id="ns-pname"
            label="Principal's name"
            hint="Optional. The principal gets a separate private invite."
            error={errors.principalName?.[0]}
          >
            {(a) => <Input {...a} autoComplete="off" {...bind("principalName")} />}
          </Field>
          <Field id="ns-pemail" label="Principal's e-mail" error={errors.principalEmail?.[0]}>
            {(a) => <Input {...a} type="email" autoComplete="off" {...bind("principalEmail")} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="ns-start" label="Plan starts on" error={errors.startsOn?.[0]}>
              {(a) => <Input {...a} type="date" {...bind("startsOn")} />}
            </Field>
            <Field
              id="ns-days"
              label="Number of days"
              hint={
                lastDay
                  ? `Last active day: ${lastDay}. Access pauses the next day.`
                  : "Leave empty for a 30-day trial."
              }
              error={errors.planDays?.[0]}
            >
              {(a) => <Input {...a} inputMode="numeric" {...bind("planDays")} />}
            </Field>
          </div>
          <Field id="ns-phone" label="Phone" error={errors.phone?.[0]}>
            {(a) => <Input {...a} inputMode="tel" autoComplete="off" {...bind("phone")} />}
          </Field>
          <Field id="ns-address" label="Address" error={errors.address?.[0]}>
            {(a) => <Input {...a} autoComplete="off" {...bind("address")} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="ns-board" label="Board" error={errors.boardCodes?.[0]}>
              {(a) => (
                <Select {...a} {...bind("board")}>
                  {national.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.label}
                    </option>
                  ))}
                  <option value="OTHER">Other (type the name)</option>
                  {stateBoards.length ? (
                    <optgroup label="State boards">
                      {stateBoards.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.label}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                </Select>
              )}
            </Field>
            {form.board === "OTHER" ? (
              <Field id="ns-board-other" label="Name of the board" error={errors.otherBoard?.[0]}>
                {(a) => <Input {...a} autoComplete="off" {...bind("boardOther")} />}
              </Field>
            ) : null}
            <Field id="ns-year" label="First year" error={errors.yearLabel?.[0]}>
              {(a) => <Input {...a} autoComplete="off" {...bind("yearLabel")} />}
            </Field>
            <Field id="ns-plan" label="Plan" error={errors.plan?.[0]}>
              {(a) => (
                <Select {...a} {...bind("plan")}>
                  {PLANS.map((p) => (
                    <option key={p} value={p}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create school"}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
