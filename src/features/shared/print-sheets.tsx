"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/ui/states";
import { useAsync } from "@/hooks/use-async";
import { apiRequest } from "@/lib/api/client";
import { type Brand, Letterhead, useBrand } from "./brand";
import { fmtDate, rupees } from "./format";
import { IdCardSheet } from "./id-card";
import { useData } from "./use-data";

/* ---------- shapes returned by the server ---------- */

interface Certificate {
  status: string;
  type?: string;
  document?: { title: string; statement: string; lines: [string, string][] };
}
interface Receipt {
  receiptNo: string;
  school: { name: string; address: string | null; phone: string | null };
  student: { name: string; admissionNo: string; classSection: string | null };
  invoice: { number: string; title: string; payable: number };
  payment: { amount: number; mode: string; reference: string | null; paidOn: string };
  balanceNow: number;
}
interface ReportCard {
  student: {
    name: string;
    admissionNo: string;
    classSection: string;
    dob?: string | null;
    guardian?: string | null;
  };
  academicYear?: string | null;
  cards: {
    exam: { name: string; kind?: string };
    midTerms?: { id: string; name: string; weight: number; maxMarks: number }[];
    parts?: Record<string, { name: string; kind: string; score: number | null; max: number }[]>;
    subjects: { subject: string; score: number | null; max: number; grade: string | null }[];
    total: number;
    maxTotal: number;
    percent: number | null;
    grade: string | null;
    result: string;
    rank: number | null;
    classStrength: number;
  }[];
}
interface Slip {
  month: string;
  name: string;
  employeeNo: string;
  earnings: { label: string; rupees: number }[];
  deductions: { label: string; rupees: number }[];
  net: number;
  attendance?: {
    workingDays: number;
    present: number;
    leave: number;
    absent: number;
    halfDays: number;
    late: number;
    unpaidDays: number;
  } | null;
}
interface BillLine {
  id: string;
  number: string;
  studentId: string;
  studentName: string;
  classSection?: string;
  admissionNo?: string;
  category?: string | null;
  title: string;
  gross?: number;
  amount: number;
  discount: number;
  paid: number;
  balance: number;
  due: string;
  status: string;
}
export interface FamilyBillData {
  items: BillLine[];
  totalBalance: number;
}

/* ---------- shared pieces ---------- */

/** Print buttons above a sheet that prints on its own. */
function Sheet<T>({
  path,
  sample,
  render,
  wide = false,
}: {
  path: string;
  sample: T;
  render: (data: T) => React.ReactNode;
  wide?: boolean;
}) {
  const d = useData<T>(path, sample);
  if (d.error) return <ErrorState message={d.error.message} onRetry={d.reload} />;
  if (!d.data) return <LoadingBlock />;
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <Button onClick={() => window.print()}>Print or save as PDF</Button>
        <Button variant="ghost" onClick={() => window.history.back()}>
          Back
        </Button>
      </div>
      <Card className={`print-sheet bg-white ${wide ? "max-w-4xl" : "max-w-3xl"}`}>
        {render(d.data)}
      </Card>
    </>
  );
}

function SignRow({ brand, left, right }: { brand: Brand; left: string; right: string }) {
  return (
    <div className="mt-14 flex items-end justify-between gap-6 text-center text-xs">
      <span className="border-ink w-40 border-t pt-1">{left}</span>
      <span className="w-40">
        {brand.principalSign ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.principalSign} alt="" className="mx-auto mb-1 h-12 object-contain" />
        ) : null}
        <span className="border-ink block border-t pt-1">{right}</span>
      </span>
    </div>
  );
}

/* ---------- certificate ---------- */

function CertificateSheet({ id }: { id: string }) {
  const { brand } = useBrand();
  return (
    <Sheet<Certificate>
      path={`/certificates/${id}`}
      sample={{
        status: "issued",
        type: "bonafide",
        document: {
          title: "Bonafide Certificate",
          statement:
            "This is to certify that Aarav Mehta is a bonafide student of this school, studying in 7 B.",
          lines: [
            ["Certificate no.", "BON/2026/0004"],
            ["Date of issue", "2026-10-12"],
          ],
        },
      }}
      render={(c) => {
        if (!c.document)
          return (
            <p>
              {c.status === "requested"
                ? "This certificate has not been issued yet. The principal still has to approve it."
                : c.status === "issued"
                  ? "This certificate is issued, but its text could not be made. Please open the page again."
                  : `This certificate was ${c.status}.`}
            </p>
          );
        const design = brand.templates[c.type ?? ""] ?? null;
        const no = c.document.lines.find(([k]) => k === "Certificate no.")?.[1];
        const on = c.document.lines.find(([k]) => k === "Date of issue")?.[1];
        const rest = c.document.lines.filter(
          ([k]) => !["Certificate no.", "Date of issue"].includes(k),
        );
        if (design)
          // The school's own certificate design is the page; the details are written onto it.
          return (
            <div className="relative mx-auto aspect-[1.414/1] w-full overflow-hidden bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={design} alt="" className="absolute inset-0 size-full object-fill" />
              <div className="absolute inset-0 grid content-center gap-4 px-[12%] py-[14%] text-center">
                <p className="text-ink font-display text-3xl font-bold">{c.document.title}</p>
                <p className="text-base leading-8">{c.document.statement}</p>
                <p className="mt-2 flex justify-between text-sm">
                  <span>No. {no}</span>
                  <span>Date: {on ? fmtDate(on) : "-"}</span>
                </p>
              </div>
            </div>
          );
        return (
          <div className="border-ink grid gap-5 border-4 border-double p-6">
            <Letterhead brand={brand} />
            <h2 className="text-ink font-display text-center text-3xl font-bold tracking-wide uppercase">
              {c.document.title}
            </h2>
            <p className="flex justify-between text-sm font-semibold">
              <span>Certificate no.: {no}</span>
              <span>Date: {on ? fmtDate(on) : "-"}</span>
            </p>
            <p className="text-justify text-base leading-8">{c.document.statement}</p>
            <table className="w-full text-left text-sm">
              <tbody>
                {rest.map(([k, v]) => (
                  <tr key={k} className="border-line border-b">
                    <th scope="row" className="text-muted w-44 py-1.5 font-medium">
                      {k}
                    </th>
                    <td className="py-1.5 font-medium">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <SignRow brand={brand} left="Class teacher" right="Principal" />
            <p className="text-muted text-center text-[10px]">
              This certificate can be checked with its number on the school&apos;s verification
              page.
            </p>
          </div>
        );
      }}
    />
  );
}

/* ---------- fee receipt ---------- */

function ReceiptSheet({ id }: { id: string }) {
  const { brand } = useBrand();
  return (
    <Sheet<Receipt>
      path={`/fees/payments/${id}/receipt`}
      sample={{
        receiptNo: "RCP-0192",
        school: { name: "Sample School", address: "MG Road", phone: "080 0000 0000" },
        student: { name: "Aarav Mehta", admissionNo: "A-001", classSection: "7 B" },
        invoice: { number: "INV-0101", title: "Term 2 tuition", payable: 14500 },
        payment: { amount: 14500, mode: "upi", reference: "UTR1234", paidOn: "2026-10-03" },
        balanceNow: 0,
      }}
      render={(r) => (
        <div className="grid gap-5">
          <Letterhead brand={{ ...brand, name: r.school.name || brand.name }} title="Fee receipt" />
          <div className="flex justify-between text-sm">
            <span>
              Receipt no.: <b>{r.receiptNo}</b>
            </span>
            <span>
              Date: <b>{fmtDate(r.payment.paidOn)}</b>
            </span>
          </div>
          <table className="w-full text-left text-sm">
            <tbody>
              {(
                [
                  ["Student", r.student.name],
                  ["Admission no.", r.student.admissionNo],
                  ["Class", r.student.classSection ?? "-"],
                  ["Invoice", r.invoice.number],
                ] as [string, string][]
              ).map(([k, v]) => (
                <tr key={k} className="border-line border-b">
                  <th scope="row" className="text-muted w-40 py-1.5 font-medium">
                    {k}
                  </th>
                  <td className="py-1.5 font-medium">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-paper-2 text-left">
                <th className="p-2">Particulars</th>
                <th className="p-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-line border-b">
                <td className="p-2">{r.invoice.title}</td>
                <td className="p-2 text-right tabular-nums">{rupees(r.invoice.payable)}</td>
              </tr>
              <tr className="border-line border-b">
                <td className="p-2">
                  Received by {r.payment.mode.toUpperCase()}
                  {r.payment.reference ? ` (ref. ${r.payment.reference})` : ""}
                </td>
                <td className="p-2 text-right font-semibold tabular-nums">
                  {rupees(r.payment.amount)}
                </td>
              </tr>
              <tr>
                <td className="p-2 font-semibold">Balance now</td>
                <td className="p-2 text-right font-semibold tabular-nums">
                  {rupees(r.balanceNow)}
                </td>
              </tr>
            </tbody>
          </table>
          <SignRow brand={brand} left="Parent / guardian" right="Received by (accounts)" />
        </div>
      )}
    />
  );
}

/* ---------- family fee bill ---------- */

/** One bill for the whole family: each child in their own block, every charge on its own line. */
export function FamilyBill({ data, brand }: { data: FamilyBillData; brand: Brand }) {
  const kids = [...new Set(data.items.map((i) => i.studentId))].map((sid) => {
    const rows = data.items.filter((i) => i.studentId === sid);
    return { sid, first: rows[0]!, rows };
  });
  const sum = (rows: BillLine[], k: "amount" | "paid" | "balance" | "discount") =>
    rows.reduce((t, r) => t + r[k], 0);
  return (
    <div className="grid gap-5">
      <Letterhead
        brand={brand}
        title="Fee bill"
        subtitle={`Generated on ${fmtDate(new Date().toISOString())}`}
      />
      {kids.map((k) => (
        <section key={k.sid} className="break-inside-avoid">
          <div className="bg-paper-2 flex flex-wrap items-center justify-between gap-2 rounded-t px-3 py-2 text-sm">
            <span className="font-semibold">{k.first.studentName}</span>
            <span className="text-muted">
              {[
                k.first.classSection,
                k.first.admissionNo && `Adm. ${k.first.admissionNo}`,
                k.first.category,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-line text-muted border-b text-xs uppercase">
                  <th className="p-2">Charge</th>
                  <th className="p-2 text-right">Fee</th>
                  <th className="p-2 text-right">Concession</th>
                  <th className="p-2 text-right">Payable</th>
                  <th className="p-2 text-right">Paid</th>
                  <th className="p-2 text-right">Balance</th>
                  <th className="p-2">Due</th>
                </tr>
              </thead>
              <tbody>
                {k.rows.map((r) => (
                  <tr key={r.id} className="border-line border-b">
                    <td className="p-2">
                      {r.title}
                      <span className="text-muted block text-[10px]">{r.number}</span>
                    </td>
                    <td className="p-2 text-right tabular-nums">{rupees(r.gross ?? r.amount)}</td>
                    <td className="p-2 text-right tabular-nums">
                      {r.discount ? `- ${rupees(r.discount)}` : "—"}
                    </td>
                    <td className="p-2 text-right tabular-nums">{rupees(r.amount)}</td>
                    <td className="p-2 text-right tabular-nums">{rupees(r.paid)}</td>
                    <td className="p-2 text-right font-semibold tabular-nums">
                      {rupees(r.balance)}
                    </td>
                    <td className="p-2 whitespace-nowrap">{fmtDate(r.due)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold">
                  <td className="p-2">Total for {k.first.studentName.split(" ")[0]}</td>
                  <td />
                  <td className="p-2 text-right tabular-nums">
                    {sum(k.rows, "discount") ? `- ${rupees(sum(k.rows, "discount"))}` : "—"}
                  </td>
                  <td className="p-2 text-right tabular-nums">{rupees(sum(k.rows, "amount"))}</td>
                  <td className="p-2 text-right tabular-nums">{rupees(sum(k.rows, "paid"))}</td>
                  <td className="p-2 text-right tabular-nums">{rupees(sum(k.rows, "balance"))}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      ))}
      <div className="border-ink flex items-center justify-between border-t-2 pt-3 text-lg font-bold">
        <span>Total amount due (all children)</span>
        <span className="tabular-nums">{rupees(data.totalBalance)}</span>
      </div>
      <p className="text-muted text-xs">
        Pay at the school office, or by UPI to the school&apos;s account and upload the screenshot
        in the app. This bill lists every child linked to your login.
      </p>
      <SignRow brand={brand} left="Parent / guardian" right="Accounts office" />
    </div>
  );
}

function FamilyBillSheet() {
  const { brand } = useBrand();
  return (
    <Sheet<FamilyBillData>
      path="/me/invoices"
      wide
      sample={{ items: [], totalBalance: 0 }}
      render={(d) =>
        d.items.length ? (
          <FamilyBill data={d} brand={brand} />
        ) : (
          <p>There are no fees on your account yet.</p>
        )
      }
    />
  );
}

/* ---------- report card ---------- */

function ReportCardSheet({ id }: { id: string }) {
  const { brand } = useBrand();
  return (
    <Sheet<ReportCard>
      path={`/report-cards/students/${id}`}
      wide
      sample={{
        student: { name: "Aarav Mehta", admissionNo: "A-001", classSection: "7 B" },
        academicYear: "2026-27",
        cards: [
          {
            exam: { name: "Half yearly" },
            subjects: [
              { subject: "English", score: 72, max: 100, grade: "B1" },
              { subject: "Mathematics", score: 81, max: 100, grade: "A2" },
            ],
            total: 153,
            maxTotal: 200,
            percent: 76.5,
            grade: "B1",
            result: "pass",
            rank: 4,
            classStrength: 32,
          },
        ],
      }}
      render={(r) => <ReportCardDoc r={r} brand={brand} />}
    />
  );
}

/** Every student's report card for one class section, one per printed page. */
function ClassReportCardsSheet({ id }: { id: string }) {
  const { brand } = useBrand();
  const cards = useAsync(async () => {
    const sheet = await apiRequest<{ rows: { studentId: string }[] }>(
      `/report-cards/classes/${id}`,
    );
    // shortcut: one request per student, fine for a class of ~60; add a class endpoint if slow.
    return Promise.all(
      sheet.rows.map((r) => apiRequest<ReportCard>(`/report-cards/students/${r.studentId}`)),
    );
  }, [id]);
  if (cards.error) return <ErrorState message={cards.error.message} onRetry={cards.reload} />;
  if (!cards.data) return <LoadingBlock />;
  if (cards.data.length === 0) return <EmptyState title="No students in this class" />;
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => window.print()}>Print all {cards.data.length} report cards</Button>
        <Button variant="ghost" onClick={() => window.history.back()}>
          Back
        </Button>
      </div>
      <div className="grid gap-6">
        {cards.data.map((r, i) => (
          <Card
            key={i}
            className="print-sheet max-w-4xl bg-white"
            style={{ breakAfter: i < cards.data!.length - 1 ? "page" : "auto" }}
          >
            <ReportCardDoc r={r} brand={brand} />
          </Card>
        ))}
      </div>
    </>
  );
}

/** The report card as a document: details, then one table for each mid-term and final exam. */
export type ReportCardData = ReportCard;
export function ReportCardDoc({
  r,
  brand,
  show = "all",
}: {
  r: ReportCard;
  brand: Brand;
  show?: "all" | "mid" | "final";
}) {
  const cards = r.cards.filter(
    (c) => show === "all" || (show === "mid" ? c.exam.kind === "mid" : c.exam.kind !== "mid"),
  );
  return (
    <div className="grid gap-5">
      <Letterhead
        brand={brand}
        title="Progress report card"
        subtitle={r.academicYear ? `Academic year ${r.academicYear}` : undefined}
      />
      <table className="w-full text-sm">
        <tbody>
          <tr>
            <td className="py-1">
              Name: <b>{r.student.name}</b>
            </td>
            <td className="py-1">
              Class: <b>{r.student.classSection}</b>
            </td>
          </tr>
          <tr>
            <td className="py-1">
              Admission no.: <b>{r.student.admissionNo}</b>
            </td>
            <td className="py-1">
              Date of birth: <b>{r.student.dob ? fmtDate(r.student.dob) : "-"}</b>
            </td>
          </tr>
          {r.student.guardian ? (
            <tr>
              <td className="py-1" colSpan={2}>
                Parent / guardian: <b>{r.student.guardian}</b>
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      {!cards.length ? <p>No published result yet.</p> : null}
      {cards.map((c) => {
        const mids = c.midTerms ?? [];
        return (
          <section key={c.exam.name} className="break-inside-avoid">
            <h3 className="bg-ink rounded-t px-3 py-1.5 text-sm font-semibold tracking-wide text-white uppercase">
              {c.exam.name}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border text-left text-sm">
                <thead>
                  <tr className="bg-paper-2 text-xs uppercase">
                    <th scope="col" className="border p-2">
                      Subject
                    </th>
                    {mids.map((m) => (
                      <th key={m.id} scope="col" className="border p-2 text-center">
                        {m.name}
                        <span className="text-muted block text-[10px] normal-case">
                          counts {m.weight}
                        </span>
                      </th>
                    ))}
                    <th scope="col" className="border p-2 text-center">
                      {mids.length ? "Final exam" : "Marks"}
                    </th>
                    <th scope="col" className="border p-2 text-center">
                      Total
                    </th>
                    <th scope="col" className="border p-2 text-center">
                      Grade
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {c.subjects.map((s) => {
                    const parts = c.parts?.[s.subject] ?? [];
                    const fin = parts.find((x) => x.kind !== "mid");
                    return (
                      <tr key={s.subject}>
                        <td className="border p-2 font-medium">{s.subject}</td>
                        {mids.map((m) => {
                          const p = parts.find((x) => x.name === m.name);
                          return (
                            <td key={m.id} className="border p-2 text-center tabular-nums">
                              {p?.score ?? "-"}
                              <span className="text-muted text-[10px]">
                                {" "}
                                / {p?.max ?? m.weight}
                              </span>
                            </td>
                          );
                        })}
                        {mids.length ? (
                          <td className="border p-2 text-center tabular-nums">
                            {fin?.score ?? "-"}
                            <span className="text-muted text-[10px]"> / {fin?.max ?? ""}</span>
                          </td>
                        ) : null}
                        <td className="border p-2 text-center font-semibold tabular-nums">
                          {s.score ?? "-"}
                          <span className="text-muted text-[10px]"> / {s.max}</span>
                        </td>
                        <td className="border p-2 text-center">{s.grade ?? "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="bg-paper-2 grid grid-cols-2 gap-2 rounded-b p-3 text-sm sm:grid-cols-4">
              <span>
                Total{" "}
                <b>
                  {c.total} / {c.maxTotal}
                </b>
              </span>
              <span>
                Percentage <b>{c.percent === null ? "-" : `${c.percent}%`}</b>
              </span>
              <span>
                Grade <b>{c.grade ?? "-"}</b>
              </span>
              <span>
                Result <b>{c.result.toUpperCase()}</b>
              </span>
              {c.rank ? (
                <span className="col-span-2">
                  Rank <b>{c.rank}</b> of {c.classStrength}
                </span>
              ) : null}
            </div>
          </section>
        );
      })}
      <SignRow brand={brand} left="Class teacher" right="Principal" />
    </div>
  );
}

/* ---------- payslip ---------- */

function PayslipSheet({ id }: { id: string }) {
  const { brand } = useBrand();
  const total = (l: Slip["earnings"]) => l.reduce((s, x) => s + x.rupees, 0);
  return (
    <Sheet<Slip>
      path={`/payroll/${id}`}
      sample={{
        month: "2026-09",
        name: "Kavita Iyer",
        employeeNo: "EMP-001",
        earnings: [{ label: "Basic", rupees: 34000 }],
        deductions: [{ label: "Advance", rupees: 1000 }],
        net: 33000,
      }}
      render={(s) => (
        <div className="grid gap-5">
          <Letterhead brand={brand} title={`Payslip · ${s.month}`} />
          <p className="text-sm">
            Employee: <b>{s.name}</b> · {s.employeeNo}
          </p>
          {s.attendance ? (
            <p className="text-sm">
              Attendance: <b>{s.attendance.present}</b> days present of{" "}
              <b>{s.attendance.workingDays}</b> working days
              {s.attendance.leave ? ` · ${s.attendance.leave} leave` : ""}
              {s.attendance.absent ? ` · ${s.attendance.absent} absent` : ""}
              {s.attendance.halfDays ? ` · ${s.attendance.halfDays} half day` : ""}
              {s.attendance.late ? ` · ${s.attendance.late} late` : ""}
              {s.attendance.unpaidDays ? ` · ${s.attendance.unpaidDays} unpaid day(s)` : ""}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["Earnings", s.earnings],
                ["Deductions", s.deductions],
              ] as const
            ).map(([h, list]) => (
              <table key={h} className="w-full border text-sm">
                <thead>
                  <tr className="bg-paper-2 text-left">
                    <th className="p-2" colSpan={2}>
                      {h}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((l) => (
                    <tr key={l.label} className="border-t">
                      <td className="p-2">{l.label}</td>
                      <td className="p-2 text-right tabular-nums">{rupees(l.rupees)}</td>
                    </tr>
                  ))}
                  <tr className="border-t font-semibold">
                    <td className="p-2">Total</td>
                    <td className="p-2 text-right tabular-nums">{rupees(total(list))}</td>
                  </tr>
                </tbody>
              </table>
            ))}
          </div>
          <p className="border-ink flex justify-between border-t-2 pt-2 text-lg font-bold">
            <span>Net pay</span>
            <span className="tabular-nums">{rupees(s.net)}</span>
          </p>
        </div>
      )}
    />
  );
}

export const SHEETS: Record<string, (p: { id: string }) => React.ReactNode> = {
  certificate: CertificateSheet,
  receipt: ReceiptSheet,
  reportcard: ReportCardSheet,
  classreports: ClassReportCardsSheet,
  payslip: PayslipSheet,
  familybill: FamilyBillSheet,
  idcard: IdCardSheet,
};
