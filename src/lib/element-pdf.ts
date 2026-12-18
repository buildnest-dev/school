/**
 * Saves what is on screen inside `el` as an A4 PDF file (several pages when it is long), without
 * the print box. The page is drawn as a picture, so it looks exactly as it does on screen.
 */
export async function downloadElementPdf(el: HTMLElement, filename: string) {
  const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
    import("jspdf"),
    import("html2canvas"),
  ]);
  // The preview scrolls inside a box; draw all of it, not only what is visible.
  const canvas = await html2canvas(el, {
    scale: 2,
    backgroundColor: "#ffffff",
    useCORS: true,
    height: el.scrollHeight,
    windowHeight: el.scrollHeight,
    onclone: (doc) => {
      const c = doc.getElementById(el.id);
      if (c) {
        c.style.maxHeight = "none";
        c.style.overflow = "visible";
      }
    },
  });
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 24;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const ratio = width / canvas.width;
  const sliceH = (doc.internal.pageSize.getHeight() - margin * 2) / ratio;
  for (let y = 0, page = 0; y < canvas.height; y += sliceH, page++) {
    const h = Math.min(sliceH, canvas.height - y);
    const part = document.createElement("canvas");
    part.width = canvas.width;
    part.height = Math.ceil(h);
    part.getContext("2d")?.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
    if (page) doc.addPage();
    doc.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", margin, margin, width, h * ratio);
  }
  doc.save(`${filename}.pdf`);
}
