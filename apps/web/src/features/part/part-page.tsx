import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import '@/ade/worlds.css';
import { OfflineBanner } from '@/app/backdrop';
import { keepSubject } from '@/features/road/last';
import '@/features/road/letters';
import { worldOf } from '@/features/road/world';
import type { Piece } from '@/ui/progress';
import { useSystemBar } from '@/ui/system-bar';
import { Ask } from './answer';
import { Beside, PartWays, type Send, type Ways } from './bits';
import { Understand } from './explain';
import './part.css';
import { Place } from './pieces';
import type { Session } from './state';
import { Steps, Strip } from './strip';
import { Try } from './try';

const later = () => import('./later');
const Told = lazy(() => later().then((x) => ({ default: x.Told })));
const Again = lazy(() => later().then((x) => ({ default: x.Again })));
const Tie = lazy(() => later().then((x) => ({ default: x.Tie })));

const STEP = { try: Try, explain: Understand, recall: Ask, feedback: Told, repair: Again, link: Tie } as const;
/** In the width of a letter: from here on what is read has a column of its own beside what is drawn. */
const BESIDE = 58;
/** Up to here the letters are so large, or the window so narrow, that the switches stand under each other (`floor` in part.css). */
const NARROW = 18.4;

export interface PartProps { session: Session; send: Send; busy: boolean; pieces: Piece[]; seconds: number; ways: Ways; onLeave: () => void; side: ReactNode; children?: ReactNode }

/**
 * One part of a lesson on a calm page, in the colour of its subject: try, understand, answer. The steps, what is asked and
 * what is right come from the server, as they do for every other lesson. This page is for a part that is guessed at first, from
 * a drawing or in words.
 */
export default function PartPage({ session, send, busy, pieces, seconds, ways, onLeave, side, children }: PartProps) {
  const page = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const [beside, setBeside] = useState<boolean | null>(null);
  const [narrow, setNarrow] = useState(false);
  useSystemBar(page, '--sky-top');
  useLayoutEffect(() => {
    const main = top.current!.parentElement!;
    const measure = () => {
      const letters = main.clientWidth / (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
      setBeside(letters >= BESIDE); setNarrow(letters <= NARROW);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(main);
    return () => watch.disconnect();
  }, []);
  useEffect(() => { const soon = setTimeout(() => void later().catch(() => undefined), 1500); return () => clearTimeout(soon); }, []);
  useEffect(() => keepSubject(session.subject_id, session.starter), [session.subject_id, session.starter]);
  // Each step is a new page to a screen reader and to the scroll position. What went wrong is read first, and is in the window.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    const first = top.current?.querySelector<HTMLElement>('[data-focus]');
    (first ?? top.current)?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: 'nearest' });
  }, [session.version]);
  if (session.step === 'summary') return null;
  const Step = STEP[session.step], world = worldOf(session.starter);
  return (
    <PartWays value={ways}><Place value={world}>
      <Beside value={beside === true}>
        <div ref={page} className="part" data-world={world} data-full={world !== 'switching' || undefined} data-step={session.step} data-beside={beside || undefined} data-narrow={narrow || undefined} data-known={beside !== null || undefined}>
          <OfflineBanner />
          <div className="part-all">
            <div className="part-page">
              <Strip session={session} pieces={pieces} seconds={seconds} send={send} busy={busy} onLeave={onLeave} />
              <main id="main" tabIndex={-1} className="part-main">
                <div key={session.version} ref={top} tabIndex={-1} className="part-step"><Steps session={session} /><Suspense fallback={null}><Step session={session} send={send} busy={busy} /></Suspense></div>
              </main>
            </div>
            {side}
          </div>
          {children}
        </div>
      </Beside>
    </Place></PartWays>
  );
}
