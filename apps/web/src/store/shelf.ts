import { Dexie, liveQuery, type EntityTable } from 'dexie';
import { useEffect, useState } from 'react';
import type { Schemas } from '@/api/types';
import { nameOf, remember } from './names';

export type NoteTree = Record<string, unknown>;
/**
 * A note as this device has it.
 *
 * `rev` is the version on the server that it was written on; 0 means the server has not seen it. `edit` goes up with
 * every change made here, so an answer to an older change is never taken for an answer to the latest one.
 */
export interface KeptNote {
  id: string;
  kind: Schemas['NoteOut']['kind'];
  title: string;
  doc: NoteTree;
  body: string;
  subject_id: string | null;
  lesson_id: string | null;
  about: Schemas['NoteAbout'] | null;
  rev: number;
  edit: number;
  /** The version whose words came from elsewhere, so an open editor knows when to start again from them. */
  origin: number;
  updated_at: string;
  state: 'sent' | 'waiting' | 'removed' | 'refused';
  /** Kept beside what another device wrote. */
  copy?: boolean;
  /** The note that a copy was split from, and the version that its words were written on. */
  from?: { id: string; origin: number };
  /** The part of a lesson that the learner linked in their own words. Nothing for a note of the whole lesson. */
  segment_id?: string | null;
}
/** A note that was deleted, whole, on this device only and for thirty days. */
export interface GoneNote extends KeptNote { gone_at: string }
export interface Fact { key: string; value: unknown }

export type Shelf = Dexie & { notes: EntityTable<KeptNote, 'id'>; facts: EntityTable<Fact, 'key'>; bin: EntityTable<GoneNote, 'id'> };

let open: { user: string; shelf: Shelf } | null = null;
/** One person's words on this device. Someone else's shelf is another database, and is never open at the same time. */
export function shelfOf(userId: string): Shelf {
  if (open?.user === userId) return open.shelf;
  open?.shelf.close();
  const shelf = new Dexie(nameOf(userId)) as Shelf;
  shelf.version(1).stores({ notes: 'id, state, updated_at, subject_id, lesson_id', facts: 'key' });
  // Everything is asked for once more, because the first shelf did not keep which part of a lesson a note is about.
  shelf.version(2).stores({ bin: 'id, gone_at' }).upgrade((change) => change.table('facts').delete('notes.at'));
  remember(userId);
  open = { user: userId, shelf };
  return shelf;
}

/** What a question to the shelf answers, now and after every change to it, from this tab or another. */
export function useLive<T>(ask: () => Promise<T>, deps: unknown[]): T | undefined {
  const [answer, setAnswer] = useState<{ deps: unknown[]; value: T } | undefined>();
  useEffect(() => {
    const line = liveQuery(ask).subscribe({ next: (value) => setAnswer({ deps, value }), error: () => undefined });
    return () => line.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller names what the question depends on
  }, deps);
  // An answer to the question before this one is not an answer to this one.
  return answer && answer.deps.length === deps.length && answer.deps.every((d, i) => Object.is(d, deps[i])) ? answer.value : undefined;
}
