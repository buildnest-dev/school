"use client";

import { ArrowLeft } from "@/components/ui/icons";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { DevNote, PageHeader, useUnsavedWarning } from "@/components/shared/blocks";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { env } from "@/config/env";
import { apiRequest } from "@/lib/api/client";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import type { MarksSheet } from "@/types";
import { useServices } from "@/hooks/use-services";
import { cn } from "@/lib/utils";
import type { ScreenProps } from "../shared/planned-screen";
import { validateMark } from "./schemas";

interface ExamRow {
  id: string;
  name: string;
  kind: "mid" | "final";
  maxMarks: number;
  weightMarks: number | null;
  published: boolean;
}

/** Choose Mid-term or Final, pick the exam, or set up a new mid-term with its full marks. */
function ExamPicker({
  exams,
  examId,
  onPick,
  onCreated,
}: {
  exams: ExamRow[];
  examId: string;
  onPick: (id: string) => void;
  onCreated: () => void;
}) {
  const { toast } = useToast();
  const current = exams.find((e) => e.id === examId);
  const kind = current?.kind ?? "final";
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [full, setFull] = useState("");
  const [weight, setWeight] = useState("");
  const [busy, setBusy] = useState(false);
  const list = exams.filter((e) => e.kind === kind);
  const switchTo = (k: "mid" | "final") => {
    const first = exams.find((e) => e.kind === k);
    if (first) onPick(first.id);
    else if (k === "mid") setOpen(true);
  };
  const create = async () => {
    setBusy(true);
    try {
      const r = await apiRequest<{ id: string }>("/exams", {
        method: "POST",
        body: {
          name: name.trim(),
          kind: "mid",
          maxMarks: Number(full),
          ...(weight ? { weightMarks: Number(weight) } : {}),
        },
      });
      toast({ title: "Mid-term created" });
      setOpen(false);
      setName("");
      setFull("");
      setWeight("");
      onCreated();
      onPick(r.id);
    } catch (e) {
      toast({
        title: "Couldn’t create it",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="mb-5 grid gap-3">
      <div role="group" aria-label="Exam type" className="flex flex-wrap items-center gap-2">
        {(["mid", "final"] as const).map((k) => (
          <Button
            key={k}
            variant={kind === k ? "primary" : "ghost"}
            size="sm"
            onClick={() => switchTo(k)}
            aria-pressed={kind === k}
          >
            {k === "mid" ? "Mid-term" : "Final exam"}
          </Button>
        ))}
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
          + New mid-term
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="exam-pick" className="mb-1 block text-xs font-semibold">
            {kind === "mid" ? "Which mid-term" : "Which exam"}
          </label>
          <Select
            id="exam-pick"
            value={examId}
            onChange={(e) => onPick(e.target.value)}
            className="min-w-52"
          >
            {list.length === 0 ? <option value="">None yet</option> : null}
            {list.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} · out of {e.maxMarks}
              </option>
            ))}
          </Select>
        </div>
        {current ? (
          <p className="text-muted text-sm">
            Full marks <b className="text-ink">{current.maxMarks}</b>
            {current.kind === "mid"
              ? ` · counts ${current.weightMarks ?? current.maxMarks} marks in the final result`
              : " · the mid-term marks are added in when results are made"}
          </p>
        ) : null}
      </div>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="New mid-term"
        description="Mid-terms are added into the final exam’s total."
      >
        <div className="grid gap-4">
          <Field id="mt-name" label="Name" hint="For example: Mid-term 1">
            {(a) => <Input {...a} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <Field
            id="mt-full"
            label="Full marks"
            hint="Teachers will enter marks out of this, like 0/25."
          >
            {(a) => (
              <Input
                {...a}
                inputMode="numeric"
                value={full}
                onChange={(e) => setFull(e.target.value)}
              />
            )}
          </Field>
          <Field
            id="mt-weight"
            label="Marks it adds to the final total (optional)"
            hint="Leave blank to add all of its full marks."
          >
            {(a) => (
              <Input
                {...a}
                inputMode="numeric"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            )}
          </Field>
          <Button disabled={busy || name.trim().length < 2 || !(Number(full) > 0)} onClick={create}>
            {busy ? "Creating…" : "Create mid-term"}
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}

export function MarksPick() {
  const s = useServices();
  const params = useSearchParams();
  const router = useRouter();
  const live = env.dataSource === "api";
  const exams = useAsync(
    () => (live ? apiRequest<ExamRow[]>("/exams") : Promise.resolve([] as ExamRow[])),
    [live],
  );
  const wanted = params.get("exam") ?? "";
  const list = exams.data ?? [];
  const examId = list.some((e) => e.id === wanted)
    ? wanted
    : (list.find((e) => e.kind === "final")?.id ?? list[0]?.id ?? "");
  const data = useAsync(async () => {
    if (live && !exams.data) return [];
    const classes = await s.teacher.classes();
    const sheets = await Promise.all(
      classes.map((c) => s.marks.getSheet(c.id, examId || undefined)),
    );
    return classes.map((c, i) => ({ ...c, sheet: sheets[i] }));
  }, [s, examId, exams.data]);
  const pick = (id: string) => router.replace(`/teacher/marks?exam=${id}`);
  return (
    <>
      <PageHeader title="Enter Marks" description="Choose the exam, then a class to enter marks." />
      {live && exams.data ? (
        <ExamPicker exams={list} examId={examId} onPick={pick} onCreated={exams.reload} />
      ) : null}
      {data.error ? (
        <ErrorState message={data.error.message} onRetry={data.reload} />
      ) : !data.data ? (
        <LoadingBlock />
      ) : data.data.length === 0 ? (
        <EmptyState
          title="No class to enter marks for"
          hint="You can enter marks only for the classes and subjects you teach. Ask the principal to assign them to you in Classes, subjects & syllabus."
        />
      ) : (
        <ul className="grid gap-3">
          {data.data.map((c) => (
            <li key={c.id}>
              <Card className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold">
                    {c.label} · {c.subject}
                  </p>
                  <p className="text-muted text-sm">
                    {c.sheet?.assessment ?? "Marks"} · out of {c.sheet?.maxMarks ?? 50}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={c.sheet?.status ?? "draft"} />
                  <Button asChild>
                    <Link href={`/teacher/marks/${c.id}${examId ? `?exam=${examId}` : ""}`}>
                      {c.sheet?.status === "submitted" ? "View" : "Enter Marks"}
                    </Link>
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function MarksClass({ params }: ScreenProps) {
  const classId = params.classId ?? "";
  const s = useServices();
  const examId = useSearchParams().get("exam") ?? undefined;
  const sheet = useAsync(() => s.marks.getSheet(classId, examId), [s, classId, examId]);
  if (sheet.error) return <ErrorState message={sheet.error.message} onRetry={sheet.reload} />;
  if (sheet.loading && !sheet.data) return <LoadingBlock />;
  if (!sheet.data)
    return (
      <EmptyState
        title="Class not found"
        action={
          <Button asChild variant="ghost">
            <Link href="/teacher/marks">Back to classes</Link>
          </Button>
        }
      />
    );
  // Keyed by class: editor state is initialised from the loaded sheet instead of synced by an effect.
  return <MarksEditor key={`${classId}:${sheet.data.examId ?? ""}`} data={sheet.data} />;
}

function MarksEditor({ data }: { data: MarksSheet }) {
  const classId = data.classId;
  const sheet = { data };
  const s = useServices();
  const router = useRouter();
  const { toast } = useToast();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      data.roster.map((r) => [r.id, data.marks[r.id] == null ? "" : String(data.marks[r.id])]),
    ),
  );
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [leave, setLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submittedNow, setSubmittedNow] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  useUnsavedWarning(dirty);

  const max = data.maxMarks;
  const errors = useMemo(
    () => Object.fromEntries(Object.entries(values).map(([id, v]) => [id, validateMark(v, max)])),
    [values, max],
  );
  const invalid = Object.values(errors).filter(Boolean).length;
  const missing = Object.values(values).filter((v) => v.trim() === "").length;
  const submitted = data.status === "submitted" || submittedNow;

  const toNumbers = () =>
    Object.fromEntries(
      Object.entries(values).map(([id, v]) => [id, v.trim() === "" ? null : Number(v)]),
    );
  const persist = async (submit: boolean) => {
    setBusy(true);
    try {
      const res = await s.marks.save(classId, toNumbers(), submit, data.examId);
      setDirty(false);
      if (submit) {
        setSubmittedNow(true);
        setConfirm(false);
      }
      toast({ title: submit ? "Marks submitted" : "Draft kept", description: res.message });
    } catch (e) {
      toast({
        title: "Couldn’t save",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };
  const trySubmit = () => {
    setShowErrors(true);
    if (invalid > 0 || missing > 0) {
      toast({
        title: "Please fix the marks first",
        description: invalid
          ? `${invalid} mark${invalid > 1 ? "s" : ""} need correcting.`
          : `${missing} student${missing > 1 ? "s have" : " has"} no mark yet.`,
        tone: "error",
      });
      document.querySelector<HTMLElement>("[data-invalid='true'], [data-empty='true']")?.focus();
      return;
    }
    setConfirm(true);
  };
  const back = () =>
    dirty
      ? setLeave(true)
      : router.push(`/teacher/marks${data.examId ? `?exam=${data.examId}` : ""}`);

  return (
    <>
      <button
        type="button"
        onClick={back}
        className="text-muted hover:text-ink mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> All classes
      </button>
      <PageHeader
        title={`Marks · ${sheet.data.classLabel}`}
        description={`${sheet.data.subject} · ${sheet.data.assessment}${sheet.data.kind === "mid" ? " (mid-term)" : ""} · full marks ${max}`}
        actions={<StatusBadge status={submitted ? "submitted" : "draft"} />}
      />

      {submitted ? (
        <div
          role="status"
          className="border-ok/50 mb-4 rounded-lg border bg-[#e3f1ea] p-4 font-semibold text-[#1d5a41]"
        >
          Marks have been submitted for review. To correct a mark, ask the principal to reopen them
          from Results overview.
        </div>
      ) : null}

      <ul className="border-line bg-surface divide-line grid divide-y rounded-lg border">
        {sheet.data.roster.map((r) => {
          const err = errors[r.id];
          const empty = (values[r.id] ?? "").trim() === "";
          const id = `mark-${r.id}`;
          return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <label htmlFor={id} className="text-base font-semibold">
                <span className="text-muted mr-2 text-sm tabular-nums">{r.rollNo}</span>
                {r.name}
              </label>
              <div className="text-right">
                <div className="flex items-center gap-2">
                  <input
                    id={id}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0"
                    disabled={submitted}
                    value={values[r.id] ?? ""}
                    data-invalid={err ? "true" : undefined}
                    data-empty={showErrors && empty ? "true" : undefined}
                    aria-invalid={err ? true : undefined}
                    aria-describedby={err ? `${id}-err` : undefined}
                    onChange={(e) => {
                      setValues((v) => ({ ...v, [r.id]: e.target.value }));
                      setDirty(true);
                    }}
                    className={cn(
                      "min-h-11 w-24 rounded-md border bg-white px-3 text-right text-base tabular-nums",
                      err ? "border-bad" : showErrors && empty ? "border-warn" : "border-[#bdb5a4]",
                      "disabled:bg-paper-2",
                    )}
                  />
                  <span className="text-muted text-sm">/ {max}</span>
                </div>
                {err ? (
                  <p id={`${id}-err`} role="alert" className="text-bad mt-1 text-xs font-medium">
                    {err}
                  </p>
                ) : showErrors && empty ? (
                  <p className="mt-1 text-xs font-medium text-[#7d4a08]">Needs a mark</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {!submitted ? (
        <div className="border-line bg-paper sticky bottom-16 z-20 mt-5 flex flex-wrap items-center justify-between gap-3 border-t py-3 lg:bottom-0">
          <p className="text-muted text-sm" aria-live="polite">
            {missing} still to enter{dirty ? " · unsaved changes" : ""}
          </p>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              disabled={busy || !dirty || invalid > 0}
              onClick={() => persist(false)}
            >
              Save draft
            </Button>
            <Button disabled={busy} onClick={trySubmit} className="min-h-12 px-6">
              Submit marks
            </Button>
          </div>
        </div>
      ) : null}
      <div className="mt-4">
        <DevNote>
          Saving here updates the development mock only. Nothing is stored on a server and no one
          reviews it.
        </DevNote>
      </div>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Submit these marks?"
        description={`All ${sheet.data.roster.length} students have a mark. After submitting, the marks go for review. Only the principal can reopen them for changes.`}
        confirmLabel="Yes, submit"
        busy={busy}
        onConfirm={() => persist(true)}
      />
      <ConfirmDialog
        open={leave}
        onOpenChange={setLeave}
        title="Leave without saving?"
        description="You have marks that haven’t been saved. If you leave now, they will be lost."
        confirmLabel="Leave without saving"
        cancelLabel="Keep entering"
        onConfirm={() => router.push(`/teacher/marks${data.examId ? `?exam=${data.examId}` : ""}`)}
      />
    </>
  );
}
