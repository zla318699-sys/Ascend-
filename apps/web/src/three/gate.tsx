import { Rotate3d } from 'lucide-react';
import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import { canRender3D, readDeviceFor3D } from '@/plant/can-render';
import { cx } from '@/ui/cx';

/** Code that cannot load, or a driver that fails, must leave the picture in place. */
export class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onError(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

/** Whether this device carries a live scene. Asked once, when something first offers one. */
export function useCan3D(): boolean {
  const { scene } = useLook();
  const [can] = useState(() => canRender3D(readDeviceFor3D(scene)));
  return can && scene === 'auto';
}

const whenIdle = (run: () => void): (() => void) => {
  if (typeof window.requestIdleCallback === 'function') { const id = window.requestIdleCallback(run, { timeout: 3000 }); return () => window.cancelIdleCallback(id); }
  const id = setTimeout(run, 800);
  return () => clearTimeout(id);
};

/** Whether this device carries a live scene, for a button that offers one. Asked when the page is at rest, because the question itself takes time. */
export function useAble(): boolean {
  const { scene } = useLook();
  const [able, setAble] = useState(false);
  useEffect(() => whenIdle(() => setAble(canRender3D(readDeviceFor3D(scene)))), [scene]);
  return able;
}

/**
 * The picture first, always. Then, when the page is at rest and the device can, the same thing alive in its place. With
 * `ask`, the words of a button, it waits to be asked for: a scene that is not what the page is for costs nothing until then.
 */
export function Alive({ picture, on = true, ask, children, className }: { picture: ReactNode; on?: boolean; ask?: string; children: (tell: { onReady: () => void; onLost: () => void }) => ReactNode; className?: string }) {
  const { scene } = useLook();
  const [mode, setMode] = useState<'picture' | 'loading' | 'scene'>('picture');
  const [can, setCan] = useState(false);
  const waits = Boolean(ask);
  useEffect(() => whenIdle(() => { const able = on && canRender3D(readDeviceFor3D(scene)); setCan(able); setMode(able && !waits ? 'loading' : 'picture'); }), [scene, on, waits]);
  const onReady = useCallback(() => setMode('scene'), []);
  const onLost = useCallback(() => setMode('picture'), []);
  return (
    <div className={cx('relative', className)} data-alive={mode}>
      {/* Only one of the two can be pressed or read aloud at a time. */}
      <div inert={mode === 'scene'} className={cx('transition-opacity duration-(--motion-calm)', mode === 'scene' && 'opacity-0')}>{picture}</div>
      {ask && can && mode === 'picture' ? <button type="button" aria-label={ask} title={ask} onClick={() => setMode('loading')} className="clay ink-room tap absolute bottom-0 end-0 z-1 grid place-items-center rounded-full text-icon"><Rotate3d size={18} aria-hidden /></button> : null}
      {mode === 'picture' ? null : <div inert={mode !== 'scene'} className={cx('absolute inset-0 transition-opacity duration-(--motion-calm)', mode === 'loading' && 'opacity-0')}><Guard onError={onLost}>{children({ onReady, onLost })}</Guard></div>}
    </div>
  );
}
