import { useEffect, useRef, useState } from 'react';
import type { Patch } from './sync';

/** How long after the last key, and how long at most for somebody who does not stop. In milliseconds. */
const PAUSE = 350, MOST = 1500;

/**
 * Takes what is typed to the device a moment after the last key, in between when nobody stops, and at once when the
 * page is left. A page that is closed may be gone before the device has answered, so then it is held as well: `last`.
 */
export function useWriting(keep: (patch: Patch) => Promise<unknown>, last: { hold: (patch: Patch) => void; letGo: () => void }) {
  const [writing, setWriting] = useState(false);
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
    /** The last keys are not on the device yet. */
    writing,
    put: (patch: Patch, now = false) => {
      setWriting(true);
      clearTimeout(waiting.current.timer);
      const since = waiting.current.since ?? performance.now();
      waiting.current = { patch: { ...waiting.current.patch, ...patch }, since, timer: setTimeout(() => flush.current(), Math.max(0, Math.min(PAUSE, since + MOST - performance.now()))) };
      if (now) flush.current();
    },
    /** The last keys reach the device before something is done with the whole note: deleting it, or taking it along. */
    settle: async () => { clearTimeout(waiting.current.timer); const { patch } = waiting.current; waiting.current = { patch: {} }; if (Object.keys(patch).length > 0) await keep(patch); setWriting(false); },
  };
}
