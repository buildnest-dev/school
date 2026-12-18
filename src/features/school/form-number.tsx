"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiRequest } from "@/lib/api/client";

interface Settings {
  lastFormNo: number | null;
  highestOnForms: number;
  nextFormNo: number;
}

/** The next admission form number, and a way to say where the numbering starts. */
export function FormNumberSetting({ onSaved }: { onSaved?: () => void }) {
  const { toast } = useToast();
  const [s, setS] = useState<Settings | null>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = () =>
    apiRequest<Settings>("/admissions/settings")
      .then((r) => {
        setS(r);
        setValue(String(r.lastFormNo ?? r.nextFormNo - 1));
      })
      .catch(() => setS(null));
  useEffect(() => {
    void load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0)
      return setError("Enter the last form number as a whole number.");
    setBusy(true);
    try {
      await apiRequest("/admissions/settings", { method: "PUT", body: { lastFormNo: n } });
      toast({ title: "Form numbering saved" });
      setOpen(false);
      await load();
      onSaved?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Form number{s ? `: next is ${s.nextFormNo}` : ""}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => !busy && setOpen(o)}
        title="Admission form numbers"
        description="Enter the last form number already used (for example the last one of last year). New forms, from the website or the desk, continue from the next number. You can still change the number on any single form."
      >
        <form onSubmit={save} className="grid gap-4" noValidate>
          <Field id="fn-last" label="Last form number used" error={error}>
            {(a) => (
              <Input
                {...a}
                inputMode="numeric"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            )}
          </Field>
          {s ? (
            <p className="text-muted text-sm">
              The next new form will be number{" "}
              <strong>{Math.max(Number(value) || 0, s.highestOnForms) + 1}</strong>.
            </p>
          ) : null}
          <Button type="submit" block disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </form>
      </Dialog>
    </>
  );
}
