import { useState, type ReactNode } from 'react';
import { Backdrop, OfflineBanner } from '@/app/backdrop';
import { UpdatePrompt } from '@/app/update-host';
import { cx } from '@/ui/cx';
import { Mark } from '@/ui/mark';
import { Lean } from '@/ui/motion';
import { Thing } from '@/ui/thing';
import type { ThingName } from '@/ui/things';
import { FRAME } from './frame';

/** The table by the window that everything else in the app is seen in. The words are beside it, never on it. */
export function Scenery({ thing, word, className }: { thing: ThingName; word: string; className?: string }) {
  // Where the page itself already showed the wall, the light and the object, they stay. They do not come in twice.
  const [shown, setShown] = useState(() => ('first' in document.documentElement.dataset ? thing : null));
  if (shown !== null && shown !== thing) setShown(null);
  return (
    <section aria-hidden className={cx(FRAME.stage, className)}>
      <div className={cx(FRAME.set, !shown && 'daylight')} />
      <span className="word-in stage-word absolute end-[-0.03em] top-[3%] -z-1 text-[min(26cqi,10rem)]"><bdi dir="ltr">{word}</bdi></span>
      <Lean className={FRAME.thing}><div key={thing} className={cx(!shown && 'set-down')}><Thing name={thing} first sizes="(min-width: 64rem) 30rem, 8.5rem" className="w-full" /></div></Lean>
    </section>
  );
}

export function AuthLayout({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className={FRAME.page}>
      <Backdrop />
      <OfflineBanner />
      <main className={FRAME.main}>
        <Scenery thing="seed" word="ASCEND" className={FRAME.scene} />
        <div className={FRAME.card}>
          <header className={FRAME.head}><Mark className={FRAME.mark} /><h1 className={FRAME.title}>{title}</h1><p className={FRAME.hint}>{hint}</p></header>
          {children}
        </div>
      </main>
      <UpdatePrompt />
    </div>
  );
}
