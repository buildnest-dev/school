"use client";

import { useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { useAsync } from "@/hooks/use-async";
import { ApiError, apiRequest } from "@/lib/api/client";
import { fmtDate } from "../shared/format";
import { PARENT_CARD, PARENT_PRIMARY_BTN, ParentSectionHeader } from "./ui";

interface Query {
  id: string;
  subject: string;
  body: string;
  reply: string;
  assignedTo: string;
  status: string;
  openedOn: string;
}

/** A parent asks the school a question and sees the answer here. */
export function AskSchool() {
  const { toast } = useToast();
  const list = useAsync(
    () => apiRequest<{ items: Query[] }>("/parent-queries").then((r) => r.items),
    [],
  );
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await apiRequest("/parent-queries", { method: "POST", body: { subject, body } });
      toast({ title: "Sent", description: "The school will reply here." });
      setSubject("");
      setBody("");
      list.reload();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      toast({
        title: "Couldn’t send",
        description: err instanceof Error ? err.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5">
      <ParentSectionHeader
        title="Ask the school"
        description="Send a question to the school office. Replies show up below."
      />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={PARENT_CARD}>
          <div className="mb-4">
            <h2 className="text-[1rem] font-bold text-[#142019]">New question</h2>
            <p className="text-xs text-[#66706a]">Write to the school administration office.</p>
          </div>
          <form onSubmit={send} className="grid gap-4" noValidate>
            <Field id="aq-subject" label="Subject" required error={errors.subject?.[0]}>
              {(a) => (
                <Input
                  {...a}
                  autoComplete="off"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="border-[#E5E7EB] bg-[#F6F7F4]/50"
                />
              )}
            </Field>
            <Field id="aq-body" label="Your question" required error={errors.body?.[0]}>
              {(a) => (
                <Textarea
                  {...a}
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="border-[#E5E7EB] bg-[#F6F7F4]/50"
                />
              )}
            </Field>
            <div>
              <button type="submit" disabled={busy} className={PARENT_PRIMARY_BTN}>
                {busy ? "Sending…" : "Send to the school"}
              </button>
            </div>
          </form>
        </section>

        <section className={PARENT_CARD}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[1rem] font-bold text-[#142019]">Your questions</h2>
              <p className="text-xs text-[#66706a]">Replies from the school office</p>
            </div>
            {list.data ? (
              <span className="rounded-full bg-[#F6F7F4] px-2.5 py-0.5 text-[0.7rem] font-semibold text-[#55615a]">
                {list.data.length}
              </span>
            ) : null}
          </div>
          {list.error ? (
            <ErrorState message={list.error.message} onRetry={list.reload} />
          ) : !list.data ? (
            <LoadingBlock />
          ) : list.data.length === 0 ? (
            <EmptyState
              title="No questions yet"
              hint="Anything you send appears here with the reply."
            />
          ) : (
            <ul className="grid gap-3">
              {list.data.map((q) => (
                <li
                  key={q.id}
                  className="grid gap-2 rounded-xl border border-[#E5E7EB] bg-[#F6F7F4]/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#142019]">{q.subject}</span>
                    <StatusBadge status={q.status} />
                  </div>
                  <p className="text-sm text-[#3f4a43]">{q.body}</p>
                  <p className="text-xs text-[#66706a]">Sent {fmtDate(q.openedOn)}</p>
                  {q.reply && (
                    <p className="rounded-xl border border-[#d6eadf] bg-[#eef7f2] p-3 text-sm text-[#143024]">
                      <span className="font-semibold">Reply: </span>
                      {q.reply}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
