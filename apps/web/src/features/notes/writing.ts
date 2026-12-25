import { useEffect, useRef, useState } from 'react';
import type { Patch } from './sync';

/** Takes what is typed to the device a moment after the last key, and at once when the page is left. */
export function useWriting(keep: (patch: Patch) => Promise<unknown>) {
  const [writing, setWriting] = useState(false);
  const waiting = useRef<{ patch: Patch; timer?: ReturnType<typeof setTimeout> }>({ patch: {} });
  const flush = useRef(() => {});
  useEffect(() => {
    flush.current = () => {
      clearTimeout(waiting.current.timer);
      const { patch } = waiting.current;
      waiting.current = { patch: {} };
      if (Object.keys(patch).length > 0) void keep(patch).then(() => { if (Object.keys(waiting.current.patch).length === 0) setWriting(false); });
    };
  });
  useEffect(() => {
    const leave = () => flush.current();
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', leave);
    return () => { window.removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', leave); leave(); };
  }, []);
  return {
    /** The last keys are not on the device yet. */
    writing,
    put: (patch: Patch, now = false) => {
      setWriting(true);
      clearTimeout(waiting.current.timer);
      waiting.current = { patch: { ...waiting.current.patch, ...patch }, timer: setTimeout(() => flush.current(), 350) };
      if (now) flush.current();
    },
    /** The last keys reach the device before something is done with the whole note: deleting it, or taking it along. */
    settle: async () => { clearTimeout(waiting.current.timer); const { patch } = waiting.current; waiting.current = { patch: {} }; if (Object.keys(patch).length > 0) await keep(patch); setWriting(false); },
  };
}
