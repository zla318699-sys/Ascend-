import { useSyncExternalStore } from 'react';
import { isWorld, worldOf, type WorldId } from './world';

/*
 * The subject that was studied last on this device, and the place that it has. Its road is the first page, boot.js asks for
 * its lessons and its ground early, and the bar and the page of the learner have its colours. The pages that ask and correct
 * write it down, so whoever comes out of a lesson comes out on its road.
 */
const LAST = 'ascend.road.of', PLACE = 'ascend.road.in';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const heard = new Set<() => void>();
/** What this window has seen, for a device that keeps nothing. */
let now: WorldId | undefined;
export const lastSubject = (): string | null => read(LAST);
const lastWorld = (): WorldId => { const kept = now ?? read(PLACE); return isWorld(kept) ? kept : 'switching'; };
export const keepSubject = (id: string, starter: string | null | undefined) => {
  const was = lastWorld();
  now = worldOf(starter);
  try { localStorage.setItem(LAST, id); localStorage.setItem(PLACE, now); } catch { /* storage blocked: the first subject stands there next time */ }
  if (now !== was) for (const tell of heard) tell();
};
const listen = (tell: () => void) => { heard.add(tell); return () => { heard.delete(tell); }; };
/** The place whose colours stand around a page. */
export const useLastWorld = (): WorldId => useSyncExternalStore(listen, lastWorld);
