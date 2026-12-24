import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLook, useTheme } from '@/ade/theme';
import { cx } from '@/ui/cx';
import { canRender3D, readDeviceFor3D } from './can-render';
import type { PlantUnit } from './geometry';

const Scene = lazy(() => import('./scene'));

/** A chunk that cannot load, or a driver that fails, must leave the drawing in place. */
class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override componentDidCatch() { this.props.onError(); }
  override render() { return this.state.failed ? null : this.props.children; }
}

const whenIdle = (run: () => void): (() => void) => {
  if (typeof window.requestIdleCallback === 'function') { const id = window.requestIdleCallback(run, { timeout: 3000 }); return () => window.cancelIdleCallback(id); }
  const id = setTimeout(run, 800);
  return () => clearTimeout(id);
};

/** Shows the drawing at once, then swaps in the 3D plant if the device can carry it. */
export function PlantStage({ units, children }: { units: PlantUnit[]; children: ReactNode }) {
  const { scene, still } = useLook();
  const theme = useTheme();
  const [mode, setMode] = useState<'drawing' | 'loading' | 'scene'>('drawing');
  useEffect(() => whenIdle(() => setMode(units.length > 0 && canRender3D(readDeviceFor3D(scene)) ? 'loading' : 'drawing')), [scene, units.length]);
  const ready = useCallback(() => setMode('scene'), []);
  const lost = useCallback(() => setMode('drawing'), []);
  return (
    <div className="relative" data-plant={mode}>
      <div className={cx('transition-opacity duration-(--motion-calm)', mode === 'scene' && 'opacity-0')}>{children}</div>
      {mode === 'drawing' ? null : (
        <div aria-hidden className={cx('absolute inset-0 transition-opacity duration-(--motion-calm)', mode === 'loading' && 'opacity-0')}>
          <Guard onError={lost}><Suspense fallback={null}><Scene kind={theme.plant.kind} units={units} theme={theme} still={still} onReady={ready} onLost={lost} /></Suspense></Guard>
        </div>
      )}
    </div>
  );
}
