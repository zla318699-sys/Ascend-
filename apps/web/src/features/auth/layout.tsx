import type { ReactNode } from 'react';
import { Backdrop, OfflineBanner } from '@/app/shell';
import { UpdatePrompt } from '@/app/update';
import { Mark } from '@/ui/mark';
import { Lean } from '@/ui/motion';
import { Thing } from '@/ui/thing';
import type { ThingName } from '@/ui/things';

/** The table by the window that everything else in the app is seen in. The words are beside it, never on it. */
export function Scenery({ thing, word, className }: { thing: ThingName; word: string; className?: string }) {
  return (
    <section aria-hidden className={`stage ink-room @container/stage ${className ?? ''}`}>
      <div className="stage-set daylight [--table-h:31%]" />
      <span className="word-in stage-word absolute end-[-0.03em] top-[3%] -z-1 text-[min(26cqi,10rem)]"><bdi dir="ltr">{word}</bdi></span>
      <Lean className="absolute inset-x-0 bottom-[13%] mx-auto lg:bottom-[5%] w-[min(56cqi,15rem)] lg:w-[min(86cqi,30rem)]"><div key={thing} className="set-down"><Thing name={thing} first sizes="(min-width: 64rem) 30rem, 15rem" className="w-full" /></div></Lean>
    </section>
  );
}

export function AuthLayout({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <Backdrop />
      <OfflineBanner />
      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start px-3 pt-3 pb-8 lg:grid-cols-[minmax(0,26.5rem)_minmax(0,1fr)] lg:content-center lg:gap-8 lg:px-8">
        <Scenery thing="seed" word="ASCEND" className="h-[15.5rem] lg:order-2 lg:h-auto lg:min-h-[min(42rem,86dvh)]" />
        <div className="tile ink-room z-1 -mt-8 grid w-full max-w-md content-center gap-6 justify-self-center p-5 sm:p-8 lg:mt-0 lg:self-center">
          <header className="grid gap-1"><Mark className="mb-3 w-12 max-lg:hidden" /><h1 className="text-title">{title}</h1><p className="text-muted">{hint}</p></header>
          {children}
        </div>
      </main>
      <UpdatePrompt />
    </div>
  );
}
