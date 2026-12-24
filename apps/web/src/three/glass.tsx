import { useEffect, useRef } from 'react';
import { useLook, useTheme } from '@/ade/theme';
import { buildOpalLoop } from './opal-loop.engine.js';

/** A sphere of glass that turns slowly, in the colours of the room. The engine is the Opal Loop of HorizonX. */
export function Glass({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const { resolvedMode } = useLook();
  const { id } = useTheme();
  useEffect(() => {
    const node = box.current!;
    const inks = getComputedStyle(node);
    const ink = (name: string) => inks.getPropertyValue(`--${name}`).trim();
    const canvas = Object.assign(document.createElement('canvas'), { className: 'opal-canvas block size-full' });
    node.append(canvas);
    let gone = false;
    const engine = buildOpalLoop(node, { scale: 1.25, color: ink('surface-raised'), deep: ink('primary'), bright: ink('primary-soft'), warm: ink('accent'), roughness: 0.09, transmission: 0.9, iridescence: 0.55, exposure: resolvedMode === 'dark' ? 0.92 : 1.05, tilt: 0.38, speed: 0.3, animate: true });
    void engine.ready.then(() => { if (!gone) (node.dataset.opalReady === 'true' ? onReady : onLost)(); });
    return () => { gone = true; engine.destroy(); canvas.remove(); };
  }, [resolvedMode, id, onReady, onLost]);
  return <div ref={box} aria-hidden className="size-full" />;
}
