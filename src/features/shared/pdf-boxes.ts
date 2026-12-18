import type { Brand } from "./brand";
import type { PrintBox } from "./print-boxes";

/**
 * A real PDF file of boxes, one for each person, two across, with the school's letterhead on the
 * first page. It is drawn directly (no print box). Text outside the standard PDF fonts, such as
 * Hindi names, is drawn as a picture of the text so that it never turns into broken letters.
 */
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 36;
const GAP = 12;
const COL_W = (PAGE_W - M * 2 - GAP) / 2;
const PAD = 9;

const plain = (s: string) =>
  s
    .replace(/₹/g, "Rs. ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim();
const isLatin = (s: string) => /^[\u0020-\u007e\u00a0-\u00ff]*$/.test(s);

/** Draws text that the PDF fonts cannot show, using the browser's own fonts, as a small picture. */
function textImage(text: string, px: number, bold: boolean, color: string, maxW: number) {
  const scale = 3;
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  if (!g) return null;
  const font = `${bold ? "700" : "400"} ${px * scale}px system-ui, "Noto Sans", "Nirmala UI", sans-serif`;
  g.font = font;
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width / scale > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  const lh = px * 1.3;
  c.width = Math.ceil(maxW * scale);
  c.height = Math.ceil(lines.length * lh * scale);
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = "top";
  lines.forEach((l, i) => g.fillText(l, 0, i * lh * scale));
  return { url: c.toDataURL("image/png"), w: maxW, h: lines.length * lh, lines: lines.length };
}

export async function downloadBoxesPdf({
  brand,
  title,
  note,
  boxes,
  filename,
}: {
  brand: Brand;
  title: string;
  note?: string;
  boxes: PrintBox[];
  filename: string;
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let y = M;

  const font = (bold: boolean, size: number, color: [number, number, number] = [27, 29, 24]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  /** Height a piece of text will take in a column of this width. */
  const measure = (text: string, size: number, bold: boolean, w: number) => {
    const t = plain(text);
    if (isLatin(t)) {
      font(bold, size);
      return doc.splitTextToSize(t, w).length * size * 1.25;
    }
    return textImage(t, size, bold, "#000", w)?.h ?? size * 1.25;
  };
  const put = (
    text: string,
    x: number,
    top: number,
    size: number,
    bold: boolean,
    w: number,
    color: [number, number, number] = [27, 29, 24],
    align: "left" | "right" = "left",
  ) => {
    const t = plain(text);
    if (isLatin(t)) {
      font(bold, size, color);
      const lines: string[] = doc.splitTextToSize(t, w);
      lines.forEach((l, i) =>
        doc.text(l, align === "right" ? x + w : x, top + size * 0.95 + i * size * 1.25, { align }),
      );
      return;
    }
    const img = textImage(t, size, bold, `rgb(${color.join(",")})`, w);
    if (img) doc.addImage(img.url, "PNG", x, top, img.w, img.h);
  };

  // letterhead
  let textX = M;
  if (brand.logo) {
    try {
      doc.addImage(brand.logo, M, y, 44, 44);
      textX = M + 56;
    } catch {
      /* a logo the PDF cannot read is left out */
    }
  }
  put(brand.name, textX, y, 16, true, PAGE_W - M - textX);
  const contact = [brand.address, [brand.phone, brand.email].filter(Boolean).join(" | ")]
    .filter(Boolean)
    .join("  -  ");
  if (contact) put(contact, textX, y + 22, 8.5, false, PAGE_W - M - textX, [106, 108, 99]);
  y += 54;
  doc
    .setDrawColor(27, 29, 24)
    .setLineWidth(1.2)
    .line(M, y, PAGE_W - M, y);
  y += 12;
  put(title, M, y, 13, true, PAGE_W - M * 2);
  const stamp = `${boxes.length} in this file  -  ${new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
  put(stamp, M, y, 9, false, PAGE_W - M * 2, [106, 108, 99], "right");
  y += 20;
  if (note) {
    put(note, M, y, 8.5, false, PAGE_W - M * 2, [106, 108, 99]);
    y += measure(note, 8.5, false, PAGE_W - M * 2) + 4;
  }
  y += 6;

  const LABEL_W = (COL_W - PAD * 2) * 0.4 - 4;
  const VALUE_W = (COL_W - PAD * 2) * 0.6;
  const boxHeight = (b: PrintBox) => {
    let h = PAD + measure(b.title, 11, true, COL_W - PAD * 2);
    if (b.subtitle) h += measure(b.subtitle, 8, false, COL_W - PAD * 2) + 1;
    h += 6;
    for (const [k, v] of b.lines)
      h += Math.max(measure(k, 8, false, LABEL_W), measure(v, 8.5, true, VALUE_W)) + 2.5;
    if (b.total) h += 14;
    return h + PAD - 2;
  };
  const drawBox = (b: PrintBox, x: number, top: number, h: number) => {
    doc.setDrawColor(27, 29, 24).setLineWidth(0.8).roundedRect(x, top, COL_W, h, 3, 3);
    let cy = top + PAD;
    put(b.title, x + PAD, cy, 11, true, COL_W - PAD * 2);
    cy += measure(b.title, 11, true, COL_W - PAD * 2);
    if (b.subtitle) {
      put(b.subtitle, x + PAD, cy + 1, 8, false, COL_W - PAD * 2, [106, 108, 99]);
      cy += measure(b.subtitle, 8, false, COL_W - PAD * 2) + 1;
    }
    cy += 6;
    for (const [k, v] of b.lines) {
      put(k, x + PAD, cy, 8, false, LABEL_W, [106, 108, 99]);
      put(v, x + PAD + LABEL_W + 4, cy, 8.5, true, VALUE_W);
      cy += Math.max(measure(k, 8, false, LABEL_W), measure(v, 8.5, true, VALUE_W)) + 2.5;
    }
    if (b.total) {
      doc
        .setDrawColor(27, 29, 24)
        .setLineWidth(0.6)
        .line(x + PAD, cy + 1, x + COL_W - PAD, cy + 1);
      put(b.total[0], x + PAD, cy + 4, 9.5, true, COL_W / 2 - PAD);
      put(b.total[1], x + PAD, cy + 4, 9.5, true, COL_W - PAD * 2, [27, 29, 24], "right");
    }
  };

  for (let i = 0; i < boxes.length; i += 2) {
    const pair = boxes.slice(i, i + 2);
    const heights = pair.map(boxHeight);
    const rowH = Math.max(...heights);
    if (y + rowH > PAGE_H - M - 14) {
      doc.addPage();
      y = M;
    }
    pair.forEach((b, j) => drawBox(b, M + j * (COL_W + GAP), y, rowH));
    y += rowH + GAP;
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    font(false, 8, [106, 108, 99]);
    doc.text(`${plain(brand.name)}  -  ${plain(title)}`, M, PAGE_H - 20);
    doc.text(`Page ${p} of ${pages}`, PAGE_W - M, PAGE_H - 20, { align: "right" });
  }
  doc.save(`${filename}.pdf`);
}
