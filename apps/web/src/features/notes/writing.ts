import { useEffect, useRef, useState } from 'react';
import type { Patch } from './sync';

/** How long after the last key, and how long at most for somebody who does not stop. In milliseconds. */
const PAUSE = 350, MOST = 1500;

/**
 * Takes what is typed to the device a moment after the last key, in between when nobody stops, and at once when the
 * page is left. A page that is closed may be gone before the device has answered, so then it is held as well: `last`.
 *
 * `shown` is the edit of the note that the page shows. The page sees what is on the device a moment after it was put
 * there. Until then it would say of the new words what is true of the ones before them: that they are in the account.
 */
export function useWriting(keep: (patch: Patch) => Promise<unknown>, last: { hold: (patch: Patch) => void; letGo: () => void }, shown: number | undefined) {
  const [writing, setWriting] = useState(false);
  const [before, setBefore] = useState<number | null | undefined>(null);
  // The page has caught up. A note that comes from another device begins to count anew, and may come to the same number.
  if (before !== null && !writing && shown !== before) setBefore(null);
  const waiting = useRef<{ patch: Patch; since?: number; timer?: ReturnType<typeof setTimeout> }>({ patch: {} });
  const flush = useRef((_leaving?: boolean) => {});
  useEffect(() => {
    flush.current = (leaving = false) => {
      clearTimeout(waiting.current.timer);
      const { patch } = waiting.current;
      waiting.current = { patch: {} };
      if (Object.keys(patch).length === 0) return;
      if (leaving) last.hold(patch);
      void keep(patch).then(() => { if (leaving) last.letGo(); if (Object.keys(waiting.current.patch).length === 0) setWriting(false); });
    };
  });
  useEffect(() => {
    const leave = () => flush.current(true);
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', leave);
    return () => { window.removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', leave); flush.current(); };
  }, []);
  return {
    /** The last keys are not on the device yet, or the page does not see them there. */
    writing: writing || shown === before,
    put: (patch: Patch, now = false) => {
      setWriting(true);
      setBefore(shown);
      clearTimeout(waiting.current.timer);
      const since = waiting.current.since ?? performance.now();
      waiting.current = { patch: { ...waiting.current.patch, ...patch }, since, timer: setTimeout(() => flush.current(), Math.max(0, Math.min(PAUSE, since + MOST - performance.now()))) };
      if (now) flush.current();
    },
    /** The last keys reach the device before something is done with the whole note: deleting it, or taking it along. */
    settle: async () => { clearTimeout(waiting.current.timer); const { patch } = waiting.current; waiting.current = { patch: {} }; if (Object.keys(patch).length > 0) await keep(patch); setWriting(false); },
  };
}
