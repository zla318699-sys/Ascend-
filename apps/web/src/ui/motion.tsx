import { useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import { MOTION } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { cx } from './cx';

/*
 * The motion language of ASCEND. Entrances and presses are CSS, because they must not wait for code. What is here, the
 * browser moves by itself. A part that opens by its own height, and a thing that takes the place of another, need a
 * library that measures: fold.tsx, which only the pages that have one fetch. Someone who asked for stillness gets the
 * end state of everything, at once.
 */
const done = new Set<string>();
/** Whether this is the first time in a visit. What welcomes a person does so once, not each time they pass. It counts when it has been drawn: what was replaced before that nobody saw. */
export function useOnce(what: string): boolean {
  const [first] = useState(() => !done.has(what));
  useEffect(() => {
    if (!first) return;
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => done.add(what)); });
    return () => cancelAnimationFrame(frame);
  }, [first, what]);
  return first;
}

/** Where a mark stood when another place took it over, by its set. */
const left = new Map<string, DOMRect>();
/** The mark behind the chosen one of several things. It glides from the last choice to the next. `group` keeps two sets apart. */
export function Glide({ group, className }: { group: string; className?: string }) {
  const mark = useRef<HTMLSpanElement>(null);
  const { still } = useLook();
  useLayoutEffect(() => {
    const el = mark.current!;
    const from = left.get(group);
    if (from && !still && el.animate) {
      const to = el.getBoundingClientRect();
      const away = [from.top - to.top, to.right - from.right, to.bottom - from.bottom, from.left - to.left];
      // Of the two navigations one is not shown, and has no place to come from.
      if (away.some(Boolean)) el.animate([{ inset: away.map((n) => `${n}px`).join(' ') }, { inset: '0px' }], { duration: MOTION.ui.gentle, easing: `cubic-bezier(${MOTION.ease.move.join()})` });
    }
    return () => {
      left.set(group, el.getBoundingClientRect());
      // Only what takes its place in the same moment comes from there.
      queueMicrotask(() => left.delete(group));
    };
  }, [group, still]);
  return <span ref={mark} aria-hidden className={cx('absolute inset-0 -z-10', className)} />;
}
export const useGlideGroup = (name: string) => `${name}-${useId()}`;

/** An object that leans a few degrees towards the pointer, as if it stood there. A finger scrolls instead. */
export function Lean({ children, className, most = 7, ...rest }: { children: ReactNode; most?: number } & HTMLAttributes<HTMLDivElement>) {
  const { still, lean } = useLook();
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent) => {
    if (still || lean || e.pointerType !== 'mouse' || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * most * 2}deg`);
    ref.current.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -most}deg`);
  };
  const rest0 = () => { ref.current?.style.setProperty('--ry', '0deg'); ref.current?.style.setProperty('--rx', '0deg'); };
  return (
    <div {...rest} ref={ref} onPointerMove={move} onPointerLeave={rest0} className={className} style={{ perspective: '60rem' }}>
      <div className="transition-transform duration-(--time-object) ease-object" style={{ transform: 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))' }}>{children}</div>
    </div>
  );
}

/** A number that is there at once, and runs to the next one when it changes. Whoever listens instead of looks hears only the new one. */
export function Count({ to, format, className }: { to: number; format?: (n: number) => string; className?: string }) {
  const { number } = useI18n();
  const { still } = useLook();
  const [shown, setShown] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    if (still || from.current === to) { from.current = to; return; }
    const start = performance.now();
    const first = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / 480);
      const value = first + (to - first) * (1 - (1 - t) ** 3);
      from.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to, still]);
  const text = format ?? ((n: number) => number(Math.round(n)));
  return <span className={className}><span className="sr-only">{text(to)}</span><span aria-hidden className="tabular-nums">{text(still ? to : shown)}</span></span>;
}
