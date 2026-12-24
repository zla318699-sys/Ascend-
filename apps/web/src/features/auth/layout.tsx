import type { ReactNode } from 'react';
import { OfflineBanner } from '@/app/shell';
import { UpdatePrompt } from '@/app/update';
import { Plant, type PlantConcept } from '@/plant/plant';

/** An illustration, not data: nobody is signed in yet. */
const SKETCH: PlantConcept[] = [1, 0.95, 0.9, 0.7, 0.88, 0.5, 1, 0.6, 0.35, 0.92, 0.75, 0.3].map((mastery, i) => ({ id: `s${i}`, title: '', mastery, risk: i === 3 ? 0.5 : 0 }));

export function AuthLayout({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <OfflineBanner />
      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-7 px-5 py-6 lg:grid-cols-2 lg:content-center lg:gap-16 lg:px-10">
        <div aria-hidden className="flex max-h-[34dvh] items-end justify-center overflow-hidden rounded-panel bg-linear-160 from-feature to-feature-deep pt-6 lg:order-2 lg:max-h-none lg:self-stretch lg:pt-16">
          <div className="arch w-52 self-end bg-window lg:w-80"><Plant concepts={SKETCH} label="" unfurl className="block h-auto w-full" /></div>
        </div>
        <div className="mx-auto grid w-full max-w-md content-center gap-6">
          <header className="grid gap-1"><h1 className="text-title">{title}</h1><p className="text-muted">{hint}</p></header>
          {children}
        </div>
      </main>
      <UpdatePrompt />
    </div>
  );
}
