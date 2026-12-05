"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/hooks/use-session";
import { ApiError, apiRequest } from "@/lib/api/client";
import { rupees } from "../shared/format";

interface Head {
  id: string;
  name: string;
  gstPercent: number;
}
interface ClassRow {
  id: string;
  name: string;
  sections: { id: string; name: string; students?: number }[];
}
interface Summary {
  matched: number;
  skipped: number;
  toCreate: number;
  totalPayable: number;
  totalDiscount: number;
}

const BLANK = {
  target: "",
  title: "",
  amount: "",
  dueOn: "",
  discountPercent: "",
  discountReason: "",
  siblingDiscountPercent: "",
};
const CATEGORIES = ["General", "OBC", "SC", "ST", "EWS"];

/**
 * Fee heads (the kinds of fee the school charges) and raising a fee for a whole class or section.
 * The amount is entered when the fee is raised; students who already have that fee this year are
 * skipped, so raising it twice never bills anyone twice.
 */
export function FeeStructure() {
  const { toast } = useToast();
  const { user } = useSession();
  const canAddHead = user?.role === "school_owner" || user?.role === "principal";
  const [heads, setHeads] = useState<Head[] | null>(null);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [headName, setHeadName] = useState("");
  const [headGst, setHeadGst] = useState("0");
  const [headBusy, setHeadBusy] = useState(false);
  const [headErrors, setHeadErrors] = useState<Record<string, string[]>>({});

  const [form, setForm] = useState(BLANK);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [cats, setCats] = useState<string[]>([]);
  const [onlyTransport, setOnlyTransport] = useState(false);
  const [find, setFind] = useState("");
  const [found, setFound] = useState<
    { id: string; name: string; classSection: string; admissionNo: string }[]
  >([]);
  const [pick, setPick] = useState<{ id: string; name: string } | null>(null);
  const whole = form.target === "one" || form.target === "family";

  useEffect(() => {
    if (!whole || find.trim().length < 2) return;
    const t = setTimeout(() => {
      apiRequest<{ items: typeof found }>(
        `/students?q=${encodeURIComponent(find.trim())}&pageSize=8`,
      )
        .then((r) => setFound(r.items))
        .catch(() => setFound([]));
    }, 250);
    return () => clearTimeout(t);
  }, [find, whole]);

  const load = useCallback(async () => {
    try {
      const [h, c] = await Promise.all([
        apiRequest<{ items: Head[] }>("/fees/heads"),
        apiRequest<ClassRow[]>("/classes"),
      ]);
      setHeads(h.items);
      setClasses(c);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load.");
    }
  }, []);
  useEffect(() => {
    // Deferred so the first state update is not synchronous inside the effect.
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const addHead = async (e: FormEvent) => {
    e.preventDefault();
    setHeadBusy(true);
    setHeadErrors({});
    try {
      await apiRequest("/fees/heads", {
        method: "POST",
        body: { name: headName, gstPercent: Number(headGst || 0) },
      });
      setHeadName("");
      setHeadGst("0");
      toast({ title: "Fee head added" });
      await load();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setHeadErrors(err.fieldErrors);
      toast({
        title: "Couldn’t add it",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setHeadBusy(false);
    }
  };

  const set = (k: keyof typeof BLANK, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setSummary(null);
  };
  const bind = (k: keyof typeof BLANK) => ({
    value: form[k],
    onChange: (e: { target: { value: string } }) => set(k, e.target.value),
  });

  const run = async (preview: boolean) => {
    setBusy(true);
    setErrors({});
    try {
      const [kind, id] = form.target.split(":");
      const r = await apiRequest<Summary & { created?: number }>("/fees/invoices/generate", {
        method: "POST",
        body: {
          ...(whole
            ? { studentId: pick?.id, withSiblings: form.target === "family" }
            : kind === "c"
              ? { classId: id }
              : { sectionId: id }),
          title: form.title.trim(),
          amount: Number(form.amount),
          dueOn: form.dueOn,
          discountPercent: Number(form.discountPercent || 0),
          ...(form.discountReason.trim() ? { discountReason: form.discountReason.trim() } : {}),
          siblingDiscountPercent: Number(form.siblingDiscountPercent || 0),
          categories: cats,
          onlyTransport,
          preview,
        },
      });
      if (preview) setSummary(r);
      else {
        toast({
          title: "Fee raised",
          description: `${r.created ?? r.toCreate} invoices created.`,
        });
        setSummary(null);
        setForm(BLANK);
        setCats([]);
        setOnlyTransport(false);
      }
    } catch (err) {
      setSummary(null);
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      toast({
        title: preview ? "Couldn’t check" : "Couldn’t raise the fee",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const ready =
    form.target &&
    (!whole || pick) &&
    form.title.trim().length >= 2 &&
    Number(form.amount) > 0 &&
    form.dueOn;

  return (
    <>
      <PageHeader
        title="Fee structure"
        description="The kinds of fee your school charges, and raising a fee for a class, a section, one student or a whole family."
      />
      {loadError ? (
        <p role="alert" className="text-bad text-sm font-medium">
          {loadError}
        </p>
      ) : !heads ? (
        <LoadingBlock />
      ) : (
        <div className="grid max-w-3xl gap-6">
          <Card className="grid gap-4">
            <h2 className="text-lg font-semibold">Fee heads</h2>
            {heads.length === 0 ? (
              <p className="text-muted text-sm">
                No fee heads yet. Add the kinds of fee you charge, such as Tuition, Transport or
                Exam fee.
              </p>
            ) : (
              <ul className="divide-line divide-y text-sm">
                {heads.map((h) => (
                  <li key={h.id} className="flex justify-between py-2">
                    <span className="font-medium">{h.name}</span>
                    <span className="text-muted">
                      {h.gstPercent ? `GST ${h.gstPercent}%` : "No GST"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {canAddHead ? (
              <form
                onSubmit={addHead}
                className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end"
                noValidate
              >
                <Field id="fh-name" label="New fee head" error={headErrors.name?.[0]}>
                  {(a) => (
                    <Input
                      {...a}
                      autoComplete="off"
                      placeholder="Tuition"
                      value={headName}
                      onChange={(e) => setHeadName(e.target.value)}
                    />
                  )}
                </Field>
                <Field id="fh-gst" label="GST %" error={headErrors.gstPercent?.[0]}>
                  {(a) => (
                    <Input
                      {...a}
                      inputMode="numeric"
                      value={headGst}
                      onChange={(e) => setHeadGst(e.target.value)}
                    />
                  )}
                </Field>
                <Button type="submit" disabled={headBusy || headName.trim().length < 2}>
                  {headBusy ? "Adding…" : "Add"}
                </Button>
              </form>
            ) : (
              <p className="text-muted text-sm">The principal or owner adds new fee heads.</p>
            )}
          </Card>

          <Card className="grid gap-4">
            <h2 className="text-lg font-semibold">Raise a fee</h2>
            <p className="text-muted text-sm">
              Creates an invoice for every active student of the class or section you choose, or for
              one student, or for one student with their brothers and sisters. Students who already
              have a fee with the same title this year are skipped. Check the totals first; nothing
              is saved until you press Raise fee.
            </p>
            {classes.length === 0 ? (
              <p className="text-sm">
                This school has no classes yet. On the Students page press Add student; it offers to
                create the classes. Then come back here.
              </p>
            ) : (
              <div className="grid gap-4">
                <Field
                  id="rf-target"
                  label="Who is it for?"
                  required
                  error={errors.sectionId?.[0] ?? errors.classId?.[0]}
                >
                  {(a) => (
                    <Select {...a} {...bind("target")}>
                      <option value="">Choose who to bill</option>
                      <option value="one">One student</option>
                      <option value="family">A student with brothers and sisters</option>
                      {classes
                        .filter((c) => c.sections.some((s) => (s.students ?? 1) > 0))
                        .map((c) => (
                          <optgroup key={c.id} label={c.name}>
                            <option value={`c:${c.id}`}>Whole {c.name}</option>
                            {c.sections
                              .filter((s) => (s.students ?? 1) > 0)
                              .map((s) => (
                                <option key={s.id} value={`s:${s.id}`}>
                                  {c.name} · {s.name}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                    </Select>
                  )}
                </Field>
                {whole ? (
                  <div className="grid gap-2">
                    <Field
                      id="rf-find"
                      label="Find the student"
                      hint="Type a name or admission number."
                      error={errors.studentId?.[0]}
                    >
                      {(a) => (
                        <Input
                          {...a}
                          autoComplete="off"
                          value={find}
                          onChange={(e) => {
                            setFind(e.target.value);
                            setPick(null);
                            setSummary(null);
                          }}
                        />
                      )}
                    </Field>
                    {pick ? (
                      <p className="text-sm font-medium">
                        Selected: {pick.name}
                        {form.target === "family" ? " (and brothers and sisters)" : ""}
                      </p>
                    ) : (
                      <ul className="divide-line divide-y rounded-lg border text-sm">
                        {(find.trim().length < 2 ? [] : found).map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="hover:bg-surface-2 w-full px-3 py-2 text-left"
                              onClick={() => {
                                setPick({ id: s.id, name: s.name });
                                setSummary(null);
                              }}
                            >
                              {s.name} · {s.classSection} · {s.admissionNo}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
                <Field
                  id="rf-title"
                  label="Fee title"
                  required
                  hint="For example: Tuition term 1. The same title is never billed twice to a student."
                  error={errors.title?.[0]}
                >
                  {(a) => (
                    <>
                      <Input {...a} list="rf-heads" autoComplete="off" {...bind("title")} />
                      <datalist id="rf-heads">
                        {heads.map((h) => (
                          <option key={h.id} value={h.name} />
                        ))}
                      </datalist>
                    </>
                  )}
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id="rf-amount"
                    label="Amount per student (₹)"
                    required
                    error={errors.amount?.[0]}
                  >
                    {(a) => (
                      <Input {...a} inputMode="decimal" autoComplete="off" {...bind("amount")} />
                    )}
                  </Field>
                  <Field id="rf-due" label="Due date" required error={errors.dueOn?.[0]}>
                    {(a) => <Input {...a} type="date" {...bind("dueOn")} />}
                  </Field>
                </div>
                <fieldset className="grid gap-2">
                  <legend className="mb-1 text-sm font-semibold">
                    Which students?{" "}
                    <span className="text-muted font-normal">(leave blank for all)</span>
                  </legend>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {CATEGORIES.map((c) => (
                      <label key={c} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={cats.includes(c)}
                          onChange={(e) => {
                            setCats((l) =>
                              e.target.checked ? [...l, c] : l.filter((x) => x !== c),
                            );
                            setSummary(null);
                          }}
                        />
                        {c} category
                      </label>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={onlyTransport}
                      onChange={(e) => {
                        setOnlyTransport(e.target.checked);
                        setSummary(null);
                      }}
                    />
                    Only students who use the school bus (for a transport fee)
                  </label>
                  <p className="text-muted text-xs">
                    Different amount for each category or class? Raise the fee once for each, with
                    its own amount. Exam, lab and transport fees are separate fees with their own
                    titles, so a student pays only the ones that apply to them.
                  </p>
                </fieldset>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field id="rf-disc" label="Concession %" error={errors.discountPercent?.[0]}>
                    {(a) => (
                      <Input
                        {...a}
                        inputMode="decimal"
                        placeholder="0"
                        {...bind("discountPercent")}
                      />
                    )}
                  </Field>
                  <Field
                    id="rf-reason"
                    label="Concession reason"
                    error={errors.discountReason?.[0]}
                  >
                    {(a) => <Input {...a} autoComplete="off" {...bind("discountReason")} />}
                  </Field>
                  <Field
                    id="rf-sib"
                    label="Sibling extra %"
                    error={errors.siblingDiscountPercent?.[0]}
                  >
                    {(a) => (
                      <Input
                        {...a}
                        inputMode="decimal"
                        placeholder="0"
                        {...bind("siblingDiscountPercent")}
                      />
                    )}
                  </Field>
                </div>
                {summary ? (
                  <p role="status" className="text-sm">
                    {summary.matched} active students. {summary.toCreate} will get this fee
                    {summary.skipped ? `, ${summary.skipped} already have it` : ""}. Total payable{" "}
                    {rupees(summary.totalPayable)}
                    {summary.totalDiscount ? `, concessions ${rupees(summary.totalDiscount)}` : ""}.
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button variant="ghost" disabled={busy || !ready} onClick={() => run(true)}>
                    Check totals
                  </Button>
                  <Button
                    disabled={busy || !ready || !summary || summary.toCreate === 0}
                    onClick={() => run(false)}
                  >
                    {busy ? "Working…" : "Raise fee"}
                  </Button>
                </div>
                {!summary ? (
                  <p className="text-muted text-sm">
                    Press Check totals first. Raise fee turns on once the check finds students.
                  </p>
                ) : null}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
