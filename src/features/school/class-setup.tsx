"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { apiRequest } from "@/lib/api/client";

const PRE = ["Nursery", "LKG", "UKG"] as const;

const parseSections = (text: string) => [
  ...new Set(
    text
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean),
  ),
];

/**
 * Lets the owner or principal say which classes the school has: the pre-primary ones it runs, how far
 * the school goes, and the sections. Classes that already exist are kept.
 */
export function ClassSetupForm({
  onDone,
  submitLabel = "Create classes",
}: {
  onDone: () => void;
  submitLabel?: string;
}) {
  const { toast } = useToast();
  const [pre, setPre] = useState<string[]>([]);
  const [upTo, setUpTo] = useState("10");
  const [sections, setSections] = useState("A");
  const [busy, setBusy] = useState(false);

  const secs = parseSections(sections);
  const up = Number(upTo);
  const summary = [...pre, ...(up > 0 ? [up === 1 ? "Class 1" : `Class 1 to Class ${up}`] : [])];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!summary.length || !secs.length) return;
    setBusy(true);
    try {
      const r = await apiRequest<{ classesCreated: number; sectionsCreated: number }>(
        "/classes/standard",
        {
          method: "POST",
          body: {
            includePrePrimary: pre.length > 0,
            prePrimary: pre,
            upTo: up,
            sections: secs,
          },
        },
      );
      toast({
        title: "Classes saved",
        description: `${r.classesCreated} new class${r.classesCreated === 1 ? "" : "es"}, ${r.sectionsCreated} new section${r.sectionsCreated === 1 ? "" : "s"}.`,
      });
      onDone();
    } catch (err) {
      toast({
        title: "Couldn’t create the classes",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 text-sm" noValidate>
      <fieldset className="grid gap-2">
        <legend className="font-semibold">Pre-primary classes your school has</legend>
        <div className="flex flex-wrap gap-4">
          {PRE.map((n) => (
            <label key={n} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4"
                checked={pre.includes(n)}
                onChange={(e) =>
                  setPre((p) => (e.target.checked ? [...p, n] : p.filter((x) => x !== n)))
                }
              />
              {n}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2 sm:max-w-xs">
        <label htmlFor="cs-upto" className="font-semibold">
          The school goes up to
        </label>
        <Select id="cs-upto" value={upTo} onChange={(e) => setUpTo(e.target.value)}>
          <option value="0">No numbered classes</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              Class {i + 1}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-2 sm:max-w-xs">
        <label htmlFor="cs-sections" className="font-semibold">
          Sections in each class
        </label>
        <Input
          id="cs-sections"
          value={sections}
          onChange={(e) => setSections(e.target.value)}
          placeholder="A, B, C"
          autoComplete="off"
        />
      </div>
      <p className="text-muted">
        {summary.length
          ? `Will create ${summary.join(", ")}${secs.length ? `, section${secs.length > 1 ? "s" : ""} ${secs.join(", ")}` : ""}. You can add or remove classes later.`
          : "Choose at least one class."}
      </p>
      <div>
        <Button type="submit" disabled={busy || !summary.length || !secs.length}>
          {busy ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
