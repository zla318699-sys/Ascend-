import type { Schemas } from '@/api/types';
import type { I18n } from '@/i18n';
import type { Tone } from '@/ui/feedback';

/** What the shelves, the drawer and the search say of a file, in one place. */
export type Doc = Schemas['DocumentOut'];
export const busy = (d: Doc) => d.status === 'queued' || d.status === 'reading' || d.status === 'ocr';
export const tone: Record<Doc['status'], Tone> = { queued: 'neutral', reading: 'due', ocr: 'due', ready: 'success', needs_attention: 'warning', failed: 'error' };
export const kindKey = { study_guide: 'library.kindGuide', exam: 'library.kindExam', exam_solution: 'library.kindSolution' } as const;

/** Four states for whoever looks for a file: it can be used, it is on its way, something in it is not clear, or it could not be read. */
export const STATES = ['ready', 'reading', 'unclear', 'failed'] as const;
export type FileState = (typeof STATES)[number];
export const stateOf = (d: Doc): FileState => (busy(d) ? 'reading' : d.status === 'needs_attention' ? 'unclear' : d.status === 'failed' ? 'failed' : 'ready');

/** The numbers of a few pages, in words. */
export const listed = (pages: unknown, { comma, number }: I18n) => (Array.isArray(pages) ? pages : []).slice(0, 12).map((n) => number(Number(n))).join(comma);
