import type { ReactNode } from 'react';
import { Sketch, type SketchName } from '@/ui/sketch';

/** A named block of settings, on its own sheet. A drawing beside the name is for a block that is about a thing: a lock, a laptop, a phone. */
export const Group = ({ title, hint, sketch, children }: { title: string; hint?: ReactNode; sketch?: SketchName; children: ReactNode }) => (
  <section className="tile ink-room grid min-w-0 gap-5 p-5 @3xl/page:p-7">
    <header className="flex items-start justify-between gap-4">
      <div className="grid min-w-0 gap-1"><h2 className="text-heading">{title}</h2>{hint ? <p className="measure text-small text-muted">{hint}</p> : null}</div>
      {sketch ? <Sketch name={sketch} className="-my-2 w-[min(6rem,34%)] shrink-0" /> : null}
    </header>
    {children}
  </section>
);
