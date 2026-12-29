import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { api, OfflineError } from '@/api/client';
import { newId } from '@/api/id';
import { shelfKey } from '@/api/space';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useWords } from '@/i18n/words';
import { shelfOf, type KeptNote, type Shelf } from '@/store/shelf';
import { hold, letGo } from '@/store/last-keys';
import { createSync, treeOf, type Patch, type Remote } from './sync';
import { noteWords } from './words';

export const remote: Remote = {
  changes: (since) => api.get<Schemas['NoteChanges']>('/notes/changes', { since }),
  read: (id) => api.get<Schemas['NoteDetail']>(`/notes/${id}`),
  write: (id, note) => api.put<Schemas['NoteDetail']>(`/notes/${id}`, note),
  remove: (id) => api.delete<void>(`/notes/${id}`),
};

/** How long after the last change, and how long at most after the first. In milliseconds. */
const PAUSE = 1500, MOST = 3000;

export type Carrying = 'still' | 'busy' | 'offline' | 'failed';
export interface Split { from: string; to: string }
let state: Carrying = 'still';
const listeners = new Set<() => void>();
const tell = (next: Carrying) => { state = next; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export function useShelf(): Shelf {
  const key = shelfKey(useAccount());
  return useMemo(() => shelfOf(key), [key]);
}

/** Carries notes to and from the server while a page that shows them is open: at once, when the network returns, when the tab is looked at again, and a moment after the last key. */
export function useCarry(): { state: Carrying; soon: () => void; write: ReturnType<typeof createSync>['write']; /** The last time that an open note and another device disagreed: where this device's words went. */ split: Split | null } {
  const shelf = useShelf();
  const say = useWords(noteWords);
  const copy = say('copyOf');
  const [split, setSplit] = useState<Split | null>(null);
  const sync = useMemo(() => createSync(shelf, remote, (title) => (title ? `${title} (${copy})` : copy), newId, (from, to) => setSplit({ from, to })), [shelf, copy]);
  const run = useCallback(() => {
    tell('busy');
    sync.run().then(() => tell('still'), (error: unknown) => tell(error instanceof OfflineError ? 'offline' : 'failed'));
  }, [sync]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const since = useRef<number | undefined>(undefined);
  // After a pause, and for somebody who only makes short ones a while after the first word that waits. Else nothing would leave before they stop.
  const soon = useCallback(() => {
    clearTimeout(timer.current);
    since.current ??= performance.now();
    timer.current = setTimeout(() => { since.current = undefined; run(); }, Math.max(0, Math.min(PAUSE, since.current + MOST - performance.now())));
  }, [run]);
  useEffect(() => {
    run();
    const look = () => { if (document.visibilityState === 'visible') run(); };
    window.addEventListener('online', run);
    document.addEventListener('visibilitychange', look);
    return () => { clearTimeout(timer.current); window.removeEventListener('online', run); document.removeEventListener('visibilitychange', look); };
  }, [run]);
  return { state: useSyncExternalStore(subscribe, () => state), soon, write: sync.write, split };
}

/** Where the last keys of one note are held while a page closes. `first` is what the note begins with, if nobody has made it yet. */
export function useLastKeys() {
  const key = shelfKey(useAccount());
  return (id: string) => ({ hold: (patch: Patch, first?: Parameters<typeof hold>[3]) => hold(key, id, patch, first), letGo: () => letGo(key, id) });
}

/** A new note on the shelf. It has its id before the server hears of it, so it can be opened and written at once. */
export async function startNote(shelf: Shelf, patch: Partial<KeptNote> = {}): Promise<string> {
  const id = patch.id ?? newId();
  await shelf.notes.add({ id, kind: 'note', title: '', doc: treeOf(''), body: '', subject_id: null, lesson_id: null, about: null, rev: 0, origin: 0, edit: 1, updated_at: new Date().toISOString(), state: 'waiting', ...patch });
  return id;
}
