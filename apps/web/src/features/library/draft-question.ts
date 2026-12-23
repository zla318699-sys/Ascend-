import type { Schemas } from '@/api/types';

export type Kind = Schemas['QuestionIn']['kind'];
export interface Row { text: string; right: boolean }
export interface Draft { concept: string; kind: Kind; stem: string; rows: Row[]; yes: boolean | null; text: string; near: string; explanation: string }
export const BLANK = '____';

const latin = (text: string) => text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/٫/g, '.').replace(/٬/g, '').trim();
const toNumber = (text: string): number | null => (/^-?\d+(\.\d+)?$/.test(latin(text)) ? Number(latin(text)) : null);

/** What the server stores, or null while something is missing. The server checks the key again by answering with it. */
export function toQuestion(d: Draft): Schemas['QuestionIn'] | null {
  const stem = d.stem.trim();
  if (stem.length < 3 || !d.concept) return null;
  const rows = d.rows.map((r) => ({ ...r, text: r.text.trim() })).filter((r) => r.text);
  const twice = new Set(rows.map((r) => r.text)).size < rows.length;
  const options = rows.map((r, i) => ({ id: `o${i + 1}`, text: r.text }));
  const right = options.filter((_, i) => rows[i]!.right).map((o) => o.id);
  const made = (answer: Record<string, unknown>, shown: typeof options = []): Schemas['QuestionIn'] => ({ concept_id: d.concept, kind: d.kind, stem, options: shown, answer, explanation: d.explanation.trim(), difficulty: 3 });
  switch (d.kind) {
    case 'choice': return options.length >= 2 && !twice && right.length === 1 ? made({ option: right[0] }, options) : null;
    case 'multi': return options.length >= 2 && !twice && right.length > 0 ? made({ options: right }, options) : null;
    case 'order': {
      if (options.length < 3 || twice) return null;
      // Written in the right order, shown in another one. Always the same other one, so two people see one question.
      const shown = [...options.slice(Math.ceil(options.length / 2)), ...options.slice(0, Math.ceil(options.length / 2))];
      return made({ order: options.map((o) => o.id) }, shown);
    }
    case 'boolean': return d.yes === null ? null : made({ value: d.yes });
    case 'short': return rows.length > 0 && !twice ? made({ points: rows.map((r, i) => ({ id: `p${i + 1}`, text: r.text })) }) : null;
    case 'cloze': {
      const accept = d.text.split(/[،,]/).map((x) => x.trim()).filter(Boolean);
      return stem.includes(BLANK) && accept.length > 0 ? made({ accept }) : null;
    }
    default: {
      const value = toNumber(d.text);
      const tolerance = d.near.trim() ? toNumber(d.near) : 0;
      return value === null || tolerance === null || tolerance < 0 ? null : made({ value, tolerance });
    }
  }
}
