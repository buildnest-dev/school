"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Info } from "@/components/ui/icons";
import { LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/hooks/use-session";
import { ApiError, apiRequest } from "@/lib/api/client";
import { cn } from "@/lib/utils";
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
const SUGGESTED_HEADS = ["Tuition", "Transport", "Exam Fee", "Library", "Sports"];

const cardCls =
  "rounded-2xl border border-black/[0.08] bg-white p-5 shadow-[0_6px_24px_-16px_rgba(11,45,31,0.16)] sm:p-6";

const inputCls =
  "h-11 w-full rounded-xl border border-black/[0.12] bg-white px-3.5 text-sm text-[#142019] placeholder:text-[#86908a] transition-colors focus:border-[#187952] focus:outline-none focus:ring-2 focus:ring-[#187952]/15";

const labelCls = "text-[0.8rem] font-semibold text-[#1f2c25]";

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
    <div className="grid w-full gap-5">
      <div>
        <Link
          href="/school/fees"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-3.5 text-xs font-semibold text-[#1b241f] shadow-[0_2px_8px_-4px_rgba(11,45,31,0.1)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c]"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Fee collection
        </Link>
      </div>

      <div>
        <h1 className="font-sans text-[1.65rem] leading-tight font-bold tracking-tight text-[#142019]">
          Fee structure
        </h1>
        <p className="mt-1 text-sm text-[#66706a]">
          Manage the kinds of fee your school charges, and raise fee invoices for a class, section,
          individual student, or entire families.
        </p>
      </div>

      {loadError ? (
        <p role="alert" className="text-bad text-sm font-medium">
          {loadError}
        </p>
      ) : !heads ? (
        <LoadingBlock />
      ) : (
        <div className="grid w-full items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Left Card: Fee heads */}
          <section className={cn(cardCls, "grid gap-4")}>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-[1.05rem] font-bold text-[#142019]">Fee heads</h2>
                <span className="rounded-full bg-[#edf1ee] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#4e5b53]">
                  {heads.length} Added
                </span>
              </div>
              <p className="mt-1 text-xs text-[#66706a]">
                Add the kinds of fee you charge, such as Tuition, Transport, Exam fee, Library fee,
                or Admission fee.
              </p>
            </div>

            {heads.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#ece6d9] bg-[#f8f6f0] px-3.5 py-2.5 text-xs text-[#5d5646]">
                <Info className="size-4 flex-none text-[#a58642]" aria-hidden="true" />
                No fee heads yet. Add your first fee head below.
              </div>
            ) : (
              <ul className="divide-y divide-black/[0.06] rounded-xl border border-black/[0.07] bg-[#f9fbfa] px-4 text-sm">
                {heads.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="font-semibold text-[#142019]">{h.name}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[0.68rem] font-medium text-[#5c6861] ring-1 ring-black/[0.08]">
                      {h.gstPercent ? `GST ${h.gstPercent}%` : "No GST"}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {canAddHead ? (
              <form
                onSubmit={addHead}
                className="grid gap-3 sm:grid-cols-[1fr_6.5rem_auto] sm:items-end"
                noValidate
              >
                <div className="grid gap-1.5">
                  <label htmlFor="fh-name" className={labelCls}>
                    New fee head name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="fh-name"
                    autoComplete="off"
                    placeholder="e.g., Tuition, Transport, Exam fee"
                    value={headName}
                    onChange={(e) => setHeadName(e.target.value)}
                    className={cn(inputCls, headErrors.name && "border-red-500")}
                  />
                  {headErrors.name?.[0] ? (
                    <p className="text-xs text-red-600">{headErrors.name[0]}</p>
                  ) : null}
                </div>

                <div className="grid gap-1.5">
                  <label htmlFor="fh-gst" className={labelCls}>
                    GST %
                  </label>
                  <div className="relative">
                    <input
                      id="fh-gst"
                      inputMode="numeric"
                      value={headGst}
                      onChange={(e) => setHeadGst(e.target.value)}
                      className={cn(inputCls, "pr-8 tabular-nums", headErrors.gstPercent && "border-red-500")}
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-[#7b847e]">
                      %
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={headBusy || headName.trim().length < 2}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-[#187952] px-4 text-xs font-semibold whitespace-nowrap text-white shadow-[0_6px_14px_-8px_rgba(24,121,82,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#11593c] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {headBusy ? "Adding…" : "+ Add Fee Head"}
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#66706a]">The principal or owner adds new fee heads.</p>
            )}

            {canAddHead ? (
              <div className="border-t border-black/[0.06] pt-3.5">
                <p className="mb-2 text-xs font-semibold text-[#3f4b44]">
                  {heads.length === 0 ? "Quick add" : "Suggestions"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_HEADS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setHeadName(name)}
                      className="rounded-full border border-black/[0.1] bg-[#f7f9f8] px-3 py-1 text-xs font-medium text-[#3b4740] transition-colors hover:border-[#187952] hover:bg-[#e6f4ee] hover:text-[#11593c]"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {/* Right Card: Raise a fee */}
          <section className={cn(cardCls, "grid gap-4")}>
            <div>
              <h2 className="text-[1.05rem] font-bold text-[#142019]">Raise a fee</h2>
              <p className="mt-1 text-xs text-[#66706a]">
                Creates an invoice for every active student of the chosen class or section. Students
                with existing fees of the same title this year are skipped.
              </p>
            </div>

            {classes.length === 0 ? (
              <p className="rounded-xl border border-black/[0.07] bg-[#f8faf9] p-4 text-sm text-[#4e5b53]">
                This school has no classes yet. On the Students page press Add student; it offers to
                create the classes. Then come back here.
              </p>
            ) : (
              <div className="grid gap-4">
                <div className="grid gap-1.5">
                  <label htmlFor="rf-target" className={labelCls}>
                    Who is it for? <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="rf-target"
                    {...bind("target")}
                    className={cn(
                      inputCls,
                      (errors.sectionId?.[0] || errors.classId?.[0]) && "border-red-500",
                    )}
                  >
                    <option value="">Choose who to bill (Class, Section, Student…)</option>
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
                  </select>
                  {errors.sectionId?.[0] ?? errors.classId?.[0] ? (
                    <p className="text-xs text-red-600">
                      {errors.sectionId?.[0] ?? errors.classId?.[0]}
                    </p>
                  ) : null}
                </div>

                {whole ? (
                  <div className="grid gap-2">
                    <div className="grid gap-1.5">
                      <label htmlFor="rf-find" className={labelCls}>
                        Find the student
                      </label>
                      <input
                        id="rf-find"
                        autoComplete="off"
                        placeholder="Type a name or admission number"
                        value={find}
                        onChange={(e) => {
                          setFind(e.target.value);
                          setPick(null);
                          setSummary(null);
                        }}
                        className={inputCls}
                      />
                    </div>
                    {pick ? (
                      <p className="text-xs font-semibold text-[#177a52]">
                        Selected: {pick.name}
                        {form.target === "family" ? " (and brothers and sisters)" : ""}
                      </p>
                    ) : find.trim().length >= 2 && found.length > 0 ? (
                      <ul className="divide-y divide-black/[0.06] rounded-xl border border-black/[0.08] bg-[#f9fbfa] text-sm">
                        {found.map((s) => (
                          <li key={s.id}>
                            <button
                              type="button"
                              className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#1b241f] hover:bg-[#e6f4ee]"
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
                    ) : null}
                  </div>
                ) : null}

                <div className="grid gap-1.5">
                  <label htmlFor="rf-title" className={labelCls}>
                    Fee title <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="rf-title"
                    list="rf-heads"
                    autoComplete="off"
                    placeholder="e.g., Tuition Term 1, Annual Charges, Exam Fee"
                    {...bind("title")}
                    className={cn(inputCls, errors.title && "border-red-500")}
                  />
                  <datalist id="rf-heads">
                    {heads.map((h) => (
                      <option key={h.id} value={h.name} />
                    ))}
                  </datalist>
                  <p className="text-[0.72rem] text-[#6f7a73]">
                    The same title is never billed twice to a student.
                  </p>
                  {errors.title?.[0] ? (
                    <p className="text-xs text-red-600">{errors.title[0]}</p>
                  ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <label htmlFor="rf-amount" className={labelCls}>
                      Amount per student (₹) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-[#7b847e]">
                        ₹
                      </span>
                      <input
                        id="rf-amount"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="Enter amount"
                        {...bind("amount")}
                        className={cn(inputCls, "pl-8 tabular-nums", errors.amount && "border-red-500")}
                      />
                    </div>
                  </div>
                  <div className="grid gap-1.5">
                    <label htmlFor="rf-due" className={labelCls}>
                      Due date <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="rf-due"
                      type="date"
                      {...bind("dueOn")}
                      className={cn(inputCls, errors.dueOn && "border-red-500")}
                    />
                  </div>
                </div>

                <fieldset className="grid gap-2.5">
                  <legend className={labelCls}>
                    Applicable Student Categories{" "}
                    <span className="font-normal text-[#6f7a73]">(leave blank for all):</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => {
                      const active = cats.includes(c);
                      return (
                        <label
                          key={c}
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                            active
                              ? "border-[#187952] bg-[#e6f4ee] text-[#11593c]"
                              : "border-black/[0.1] bg-white text-[#39453e] hover:border-[#187952]/50",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) => {
                              setCats((l) =>
                                e.target.checked ? [...l, c] : l.filter((x) => x !== c),
                              );
                              setSummary(null);
                            }}
                            className="accent-[#187952]"
                          />
                          {c} category
                        </label>
                      );
                    })}
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#39453e]">
                    <input
                      type="checkbox"
                      checked={onlyTransport}
                      onChange={(e) => {
                        setOnlyTransport(e.target.checked);
                        setSummary(null);
                      }}
                      className="accent-[#187952]"
                    />
                    Only students who use the school bus (for a transport fee)
                  </label>
                </fieldset>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="grid gap-1.5">
                    <label htmlFor="rf-disc" className={labelCls}>
                      Concession %
                    </label>
                    <input
                      id="rf-disc"
                      inputMode="decimal"
                      placeholder="0"
                      {...bind("discountPercent")}
                      className={cn(inputCls, "tabular-nums")}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label htmlFor="rf-reason" className={labelCls}>
                      Concession reason
                    </label>
                    <input
                      id="rf-reason"
                      autoComplete="off"
                      placeholder="e.g., Merit, Financial Aid"
                      {...bind("discountReason")}
                      className={inputCls}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <label htmlFor="rf-sib" className={labelCls}>
                      Sibling extra %
                    </label>
                    <input
                      id="rf-sib"
                      inputMode="decimal"
                      placeholder="0"
                      {...bind("siblingDiscountPercent")}
                      className={cn(inputCls, "tabular-nums")}
                    />
                  </div>
                </div>

                {summary ? (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-[#b8dfc9] bg-[#eef8f3] px-4 py-3 text-xs text-[#124530]"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 flex-none text-[#187952]" aria-hidden="true" />
                    <p>
                      <strong>{summary.matched}</strong> active students matched ·{" "}
                      <strong>{summary.toCreate}</strong> will receive this fee
                      {summary.skipped ? `, ${summary.skipped} already have it` : ""}. Total payable{" "}
                      <strong>{rupees(summary.totalPayable)}</strong>
                      {summary.totalDiscount
                        ? ` (concessions ${rupees(summary.totalDiscount)})`
                        : ""}
                      .
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={busy || !ready}
                    onClick={() => run(true)}
                    className="inline-flex h-10 items-center rounded-xl border border-black/[0.14] bg-white px-4 text-xs font-semibold text-[#1b241f] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Check totals
                  </button>
                  <button
                    type="button"
                    disabled={busy || !ready || !summary || summary.toCreate === 0}
                    onClick={() => run(false)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#187952] px-5 text-xs font-semibold text-white shadow-[0_6px_14px_-8px_rgba(24,121,82,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#11593c] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    {busy ? "Working…" : "Raise fee"}
                  </button>
                </div>

                {!summary ? (
                  <p className="text-[0.72rem] text-[#6f7a73]">
                    Press Check totals first. ‘Raise fee’ activates once totals are verified.
                  </p>
                ) : null}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
