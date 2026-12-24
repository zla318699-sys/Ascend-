import { useEffect, useRef } from 'react';
import { useLook } from '@/ade/theme';
import { cx } from './cx';
import type * as Figures from './figures';

export type SketchName = keyof typeof Figures;

/**
 * A drawing in thin lines, for what is not here yet and for how something works. What a learner has is a real object:
 * ui/thing.tsx. The drawing answers whoever points at it. `show` lets it answer by itself once, when it comes into view,
 * because a finger does not hover. It says nothing that the words beside it do not say.
 */
export function Sketch({ name, show, className }: { name: SketchName; show?: boolean; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const { still, lean, quiet } = useLook();
  const play = Boolean(show) && !still && !lean && !quiet;
  useEffect(() => {
    const node = box.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    let gone = false;
    let end = () => { /* nothing is drawn yet */ };
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      // Without the drawing the words are still all there, so a failed download is nobody's problem.
      void import('./figures').then((all) => {
        if (gone) return;
        const figure = all[name](node, { label: '', intensity: 0.6, play });
        const rest = play ? setTimeout(() => figure.update({ play: false }), 5200) : undefined;
        end = () => { clearTimeout(rest); figure.destroy(); };
      }).catch(() => undefined);
    }, { rootMargin: '120px' });
    seen.observe(node);
    return () => { gone = true; seen.disconnect(); end(); };
  }, [name, play]);
  return <div ref={box} aria-hidden data-sketch={name} className={cx('sketch aspect-5/4', className)} />;
}
