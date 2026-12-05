"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { fmtDate, rupees } from "../shared/format";
import { StatusBadge } from "@/components/ui/badge";
import { RecordPayment } from "./fee-actions";

interface Hit {
  id: string;
  name: string;
  classSection: string;
  admissionNo: string;
}
interface Family {
  guardian: { name: string; phone: string | null } | null;
  totalBalance: number;
  children: {
    id: string;
    name: string;
    admissionNo: string;
    category: string | null;
    classSection: string;
    balance: number;
    invoices: {
      id: string;
      number: string;
      title: string;
      amount: number;
      paid: number;
      balance: number;
      due: string;
      status: string;
    }[];
  }[];
}

/**
 * Student fee ledger for the accountant: find one student by name or admission number, and switch
 * on "brothers and sisters" to see the whole family's fees and what is still due.
 */
export function FamilyLedger() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [pick, setPick] = useState<Hit | null>(null);
  const [family, setFamily] = useState(false);
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      apiRequest<{ items: Hit[] }>(`/students?q=${encodeURIComponent(q.trim())}&pageSize=8`)
        .then((r) => setHits(r.items))
        .catch(() => setHits([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  const d = useAsync(
    () =>
      pick
        ? apiRequest<Family>(`/fees/family/${pick.id}${family ? "?family=1" : ""}`)
        : Promise.resolve(undefined),
    [pick, family],
  );
  return (
    <>
      <PageHeader
        title="Student ledger"
        description="Find a student to see every charge and payment. Switch on brothers and sisters to see the whole family together."
      />
      <div className="mb-5 grid max-w-xl gap-3">
        <Field id="fl-q" label="Student" hint="Type a name or admission number.">
          {(a) => (
            <Input
              {...a}
              autoComplete="off"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPick(null);
              }}
            />
          )}
        </Field>
        {!pick && q.trim().length >= 2 ? (
          <ul className="divide-line divide-y rounded-lg border text-sm">
            {hits.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  className="hover:bg-surface-2 w-full px-3 py-2 text-left"
                  onClick={() => {
                    setPick(h);
                    setQ(h.name);
                  }}
                >
                  {h.name} · {h.classSection} · {h.admissionNo}
                </button>
              </li>
            ))}
            {hits.length === 0 ? <li className="text-muted px-3 py-2">No student found.</li> : null}
          </ul>
        ) : null}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={family} onChange={(e) => setFamily(e.target.checked)} />
          Show brothers and sisters too (same guardian)
        </label>
      </div>
      {!pick ? (
        <EmptyState title="No student chosen" hint="Search for a student above." />
      ) : d.error ? (
        <ErrorState message={d.error.message} onRetry={d.reload} />
      ) : !d.data ? (
        <LoadingBlock rows={3} />
      ) : (
        <div className="grid max-w-4xl gap-4">
          <Card className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div>
              <p className="text-muted text-xs tracking-wider uppercase">Guardian</p>
              <p className="font-medium">
                {d.data.guardian?.name ?? "Not recorded"}
                {d.data.guardian?.phone ? ` · ${d.data.guardian.phone}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-muted text-xs tracking-wider uppercase">
                {d.data.children.length > 1 ? "Family balance due" : "Balance due"}
              </p>
              <p className="text-2xl font-semibold">{rupees(d.data.totalBalance)}</p>
            </div>
          </Card>
          {d.data.children.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {c.name}{" "}
                  <span className="text-muted text-sm font-normal">
                    {c.classSection} · {c.admissionNo} · {c.category ?? "General"}
                  </span>
                </p>
                <p className="text-sm">Due {rupees(c.balance)}</p>
              </div>
              {c.invoices.length === 0 ? (
                <p className="text-muted text-sm">No fees raised yet.</p>
              ) : (
                <ul className="divide-line divide-y text-sm">
                  {c.invoices.map((i) => (
                    <li
                      key={i.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2"
                    >
                      <span>
                        <span className="font-medium">{i.title}</span>{" "}
                        <span className="text-muted">
                          {i.number} · due {fmtDate(i.due)}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <span>
                          {rupees(i.paid)} of {rupees(i.amount)}
                        </span>
                        <StatusBadge status={i.status} />
                        {i.balance > 0 ? (
                          <RecordPayment invoiceId={i.id} balance={i.balance} done={d.reload} />
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
          <div>
            <Button variant="ghost" size="sm" onClick={() => window.print()}>
              Print
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
