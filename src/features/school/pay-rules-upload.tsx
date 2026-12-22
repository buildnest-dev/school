"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/api/client";
import { useToast } from "@/components/ui/toast";
import { downloadCsv } from "../shared/csv";
import { rupees } from "../shared/format";

interface Person {
  staffId: string;
  name: string;
  employeeNo: string;
  net: number;
  changed: boolean;
}
interface Result {
  people: Person[];
  problems: string[];
  applied: boolean;
  message?: string;
}

const SAMPLE = [
  ["Employee no.", "Type", "Name", "Amount"],
  ["*", "deduction", "Provident fund", "12%"],
  ["EMP-001", "earning", "Basic", "28000"],
  ["EMP-001", "earning", "Allowance", "6000"],
  ["EMP-002", "earning", "Basic", "22000"],
  ["EMP-002", "deduction", "Advance", "1000"],
];

/**
 * The school uploads its own pay rules as a CSV. It is checked first (nothing is saved); on
 * "Apply" every salary is updated and the month's unpaid payslips are worked out again.
 */
export function PayRulesUpload({ month, onDone }: { month: string; onDone: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (apply: boolean, text = csv) => {
    setBusy(true);
    try {
      const r = await apiRequest<Result>("/payroll/rules", {
        method: "POST",
        body: { csv: text, month, apply },
      });
      setRes(r);
      if (apply) {
        toast({ title: "Pay rules applied", description: r.message, tone: "success" });
        onDone();
        setOpen(false);
      }
    } catch (e) {
      setRes(null);
      toast({
        title: "Couldn’t use the file",
        description: e instanceof Error ? e.message : "Please try again.",
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 300_000) return toast({ title: "The file is too big", tone: "error" });
    const text = await f.text();
    setCsv(text);
    setFileName(f.name);
    await run(false, text);
  };

  const changed = res?.people.filter((p) => p.changed) ?? [];
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-black/[0.12] bg-white px-4 text-xs font-semibold text-[#1b241f] shadow-[0_2px_8px_-4px_rgba(11,45,31,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#187952] hover:bg-[#f2f8f5] hover:text-[#11593c] active:translate-y-0"
      >
        Upload pay rules
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Upload the school’s pay rules"
        description="One line per rule. The system works out every salary from them and updates the unpaid payslips of this month."
        className="max-w-2xl"
      >
        <div className="grid gap-4 text-sm">
          <p className="text-muted">
            Columns: Employee no., Type (earning or deduction), Name, Amount. Use * as the employee
            number for a rule that is for everyone. An amount can be rupees (28000) or a percent of
            Basic (12%). A line for one person replaces the * line of the same name. Paid payslips
            are never changed.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              aria-label="Pay rules file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void pick(f);
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => downloadCsv("pay-rules-sample.csv", SAMPLE)}
            >
              Download a sample file
            </Button>
          </div>
          {fileName ? <p className="text-muted">File: {fileName}</p> : null}
          {res ? (
            <div className="grid gap-3">
              {res.problems.length ? (
                <ul role="alert" className="text-bad grid gap-1">
                  {res.problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : null}
              {res.people.length ? (
                <div className="border-line overflow-hidden rounded-xl border">
                  <table className="w-full text-left">
                    <thead className="bg-paper-2 text-muted text-xs uppercase">
                      <tr>
                        <th className="p-2">Staff</th>
                        <th className="p-2">Net pay</th>
                        <th className="p-2">Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      {res.people.map((p) => (
                        <tr key={p.staffId} className="border-line border-t">
                          <td className="p-2">
                            {p.name} <span className="text-muted">({p.employeeNo})</span>
                          </td>
                          <td className="p-2">{rupees(p.net)}</td>
                          <td className="p-2">{p.changed ? "Will be updated" : "Same as now"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              <Button disabled={busy || !res.people.length} onClick={() => run(true)}>
                {changed.length
                  ? `Apply to ${changed.length} staff and update ${month} payslips`
                  : `Update ${month} payslips`}
              </Button>
            </div>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}
