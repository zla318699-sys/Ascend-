import { lazy, Suspense, useState } from 'react';
import { useLook } from '@/ade/theme';
import { cx } from './cx';

/** Two free effects of Libraries.dev (MIT, Jakub Antalik). They come with the first thing somebody has to wait for. */
const Orb = lazy(() => import('thinking-orbs').then((m) => ({ default: m.ThinkingOrb })));
const Beam = lazy(() => import('border-beam').then((m) => ({ default: m.BorderBeam })));

/**
 * A small sphere of dots that does what is being done: a line of light goes round it while something is looked for,
 * threads are woven while a file is read. The words beside it say the same, so it is silent. It takes the ink of its place.
 */
export function Working({ doing, size = 20, className }: { doing: 'searching' | 'weaving' | 'composing' | 'breathing'; size?: 20 | 64; className?: string }) {
  const { still, resolvedMode, theme, style } = useLook();
  const [ink, setInk] = useState('');
  return (
    // A new room has new inks, so the place is measured again: the key makes it a new place.
    <span key={`${theme}${style}${resolvedMode}`} ref={(node) => { if (node) setInk(getComputedStyle(node).color); }} aria-hidden className={cx('inline-block shrink-0 text-icon-accent', className)} style={{ width: size, height: size }}>
      {ink ? <Suspense fallback={null}><Orb state={doing} size={size} theme={resolvedMode} color={ink} paused={still} aria-hidden /></Suspense> : null}
    </span>
  );
}

/** A warm light that rides along the edge of a field while its answer is on the way. It lies over the field and is never in its way. */
export function Riding({ on }: { on: boolean }) {
  const { still, lean, resolvedMode } = useLook();
  if (!on || still || lean) return null;
  return <Suspense fallback={null}><Beam aria-hidden size="md" colorVariant="sunset" theme={resolvedMode} strength={0.75} duration={2.4} className="pointer-events-none !absolute inset-0 rounded-[inherit]"><span className="block size-full rounded-[inherit]" /></Beam></Suspense>;
}
