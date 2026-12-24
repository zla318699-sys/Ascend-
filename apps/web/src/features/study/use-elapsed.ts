import { useEffect, useState } from 'react';

/** Seconds this page has been open and visible. */
export function useElapsed(): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) setSeconds((s) => s + 1); }, 1000);
    return () => clearInterval(timer);
  }, []);
  return seconds;
}
