"use client";

import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { env } from "@/config/env";
import { useAsync } from "@/hooks/use-async";
import { useSession } from "@/hooks/use-session";
import { apiRequest } from "@/lib/api/client";
import { ClassSetupForm } from "./class-setup";
import { ClassTeachers } from "./class-teachers";

interface ClassRow {
  id: string;
  name: string;
  stage: string;
  sections: { id: string; name: string; classTeacherId: string | null }[];
  subjects: { id: string; name: string }[];
}

const words = (t: string) =>
  t
    .split(/[,\s]+/)
    .map((n) => n.trim())
    .filter(Boolean);

/** Classes with their sections and subjects. The owner or principal can add and remove classes. */
export function Curriculum() {
  const { toast } = useToast();
  const role = useSession().user?.role;
  const canEdit = env.dataSource === "api" && (role === "school_owner" || role === "principal");
  const picksTeachers = canEdit;
  const classes = useAsync(() => apiRequest<ClassRow[]>("/classes"), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [text, setText] = useState<Record<string, string>>({});
  const [secText, setSecText] = useState<Record<string, string>>({});
  const [own, setOwn] = useState({ name: "", sections: "A" });

  const fail = (title: string, err: unknown) =>
    toast({
      title,
      description: err instanceof Error ? err.message : "Please try again.",
      tone: "error",
    });

  /** Runs one change, then reloads the list. */
  const change = async (what: string, run: () => Promise<unknown>) => {
    setBusy(what);
    try {
      await run();
      classes.reload();
    } catch (err) {
      fail("That didn’t work", err);
    } finally {
      setBusy(null);
    }
  };

  const deleteClass = (c: ClassRow) => {
    if (!window.confirm(`Delete ${c.name} with its sections and subjects? This cannot be undone.`))
      return;
    void change(c.id, () => apiRequest(`/classes/${c.id}`, { method: "DELETE" }));
  };
  const deleteSection = (c: ClassRow, s: { id: string; name: string }) => {
    if (!window.confirm(`Delete section ${s.name} of ${c.name}?`)) return;
    void change(s.id, () => apiRequest(`/classes/${c.id}/sections/${s.id}`, { method: "DELETE" }));
  };
  const addSection = (e: FormEvent, c: ClassRow) => {
    e.preventDefault();
    const names = words(secText[c.id] ?? "");
    if (!names.length) return;
    void change(c.id, async () => {
      await apiRequest(`/classes/${c.id}/sections`, { method: "POST", body: { names } });
      setSecText((t) => ({ ...t, [c.id]: "" }));
    });
  };
  const addOwn = (e: FormEvent) => {
    e.preventDefault();
    const name = own.name.trim();
    const sections = words(own.sections);
    if (!name || !sections.length) return;
    void change("own", async () => {
      await apiRequest("/classes", { method: "POST", body: { name, sections } });
      setOwn({ name: "", sections: "A" });
    });
  };

  const addSubjects = async (e: FormEvent, c: ClassRow) => {
    e.preventDefault();
    const names = (text[c.id] ?? "")
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean);
    if (!names.length) return;
    setBusy(c.id);
    try {
      await apiRequest(`/classes/${c.id}/subjects`, { method: "POST", body: { names } });
      setText((t) => ({ ...t, [c.id]: "" }));
      toast({ title: "Subjects saved", description: c.name });
      classes.reload();
    } catch (err) {
      fail("Couldn’t add the subjects", err);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Classes, subjects & syllabus"
        description="Each class with its sections and subjects."
      />
      {classes.error ? (
        <ErrorState message={classes.error.message} onRetry={classes.reload} />
      ) : !classes.data ? (
        <LoadingBlock />
      ) : classes.data.length === 0 ? (
        <Card className="max-w-xl">
          <p className="mb-3 text-sm">
            This school has no classes yet. Choose the ones your school has; you can add or remove
            classes later.
          </p>
          <ClassSetupForm onDone={classes.reload} />
        </Card>
      ) : (
        <div className="grid max-w-3xl gap-3">
          {canEdit ? (
            <Card>
              <details>
                <summary className="cursor-pointer text-sm font-semibold">Add classes</summary>
                <div className="mt-3 grid gap-5">
                  <ClassSetupForm onDone={classes.reload} submitLabel="Add these classes" />
                  <form
                    onSubmit={addOwn}
                    className="flex flex-wrap items-end gap-2 text-sm"
                    noValidate
                  >
                    <div className="grid gap-1">
                      <label htmlFor="own-name" className="font-semibold">
                        Or add a class of your own
                      </label>
                      <Input
                        id="own-name"
                        className="max-w-xs"
                        placeholder="For example Class 13 or Montessori"
                        autoComplete="off"
                        value={own.name}
                        onChange={(e) => setOwn((o) => ({ ...o, name: e.target.value }))}
                      />
                    </div>
                    <div className="grid gap-1">
                      <label htmlFor="own-sec" className="sr-only">
                        Sections
                      </label>
                      <Input
                        id="own-sec"
                        className="w-28"
                        placeholder="A, B"
                        autoComplete="off"
                        value={own.sections}
                        onChange={(e) => setOwn((o) => ({ ...o, sections: e.target.value }))}
                      />
                    </div>
                    <Button
                      type="submit"
                      variant="ghost"
                      disabled={busy === "own" || !own.name.trim()}
                    >
                      Add class
                    </Button>
                  </form>
                </div>
              </details>
            </Card>
          ) : null}
          {classes.data.map((c) => (
            <Card key={c.id} className="grid gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{c.name}</h2>
                <span className="text-muted flex flex-wrap items-center gap-1.5 text-sm">
                  Sections:
                  {c.sections.length === 0 ? " none" : null}
                  {c.sections.map((s) => (
                    <span
                      key={s.id}
                      className="bg-surface-muted inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                    >
                      {s.name}
                      {canEdit ? (
                        <button
                          type="button"
                          aria-label={`Delete section ${s.name} of ${c.name}`}
                          className="hover:text-bad px-0.5"
                          disabled={busy === s.id}
                          onClick={() => deleteSection(c, s)}
                        >
                          ×
                        </button>
                      ) : null}
                    </span>
                  ))}
                </span>
              </div>
              <p className="text-sm">
                {c.subjects.length ? (
                  c.subjects.map((s) => s.name).join(" · ")
                ) : (
                  <span className="text-muted">No subjects yet.</span>
                )}
              </p>
              {canEdit ? (
                <div className="flex flex-wrap items-center gap-2">
                  <form
                    onSubmit={(e) => addSection(e, c)}
                    className="flex items-center gap-2"
                    noValidate
                  >
                    <label htmlFor={`sec-${c.id}`} className="sr-only">
                      Add sections to {c.name}
                    </label>
                    <Input
                      id={`sec-${c.id}`}
                      className="w-32"
                      placeholder="Add section B"
                      autoComplete="off"
                      value={secText[c.id] ?? ""}
                      onChange={(e) => setSecText((t) => ({ ...t, [c.id]: e.target.value }))}
                    />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="sm"
                      disabled={busy === c.id || !secText[c.id]?.trim()}
                    >
                      Add section
                    </Button>
                  </form>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy === c.id}
                    onClick={() => deleteClass(c)}
                  >
                    Delete class
                  </Button>
                </div>
              ) : null}
              {picksTeachers ? (
                <ClassTeachers className={c.name} sections={c.sections} onSaved={classes.reload} />
              ) : null}
              <form
                onSubmit={(e) => addSubjects(e, c)}
                className="flex flex-wrap items-center gap-2"
                noValidate
              >
                <label htmlFor={`sub-${c.id}`} className="sr-only">
                  Add subjects to {c.name}
                </label>
                <Input
                  id={`sub-${c.id}`}
                  className="max-w-xs"
                  placeholder="Add subjects, separated by commas"
                  autoComplete="off"
                  value={text[c.id] ?? ""}
                  onChange={(e) => setText((t) => ({ ...t, [c.id]: e.target.value }))}
                />
                <Button
                  type="submit"
                  variant="ghost"
                  disabled={busy === c.id || !text[c.id]?.trim()}
                >
                  Add
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
