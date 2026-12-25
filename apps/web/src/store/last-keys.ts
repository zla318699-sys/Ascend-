/**
 * What was typed in the last moment before a page is closed. The database of the device may not finish by then. This
 * store is written at once, so the words are here when the page is opened again, and are put into their note before
 * anybody reads it.
 */
import type { EntityTable } from 'dexie';
import { LAST_KEYS, partsOf } from './names';
import type { KeptNote } from './shelf';

type Words = Partial<Pick<KeptNote, 'title' | 'doc' | 'body' | 'subject_id' | 'lesson_id' | 'kind' | 'about'>>;
interface Held { patch: Words; /** What the note begins with, when these are its first words. */ first?: Words; at: string }

const nameOf = (key: string, id: string) => `${LAST_KEYS}${key}.${id}`;
export function hold(key: string, id: string, patch: Words, first?: Words): void {
  try { localStorage.setItem(nameOf(key, id), JSON.stringify({ patch, ...(first ? { first } : {}), at: new Date().toISOString() } satisfies Held)); } catch { /* storage blocked or full: the database is all there is */ }
}
export function letGo(key: string, id: string): void { try { localStorage.removeItem(nameOf(key, id)); } catch { /* nothing was held */ } }

const held = (key: string): [string, Held][] => {
  try {
    return Object.keys(localStorage).flatMap((name) => {
      const at = partsOf(name);
      if (at?.key !== key) return [];
      try { return [[at.id, JSON.parse(localStorage.getItem(name) ?? '') as Held] as [string, Held]]; } catch { localStorage.removeItem(name); return []; }
    });
  } catch { return []; }
};

/** Runs before the first question to a shelf is answered. Words that the database did get in time change nothing. */
export async function takeIn(notes: EntityTable<KeptNote, 'id'>, key: string): Promise<void> {
  for (const [id, { patch, first, at }] of held(key)) {
    const note = await notes.get(id);
    if (note && note.state !== 'removed') {
      const had = Object.entries(patch).every(([name, value]) => JSON.stringify(note[name as keyof KeptNote]) === JSON.stringify(value));
      if (!had) await notes.update(id, { ...patch, edit: note.edit + 1, state: 'waiting', updated_at: at });
    } else if (!note && first) {
      await notes.add({ kind: 'note', title: '', doc: {}, body: '', subject_id: null, lesson_id: null, about: null, segment_id: null, ...first, ...patch, id, rev: 0, origin: 0, edit: 1, updated_at: at, state: 'waiting' });
    }
    letGo(key, id);
  }
}
