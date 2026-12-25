import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { Skeleton } from '@/ui/feedback';
import { Restart } from './player';
import { SIMS } from './registry';

/** Each simulation as a component, by name. Its code comes when it is first drawn. */
const SCENES: Record<string, LazyExoticComponent<ComponentType> | undefined> = Object.fromEntries(SIMS.map((s) => [s.id, lazy(s.load)]));
export const hasScene = (id: string): boolean => SCENES[id] !== undefined;

/** A simulation wherever it stands: in the studio, or beside a lesson. It can be put back to how it opened, as one thing. */
export function Scene({ id }: { id: string }) {
  const [time, setTime] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const Shown = SCENES[id];
  // The button that was pressed is gone with the old one. Its place in the new one takes the focus.
  useEffect(() => { if (time > 0) frame.current?.querySelector<HTMLElement>('[data-restart]')?.focus({ preventScroll: true }); }, [time]);
  if (!Shown) return null;
  return <div ref={frame} className="min-w-0"><Restart value={() => setTime((n) => n + 1)}><Suspense fallback={<Skeleton className="h-[max(28rem,70dvh)] rounded-tile" />}><Shown key={`${id}-${time}`} /></Suspense></Restart></div>;
}
