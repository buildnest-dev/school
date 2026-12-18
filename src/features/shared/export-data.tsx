"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { downloadCsv } from "./csv";
import { prettyKey } from "./format";
import { PrintBoxes, type PrintBox } from "./print-boxes";

type Row = Record<string, unknown>;

const TITLE_KEYS = ["name", "studentName", "title", "child", "school"];
const SUB_KEYS = ["employeeNo", "admissionNo", "formNo", "code", "slug"];

const show = (v: unknown): string => {
  if (v === null || v === undefined || v === "") return "";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v))
    return new Date(v).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  if (Array.isArray(v)) return v.filter((x) => typeof x !== "object").join(", ");
  if (typeof v === "object") return "";
  return String(v);
};

/** The columns of the data: every simple field of the first rows, without internal ids. */
const keysOf = (rows: Row[]) => {
  const seen: string[] = [];
  for (const r of rows.slice(0, 50))
    for (const [k, v] of Object.entries(r))
      if (
        k !== "id" &&
        !k.endsWith("Id") &&
        (v === null || typeof v !== "object" || Array.isArray(v)) &&
        !seen.includes(k)
      )
        seen.push(k);
  return seen;
};

/**
 * Download everything in a list: as a PDF with a box for each person (all details, one box after
 * the other), or as an Excel sheet. The list is read in full, not only the page on screen.
 */
export function ExportData({
  title,
  filename,
  load,
}: {
  title: string;
  filename: string;
  load: () => Promise<Row[]>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [boxes, setBoxes] = useState<PrintBox[] | null>(null);

  const run = async (kind: "pdf" | "csv") => {
    setBusy(true);
    setError("");
    try {
      const rows = await load();
      if (!rows.length) return setError("There is nothing to download yet.");
      const keys = keysOf(rows);
      if (kind === "csv") {
        downloadCsv(`${filename}.csv`, [
          keys.map(prettyKey),
          ...rows.map((r) => keys.map((k) => show(r[k]))),
        ]);
        setOpen(false);
        return;
      }
      setBoxes(
        rows.map((r, i) => {
          const t = TITLE_KEYS.find((k) => show(r[k]));
          const s = SUB_KEYS.find((k) => show(r[k]));
          return {
            key: String(r.id ?? i),
            title: t ? show(r[t]) : `#${i + 1}`,
            subtitle: s ? `${prettyKey(s)}: ${show(r[s])}` : undefined,
            lines: keys
              .filter((k) => k !== t && k !== s && show(r[k]))
              .map((k) => [prettyKey(k), show(r[k])] as [string, string]),
          };
        }),
      );
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the list. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Download
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => !busy && setOpen(o)}
        title={`Download ${title}`}
        description="Everything in this list, not only this page. Filters on the screen are not applied."
      >
        <div className="grid gap-3">
          <Button disabled={busy} onClick={() => void run("pdf")}>
            {busy ? "Getting the list…" : "PDF: a box for each person"}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => void run("csv")}>
            Excel sheet (CSV)
          </Button>
          {error ? (
            <p role="alert" className="text-bad text-sm font-medium">
              {error}
            </p>
          ) : null}
        </div>
      </Dialog>
      {boxes ? (
        <PrintBoxes open onOpenChange={() => setBoxes(null)} title={title} boxes={boxes} />
      ) : null}
    </>
  );
}
