import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

/** Image decoders and standard fonts come from our own server, never from a CDN. */
export const openPdf = (url: string) => getDocument({ url, withCredentials: true, wasmUrl: '/pdfjs/wasm/', standardFontDataUrl: '/pdfjs/standard_fonts/', cMapUrl: '/pdfjs/cmaps/', disableAutoFetch: true, disableStream: true });
export type Pdf = PDFDocumentProxy;
