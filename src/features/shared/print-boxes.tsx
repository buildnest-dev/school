"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Letterhead, useBrand } from "./brand";
import { downloadBoxesPdf } from "./pdf-boxes";

export interface PrintBox {
  key: string;
  title: string;
  subtitle?: string;
  lines: [string, string][];
  /** Shown in bold under the lines, for example "Net pay". */
  total?: [string, string];
}

const CSS = `@media print {
  body * { visibility: hidden !important; }
  #print-boxes, #print-boxes * { visibility: visible !important; }
  #print-boxes { position: absolute; left: 0; top: 0; width: 100%; max-height: none !important; overflow: visible !important; background: #fff; padding: 10mm; }
  .no-print { display: none !important; }
  .print-box { break-inside: avoid; page-break-inside: avoid; }
}`;

/**
 * Many records on paper as boxes: one box for each person, two across, with the school's
 * letterhead on top. "Print" also saves it as a PDF.
 */
export function PrintBoxes({
  open,
  onOpenChange,
  title,
  note,
  boxes,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  note?: string;
  boxes: PrintBox[];
}) {
  const { brand } = useBrand();
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} description={note}>
      <style>{CSS}</style>
      <div className="no-print mb-3 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={() =>
            void downloadBoxesPdf({
              brand,
              title,
              note,
              boxes,
              filename: title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, ""),
            })
          }
        >
          Download PDF
        </Button>
        <Button type="button" variant="ghost" onClick={() => window.print()}>
          Print
        </Button>
        <span className="text-muted text-sm">{boxes.length} in this file.</span>
      </div>
      <div
        id="print-boxes"
        className="grid max-h-[70vh] gap-4 overflow-y-auto bg-white p-2 text-sm"
      >
        <Letterhead brand={brand} title={title} subtitle={note} />
        <div className="grid gap-3 sm:grid-cols-2">
          {boxes.map((b) => (
            <section key={b.key} className="print-box border-ink rounded border p-3">
              <h3 className="text-base font-bold">{b.title}</h3>
              {b.subtitle ? <p className="text-muted text-xs">{b.subtitle}</p> : null}
              <dl className="mt-2 grid gap-0.5">
                {b.lines.map(([k, v], i) => (
                  <div key={`${k}-${i}`} className="grid grid-cols-[1fr_1.2fr] gap-2">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-medium break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              {b.total ? (
                <p className="border-ink mt-2 flex justify-between border-t pt-1 font-bold">
                  <span>{b.total[0]}</span>
                  <span>{b.total[1]}</span>
                </p>
              ) : null}
            </section>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
