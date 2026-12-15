"use client";

import { useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { apiRequest } from "@/lib/api/client";
import { ImportStudents } from "./student-import";

const HEADER = "name,role,email,phone,designation,department";
const EXAMPLE = `${HEADER}\nAnanya Rao,teacher,ananya@school.in,9876543210,Maths teacher,Senior`;

interface Result {
  total: number;
  valid: number;
  invalid: number;
  errors: { line: number; problems: string[] }[];
  canCommit?: boolean;
  created?: number;
  invited?: number;
  notInvited?: { name: string; why: string }[];
  message?: string;
}

/**
 * Owner setup step 3, "Add people": staff from a file (checked row by row, then saved, with private
 * invites if wanted) and students from a file. Families are linked through the student list.
 */
export function AddPeople() {
  const { toast } = useToast();
  const [csv, setCsv] = useState("");
  const [invite, setInvite] = useState(true);
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (commit: boolean) => {
    setBusy(true);
    try {
      const r = await apiRequest<Result>("/people/import", {
        method: "POST",
        body: { csv, commit, invite },
      });
      setRes(r);
      if (commit) {
        toast({ title: r.message ?? "People added" });
        setCsv("");
      }
    } catch (e) {
      toast({
        title: "That didn’t work",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Add people"
        description="Add your staff and students from a file. Check every row first, then save and send personal invitations."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="1. Staff"
            hint="Teachers, office staff, accountants and others."
          />
          <div className="grid gap-3 text-sm">
            <p className="break-all">
              The first line must have: <strong>{HEADER}</strong> (only name and role are required).
              Roles: teacher, principal, vice_principal, accountant, hr, reception,
              admission_officer, librarian, admin, helper, other.
            </p>
            <label className="grid gap-1.5 font-semibold">
              CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setCsv(await f.text());
                  setRes(null);
                }}
              />
            </label>
            <label className="grid gap-1.5 font-semibold">
              Or paste the rows
              <Textarea
                rows={6}
                value={csv}
                placeholder={EXAMPLE}
                onChange={(e) => {
                  setCsv(e.target.value);
                  setRes(null);
                }}
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={invite}
                onChange={(e) => setInvite(e.target.checked)}
              />
              Send each person a private link to set their own password
            </label>
            {res ? (
              <div className="grid gap-2" role="status">
                <p>
                  {res.valid} of {res.total} rows are ready. {res.invalid} have a problem.
                </p>
                {res.errors.length ? (
                  <ul className="text-bad max-h-40 overflow-y-auto">
                    {res.errors.map((x) => (
                      <li key={x.line}>
                        Line {x.line}: {x.problems.join(" ")}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {res.created !== undefined ? (
                  <p className="font-semibold">
                    {res.created} added, {res.invited ?? 0} invited.
                  </p>
                ) : null}
                {res.notInvited?.length ? (
                  <ul className="text-muted">
                    {res.notInvited.map((x) => (
                      <li key={x.name}>
                        Not invited: {x.name} ({x.why}). Send it again from the staff page.
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="light"
                onClick={() => send(false)}
                disabled={busy || csv.length < 10}
              >
                Check the rows
              </Button>
              {res?.canCommit && res.created === undefined ? (
                <Button onClick={() => send(true)} disabled={busy}>
                  {busy ? "Saving…" : `Add ${res.valid} people`}
                </Button>
              ) : null}
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader
            title="2. Students and families"
            hint="Each child is linked to their guardian from the same file."
          />
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <ImportStudents onImported={() => toast({ title: "Students added" })} />
            <p className="text-muted">
              After saving, open a student to send the family a private invite.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
