import type { Answer } from './question';

/** What was written so far, kept for as long as this tab is open. A page that is loaded again in the middle of an answer still has it. */
const keyOf = (id: string) => `ascend.draft.${id}`;
export const readDraft = (id: string): Answer => {
  try { return JSON.parse(sessionStorage.getItem(keyOf(id)) ?? '{}') as Answer; } catch { return {}; }
};
export const writeDraft = (id: string, answer: Answer | null) => {
  try { if (answer) sessionStorage.setItem(keyOf(id), JSON.stringify(answer)); else sessionStorage.removeItem(keyOf(id)); } catch { /* private mode: the draft lives in memory only */ }
};
