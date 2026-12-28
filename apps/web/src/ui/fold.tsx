import { LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import { useState, type ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import { SPRING } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { cx } from './cx';

/*
 * What has to measure the page while it moves is Motion. It weighs as much as a small page, so whatever uses it brings it
 * along: here, and in the simulations under MotionRoot. Its larger half comes after the first paint.
 */
const quiet = () => new Promise<void>((done) => {
  const soon = () => { if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 1500 }); else setTimeout(done, 200); };
  if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon, { once: true });
});
/** After the pictures and the letters of the first page, which are what someone is waiting for. */
const features = () => quiet().then(() => import('./motion-features')).then((x) => x.default);
/** Around everything that Motion moves. */
export function MotionRoot({ children }: { children: ReactNode }) {
  const { still } = useLook();
  return <LazyMotion features={features} strict><MotionConfig reducedMotion={still ? 'always' : 'never'} transition={still ? { duration: 0 } : SPRING.glide}>{children}</MotionConfig></LazyMotion>;
}

/** Opens and closes by its own height. What is closed is out of the reading order as well. */
export function Fold({ open, children, className, id }: { open: boolean; children: ReactNode; className?: string; id?: string }) {
  return (
    <MotionRoot><m.div id={id} initial={false} animate={open ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }} transition={SPRING.settle} inert={!open} aria-hidden={!open} className={cx('overflow-hidden', className)}>
      {children}
    </m.div></MotionRoot>
  );
}

/** One thing takes the place of another: the old one leaves towards the past, the new one comes from what is next. */
export function Swap({ id, back, children, className }: { id: string; back?: boolean; children: ReactNode; className?: string }) {
  const { dir } = useI18n();
  // What is there when a page opens is simply there. Only what takes its place comes in.
  const [first, setFirst] = useState<string | null>(id);
  if (first !== null && first !== id) setFirst(null);
  const from = (dir === 'rtl' ? -1 : 1) * (back ? -1 : 1) * 28;
  return <MotionRoot><m.div key={id} initial={first === id ? false : { opacity: 0, x: from }} animate={{ opacity: 1, x: 0 }} className={className}>{children}</m.div></MotionRoot>;
}
