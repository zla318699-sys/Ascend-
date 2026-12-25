import { lazy, useState, type ReactNode } from 'react';
import { useCan3D } from '@/three/gate';
import { Segmented } from '@/ui/choice';
import { useSay } from './parts';

export const ComputerScene = lazy(() => import('@/three/computer-scene'));
export const ProcessorScene = lazy(() => import('@/three/processor-scene'));
export const NetworkScene = lazy(() => import('@/three/network-scene'));

/** The drawing says everything. Where the device can, the same thing can be looked at as an object. */
export function useShape(): { live: boolean; lost: () => void; toggle: ReactNode } {
  const say = useSay();
  const can = useCan3D();
  const [shape, setShape] = useState<'drawing' | 'model'>('drawing');
  return {
    live: can && shape === 'model', lost: () => setShape('drawing'),
    toggle: can ? <div className="w-full max-w-64 min-w-[min(13rem,100%)]"><Segmented label={say('الشكل', 'View')} hideLabel value={shape} onChange={setShape} options={[{ value: 'drawing', label: say('رسم', 'Drawing') }, { value: 'model', label: say('مجسّم 3D', '3D') }]} /></div> : null,
  };
}
export const SCENE = 'h-80 w-full rounded-control bg-sunken sm:h-[26rem]';
