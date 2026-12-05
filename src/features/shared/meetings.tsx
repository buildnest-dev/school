"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { todayIso } from "@/config/env";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { fmtDate } from "./format";

export interface Meeting {
  id: string;
  studentName: string;
  parentName: string;
  withName: string;
  withRole: string;
  reason: string;
  date: string;
  time: string;
  status: string;
  replyDate: string | null;
  replyTime: string | null;
  replyNote: string | null;
}

const LABEL: Record<string, string> = {
  requested: "Waiting for reply",
  accepted: "Confirmed",
  rescheduled: "New time suggested",
  declined: "Declined",
  cancelled: "Cancelled",
};

function useAnswer(reload: () => void) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const send = async (id: string, body: Record<string, unknown>) => {
    setBusy(true);
    try {
      await apiRequest(`/meeting-requests/${id}`, { method: "PATCH", body });
      toast({ title: "Saved" });
      reload();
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
  return { send, busy };
}

function StaffRow({
  m,
  send,
  busy,
}: {
  m: Meeting;
  send: ReturnType<typeof useAnswer>["send"];
  busy: boolean;
}) {
  const [suggest, setSuggest] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const open = m.status === "requested" || m.status === "rescheduled";
  return (
    <Card className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">
            {m.parentName} · parent of {m.studentName}
          </p>
          <p className="text-muted text-sm">
            Would like {fmtDate(m.date)} at {m.time}
            {m.withRole === "teacher" ? "" : ` · with ${m.withName}`}
          </p>
          <p className="mt-1 text-sm">“{m.reason}”</p>
          {m.status === "rescheduled" && m.replyDate ? (
            <p className="text-muted mt-1 text-sm">
              You suggested {fmtDate(m.replyDate)} at {m.replyTime}. Waiting for the parent.
            </p>
          ) : null}
        </div>
        <StatusBadge status={m.status === "accepted" ? "confirmed" : m.status} />
      </div>
      {open ? (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            {m.status === "requested" ? (
              <Button size="sm" disabled={busy} onClick={() => send(m.id, { action: "available" })}>
                I am available
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" onClick={() => setSuggest((v) => !v)}>
              I am not available then
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => send(m.id, { action: "decline" })}
            >
              Decline
            </Button>
          </div>
          {suggest ? (
            <div className="grid gap-3 sm:grid-cols-[10rem_10rem_1fr_auto] sm:items-end">
              <Field id={`ms-d-${m.id}`} label="I am free on">
                {(a) => (
                  <Input
                    {...a}
                    type="date"
                    min={todayIso()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                )}
              </Field>
              <Field id={`ms-t-${m.id}`} label="At">
                {(a) => (
                  <Input
                    {...a}
                    placeholder="11:30 am"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                )}
              </Field>
              <Field id={`ms-n-${m.id}`} label="Note (optional)">
                {(a) => <Input {...a} value={note} onChange={(e) => setNote(e.target.value)} />}
              </Field>
              <Button
                disabled={busy || time.trim().length < 2}
                onClick={() =>
                  send(m.id, { action: "unavailable", date, time, ...(note ? { note } : {}) })
                }
              >
                Send new time
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

/** The principal's or a teacher's list of meeting requests, with one-tap answers. */
export function MeetingInbox({ standalone = false }: { standalone?: boolean }) {
  const d = useAsync(() => apiRequest<{ items: Meeting[] }>("/meeting-requests"), []);
  const { send, busy } = useAnswer(d.reload);
  const body = d.error ? (
    <ErrorState message={d.error.message} onRetry={d.reload} />
  ) : !d.data ? (
    <LoadingBlock />
  ) : d.data.items.length === 0 ? (
    <EmptyState
      title="No meeting requests"
      hint="When a parent asks to meet you, it appears here."
    />
  ) : (
    <ul className="grid max-w-3xl gap-3">
      {d.data.items.map((m) => (
        <li key={m.id}>
          <StaffRow m={m} send={send} busy={busy} />
        </li>
      ))}
    </ul>
  );
  return standalone ? (
    <>
      <PageHeader
        title="Parent meetings"
        description="Parents ask to meet you. Say you are available, or suggest another time."
      />
      {body}
    </>
  ) : (
    <section className="mb-8">
      <h2 className="mb-3 text-xl">Meeting requests from parents</h2>
      {body}
    </section>
  );
}

interface Person {
  id: string;
  name: string;
  note: string;
}
interface Child {
  id: string;
  name: string;
}

/** A parent asks to meet the principal or a teacher and follows the answer. */
export function ParentMeetingRequests() {
  const { toast } = useToast();
  const list = useAsync(() => apiRequest<{ items: Meeting[] }>("/meeting-requests"), []);
  const people = useAsync(() => apiRequest<Person[]>("/meeting-requests/people"), []);
  const kids = useAsync(() => apiRequest<Child[]>("/me/children"), []);
  const { send, busy } = useAnswer(list.reload);
  const [who, setWho] = useState("principal");
  const [child, setChild] = useState("");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(todayIso());
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);
  const kid = child || kids.data?.[0]?.id || "";
  const submit = async () => {
    setSaving(true);
    try {
      await apiRequest("/meeting-requests", {
        method: "POST",
        body: { studentId: kid, with: who, reason, date, time },
      });
      toast({ title: "Request sent", description: "You will be told when they reply." });
      setReason("");
      setTime("");
      list.reload();
    } catch (e) {
      toast({
        title: "Couldn’t send the request",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="mb-8 grid max-w-2xl gap-4">
      <Card className="grid gap-4">
        <CardHeader
          title="Ask for a meeting"
          hint="Choose who you want to meet and when. They reply “I am available”, or tell you when they will be."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="mr-with" label="Meet">
            {(a) => (
              <Select {...a} value={who} onChange={(e) => setWho(e.target.value)}>
                {(people.data ?? [{ id: "principal", name: "Principal", note: "" }]).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.note ? ` · ${p.note}` : ""}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {kids.data && kids.data.length > 1 ? (
            <Field id="mr-child" label="About which child">
              {(a) => (
                <Select {...a} value={kid} onChange={(e) => setChild(e.target.value)}>
                  {kids.data!.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          ) : null}
          <Field id="mr-date" label="Day you can come">
            {(a) => (
              <Input
                {...a}
                type="date"
                min={todayIso()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            )}
          </Field>
          <Field id="mr-time" label="Time">
            {(a) => (
              <Input
                {...a}
                placeholder="10:30 am"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            )}
          </Field>
        </div>
        <Field id="mr-why" label="What is it about?">
          {(a) => (
            <Textarea
              {...a}
              className="min-h-20"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </Field>
        <div>
          <Button
            disabled={saving || !kid || reason.trim().length < 3 || time.trim().length < 2}
            onClick={submit}
          >
            {saving ? "Sending…" : "Send request"}
          </Button>
        </div>
      </Card>
      {list.data && list.data.items.length ? (
        <div className="grid gap-3">
          <h2 className="text-xl">Your requests</h2>
          {list.data.items.map((m) => (
            <Card key={m.id} className="grid gap-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {m.withName} · {m.studentName}
                  </p>
                  <p className="text-muted text-sm">
                    You asked for {fmtDate(m.date)} at {m.time}
                  </p>
                </div>
                <StatusBadge status={m.status === "accepted" ? "confirmed" : m.status} />
              </div>
              <p className="text-sm">
                {m.status === "accepted"
                  ? `${m.withName} is available. See you on ${fmtDate(m.date)} at ${m.time}.`
                  : m.status === "rescheduled" && m.replyDate
                    ? `${m.withName} is not free then. They will be available on ${fmtDate(m.replyDate)} at ${m.replyTime}.${m.replyNote ? ` “${m.replyNote}”` : ""}`
                    : (LABEL[m.status] ?? m.status)}
              </p>
              {m.status === "rescheduled" ? (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => send(m.id, { action: "accept" })}
                  >
                    Accept new time
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => send(m.id, { action: "cancel" })}
                  >
                    Cancel
                  </Button>
                </div>
              ) : m.status === "requested" ? (
                <div>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => send(m.id, { action: "cancel" })}
                  >
                    Cancel request
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  );
}
