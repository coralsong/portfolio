/*
  Turns a PDF into one JPEG per page, in the browser (used by the Studio's "Upload PDF").
  pdf.js is loaded only when needed so it doesn't weigh down the Studio.
*/

const LONG_SIDE = 2400; // px for the longer edge of each page image
const QUALITY = 0.88;

export async function pdfToPageImages(
  file: File,
  onPage: (image: Blob, pageNumber: number, total: number) => Promise<void> | void,
) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const total = doc.numPages;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  try {
    // one page at a time keeps memory low even for long books
    for (let n = 1; n <= total; n++) {
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: LONG_SIDE / Math.max(base.width, base.height) });
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      ctx.fillStyle = "#ffffff"; // PDFs are transparent where nothing is printed
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      page.cleanup();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(`Couldn't render page ${n}`))), "image/jpeg", QUALITY),
      );
      await onPage(blob, n, total);
    }
  } finally {
    await task.destroy();
  }
  return total;
}
