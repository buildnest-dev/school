"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/blocks";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiRequest } from "@/lib/api/client";
import { fmtDate } from "../shared/format";

type Kind = "students" | "staff";
interface Person {
  id: string;
  name: string;
  sub: string;
}
interface Book {
  id: string;
  accessionNo: string;
  title: string;
  author: string;
  shelf: string | null;
  availableCopies: number;
  totalCopies: number;
}
interface Loan {
  id: string;
  title: string;
  accessionNo: string;
  issuedOn: string;
  dueOn: string;
  status: string;
  daysLate: number;
  fine: number;
  fineStatus: string;
}

const LIMIT = { students: 3, staff: 5 };

/**
 * The library desk: pick who is borrowing, see what they already hold, then find a book and issue
 * it. The same screen takes books back and renews them, so the librarian never has to leave it.
 */
export function LibraryDesk() {
  const { toast } = useToast();
  const [kind, setKind] = useState<Kind>("students");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Person[]>([]);
  const [who, setWho] = useState<Person | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [bq, setBq] = useState("");
  const [books, setBooks] = useState<Book[]>([]);
  const [days, setDays] = useState("14");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      apiRequest<{
        items: {
          id: string;
          name: string;
          classSection?: string;
          admissionNo?: string;
          role?: string;
        }[];
      }>(`/${kind}`, {
        query: kind === "students" ? { q: q.trim(), pageSize: 8 } : { status: "active" },
      })
        .then((r) =>
          setHits(
            r.items
              .filter(
                (p) => kind === "students" || p.name.toLowerCase().includes(q.trim().toLowerCase()),
              )
              .slice(0, 8)
              .map((p) => ({
                id: p.id,
                name: p.name,
                sub: [p.classSection, p.admissionNo ?? p.role].filter(Boolean).join(" · "),
              })),
          ),
        )
        .catch(() => setHits([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q, kind]);

  useEffect(() => {
    if (bq.trim().length < 2) return;
    const t = setTimeout(() => {
      apiRequest<{ items: Book[] }>("/library/books", { query: { q: bq.trim() } })
        .then((r) => setBooks(r.items.slice(0, 8)))
        .catch(() => setBooks([]));
    }, 250);
    return () => clearTimeout(t);
  }, [bq]);

  const reloadLoans = async (p = who) => {
    if (!p) return setLoans([]);
    const r = await apiRequest<{ items: Loan[] }>("/library/loans", {
      query: { [kind === "students" ? "studentId" : "staffId"]: p.id, status: "open" },
    });
    const fines = await apiRequest<{ items: Loan[] }>("/library/loans", {
      query: { [kind === "students" ? "studentId" : "staffId"]: p.id, status: "returned" },
    });
    setLoans([...r.items, ...fines.items.filter((l) => l.fineStatus === "due")]);
  };

  const act = async (key: string, run: () => Promise<unknown>, ok: string) => {
    setBusy(key);
    try {
      await run();
      toast({ title: ok });
      await reloadLoans();
      if (bq.trim().length >= 2)
        setBooks(
          (
            await apiRequest<{ items: Book[] }>("/library/books", { query: { q: bq.trim() } })
          ).items.slice(0, 8),
        );
    } catch (e) {
      toast({
        title: "Couldn’t do that",
        description: e instanceof ApiError || e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy("");
    }
  };

  const open = loans.filter((l) => l.status !== "returned");
  const overdue = open.some((l) => l.status === "overdue");
  const fineDue = loans.some((l) => l.fineStatus === "due");
  const full = who ? open.length >= LIMIT[kind] : false;
  const blocked = !who || overdue || fineDue || full;
  const dueDate = new Date(Date.now() + 5.5 * 3600_000 + Number(days || 0) * 86_400_000)
    .toISOString()
    .slice(0, 10);

  return (
    <>
      <PageHeader
        title="Issue a book"
        description="Choose who is borrowing, then find the book and issue it. Returns and renewals are on the same screen."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="grid content-start gap-3 p-5">
          <h2 className="text-lg font-semibold">1. Who is borrowing?</h2>
          <div className="flex gap-2">
            {(["students", "staff"] as Kind[]).map((k) => (
              <Button
                key={k}
                size="sm"
                variant={kind === k ? "primary" : "ghost"}
                onClick={() => {
                  setKind(k);
                  setWho(null);
                  setQ("");
                  setHits([]);
                  setLoans([]);
                }}
              >
                {k === "students" ? "Student" : "Staff member"}
              </Button>
            ))}
          </div>
          {!who ? (
            <>
              <Field
                id="ld-q"
                label="Search by name"
                hint={kind === "students" ? "Or admission number." : undefined}
              >
                {(a) => (
                  <Input
                    {...a}
                    autoComplete="off"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                )}
              </Field>
              {q.trim().length >= 2 ? (
                <ul className="divide-line divide-y rounded-lg border text-sm">
                  {hits.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="hover:bg-surface-2 w-full px-3 py-2 text-left"
                        onClick={() => {
                          setWho(p);
                          void reloadLoans(p);
                        }}
                      >
                        {p.name} <span className="text-muted">{p.sub}</span>
                      </button>
                    </li>
                  ))}
                  {hits.length === 0 ? (
                    <li className="text-muted px-3 py-2">No one found.</li>
                  ) : null}
                </ul>
              ) : null}
            </>
          ) : (
            <div className="grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {who.name} <span className="text-muted text-sm font-normal">{who.sub}</span>
                </p>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setWho(null);
                    setLoans([]);
                  }}
                >
                  Change
                </Button>
              </div>
              <p className="text-sm">
                Has {open.length} of {LIMIT[kind]} books out.
                {overdue ? " Something is overdue: take it back first." : ""}
                {fineDue ? " A library fine is unpaid." : ""}
              </p>
              {loans.length === 0 ? (
                <p className="text-muted text-sm">No books out.</p>
              ) : (
                <ul className="divide-line divide-y text-sm">
                  {loans.map((l) => (
                    <li key={l.id} className="grid gap-1 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">
                          {l.title} <span className="text-muted">{l.accessionNo}</span>
                        </span>
                        <span className={l.status === "overdue" ? "text-bad" : "text-muted"}>
                          {l.status === "returned"
                            ? `Fine due ₹${l.fine}`
                            : l.status === "overdue"
                              ? `${l.daysLate} days late (₹${l.fine})`
                              : `Due ${fmtDate(l.dueOn)}`}
                        </span>
                      </div>
                      {l.status !== "returned" ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy === `r${l.id}`}
                            onClick={() =>
                              act(
                                `r${l.id}`,
                                () =>
                                  apiRequest(`/library/loans/${l.id}/return`, {
                                    method: "POST",
                                    body: {},
                                  }),
                                "Book returned",
                              )
                            }
                          >
                            Take back
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy === `n${l.id}` || l.status === "overdue"}
                            onClick={() =>
                              act(
                                `n${l.id}`,
                                () =>
                                  apiRequest(`/library/loans/${l.id}/renew`, {
                                    method: "POST",
                                    body: { days: 7 },
                                  }),
                                "Due date moved by 7 days",
                              )
                            }
                          >
                            Renew 7 days
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy === `f${l.id}`}
                          onClick={() =>
                            act(
                              `f${l.id}`,
                              () =>
                                apiRequest(`/library/loans/${l.id}/fine`, {
                                  method: "PATCH",
                                  body: { status: "paid" },
                                }),
                              "Fine marked as paid",
                            )
                          }
                        >
                          Fine collected
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Card>

        <Card className="grid content-start gap-3 p-5">
          <h2 className="text-lg font-semibold">2. Which book?</h2>
          <Field id="ld-b" label="Title, author, ISBN or accession number">
            {(a) => (
              <Input {...a} autoComplete="off" value={bq} onChange={(e) => setBq(e.target.value)} />
            )}
          </Field>
          <Field id="ld-days" label="Days to keep">
            {(a) => (
              <Select {...a} value={days} onChange={(e) => setDays(e.target.value)}>
                {["7", "14", "21", "30"].map((d) => (
                  <option key={d} value={d}>
                    {d} days
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <p className="text-muted text-sm">Return by {fmtDate(dueDate)}.</p>
          {bq.trim().length >= 2 ? (
            <ul className="divide-line divide-y text-sm">
              {books.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    <span className="font-medium">{b.title}</span>{" "}
                    <span className="text-muted">
                      {b.author} · {b.accessionNo}
                      {b.shelf ? ` · shelf ${b.shelf}` : ""} · {b.availableCopies} of{" "}
                      {b.totalCopies} free
                    </span>
                  </span>
                  <Button
                    size="sm"
                    disabled={blocked || b.availableCopies < 1 || busy === `i${b.id}`}
                    onClick={() =>
                      act(
                        `i${b.id}`,
                        () =>
                          apiRequest("/library/loans", {
                            method: "POST",
                            body: {
                              bookId: b.id,
                              [kind === "students" ? "studentId" : "staffId"]: who!.id,
                              dueDays: Number(days),
                            },
                          }),
                        `Issued ${b.title}`,
                      )
                    }
                  >
                    Issue
                  </Button>
                </li>
              ))}
              {books.length === 0 ? <li className="text-muted py-2">No book found.</li> : null}
            </ul>
          ) : null}
          {!who ? <p className="text-muted text-sm">Choose who is borrowing first.</p> : null}
        </Card>
      </div>
    </>
  );
}
