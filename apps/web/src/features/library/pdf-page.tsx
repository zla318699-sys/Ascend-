import { useEffect, useRef, useState } from 'react';
import { openPdf, type Pdf } from './pdf';

/** Draws one page at a time, at the sharpness of the screen, and stops work nobody will see. */
export default function PdfPage({ url, page, zoom, label, onError }: { url: string; page: number; zoom: number; label: string; onError: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const task = openPdf(url);
    let live = true;
    task.promise.then((doc) => { if (live) setPdf(doc); }, () => { if (live) onError(); });
    return () => { live = false; void task.destroy(); };
  }, [url, onError]);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry!.contentRect.width)));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const node = canvas.current;
    if (!pdf || !node || width === 0) return;
    let stop = () => {};
    let live = true;
    void pdf.getPage(page).then((sheet) => {
      if (!live) return;
      const natural = sheet.getViewport({ scale: 1 });
      const scale = (Math.min(width, 980) / natural.width) * zoom;
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = sheet.getViewport({ scale: scale * sharp });
      node.width = Math.floor(viewport.width);
      node.height = Math.floor(viewport.height);
      node.style.width = `${viewport.width / sharp}px`;
      const task = sheet.render({ canvas: node, viewport });
      stop = () => task.cancel();
      task.promise.catch(() => undefined);
    }, () => { if (live) onError(); });
    return () => { live = false; stop(); };
  }, [pdf, page, width, zoom, onError]);
  // Left to right, whatever the page around it: a canvas in a right-to-left page draws every letter on the wrong side of its place.
  return <div ref={frame} className="overflow-x-auto"><canvas ref={canvas} dir="ltr" role="img" aria-label={label} className="mx-auto block max-w-none bg-white shadow-soft" /></div>;
}
