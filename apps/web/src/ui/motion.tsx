import { LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect, useId, useRef, useState, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import { SPRING } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { cx } from './cx';

/**
 * The motion language of ASCEND. Entrances and presses are CSS, because they must not wait for code. What has to
 * measure the page (a mark that glides, a part that opens, rows that change places) is Motion, fetched after the
 * first paint. Someone who asked for stillness gets the end state of everything, at once.
 */
const quiet = () => new Promise<void>((done) => {
  const soon = () => { if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 1500 }); else setTimeout(done, 200); };
  if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon, { once: true });
});
/** After the pictures and the letters of the first page, which are what someone is waiting for. */
const features = () => quiet().then(() => import('./motion-features')).then((x) => x.default);
export function MotionRoot({ children }: { children: ReactNode }) {
  const { still } = useLook();
  return <LazyMotion features={features} strict><MotionConfig reducedMotion={still ? 'always' : 'never'} transition={still ? { duration: 0 } : SPRING.glide}>{children}</MotionConfig></LazyMotion>;
}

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

/** The mark behind the chosen one of several things. It glides from the last choice to the next. `group` keeps two sets apart. */
export const Glide = ({ group, className }: { group: string; className?: string }) => <m.span aria-hidden layoutId={group} className={cx('absolute inset-0 -z-10', className)} />;
export const useGlideGroup = (name: string) => `${name}-${useId()}`;

/** Opens and closes by its own height. What is closed is out of the reading order as well. */
export function Fold({ open, children, className, id }: { open: boolean; children: ReactNode; className?: string; id?: string }) {
  return (
    <m.div id={id} initial={false} animate={open ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }} transition={SPRING.settle} inert={!open} aria-hidden={!open} className={cx('overflow-hidden', className)}>
      {children}
    </m.div>
  );
}

/** One thing takes the place of another: the old one leaves towards the past, the new one comes from what is next. */
export function Swap({ id, back, children, className }: { id: string; back?: boolean; children: ReactNode; className?: string }) {
  const { dir } = useI18n();
  // What is there when a page opens is simply there. Only what takes its place comes in.
  const [first, setFirst] = useState<string | null>(id);
  if (first !== null && first !== id) setFirst(null);
  const from = (dir === 'rtl' ? -1 : 1) * (back ? -1 : 1) * 28;
  return <m.div key={id} initial={first === id ? false : { opacity: 0, x: from }} animate={{ opacity: 1, x: 0 }} className={className}>{children}</m.div>;
}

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
