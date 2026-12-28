import MiniSearch from 'minisearch';
import type { Schemas } from '@/api/types';
import type { KeptNote } from '@/store/shelf';
import { stem, wordsOf } from './arabic';

export type Kind = Schemas['CatalogueItem']['kind'] | 'note' | 'page';
export interface Entry {
  /** Kind and id together, because two kinds may share an id. */
  key: string;
  kind: Kind;
  id: string;
  title: string;
  text: string;
  words: string;
  subject_id: string | null;
  lesson_id: string | null;
}
export interface Found extends Entry { score: number }

export const fromCatalogue = (items: Schemas['CatalogueItem'][]): Entry[] =>
  items.map((i) => ({ key: `${i.kind}:${i.id}`, kind: i.kind, id: i.id, title: i.title, text: i.text ?? '', words: (i.words ?? []).join(' '), subject_id: i.subject_id, lesson_id: i.lesson_id ?? null }));
export const fromNotes = (notes: KeptNote[], untitled: string): Entry[] =>
  notes.filter((n) => n.state !== 'removed').map((n) => ({ key: `note:${n.id}`, kind: 'note', id: n.id, title: n.title || untitled, text: n.body.slice(0, 4000), words: '', subject_id: n.subject_id, lesson_id: n.lesson_id }));

/** What a name should count for, when two things fit as well: a place first, then what it holds. */
const WEIGHT: Record<Kind, number> = { page: 1.5, subject: 1.35, lesson: 1.15, concept: 1.1, document: 1, note: 1 };

/**
 * Search on the device: by any form of an Arabic word, by its beginning, and with a slip or two. It holds one person's
 * names only, and is built again from their own shelf.
 */
export function createIndex(entries: Entry[]) {
  const index = new MiniSearch<Entry>({
    idField: 'key',
    fields: ['title', 'words', 'text'],
    storeFields: ['key', 'kind', 'id', 'title', 'text', 'words', 'subject_id', 'lesson_id'],
    tokenize: wordsOf,
    // The word as it is written and what its forms share, so both an exact and a related form are found.
    processTerm: (word) => { const root = stem(word); return root === word ? word : [word, root]; },
  });
  const seen = new Set<string>();
  index.addAll(entries.filter((e) => !seen.has(e.key) && seen.add(e.key)));
  return {
    find(query: string, options: { kinds?: Kind[]; subject?: string | null; most?: number; /** Nothing rather than what has some of the words. */ every?: boolean } = {}): Found[] {
      const words = wordsOf(query);
      if (words.length === 0) return [];
      const { kinds, subject, most = 24, every } = options;
      const search = (combineWith: 'AND' | 'OR') => index.search(query, {
        combineWith, boost: { title: 4, words: 2.5 },
        prefix: (term) => term.length > 1,
        fuzzy: (term) => (term.length > 7 ? 2 : term.length > 4 ? 1 : false),
        boostDocument: (_id: string, _term: string, stored?: Record<string, unknown>) => WEIGHT[(stored as Entry | undefined)?.kind ?? 'note'],
        filter: (hit) => (!kinds || kinds.includes(hit.kind as Kind)) && (!subject || hit.subject_id === subject),
      });
      // Every word first. When nothing has them all, whatever has some.
      const all = search('AND');
      return ((all.length > 0 || every ? all : search('OR')) as unknown as Found[]).slice(0, most);
    },
    size: index.documentCount,
  };
}
export type Index = ReturnType<typeof createIndex>;
