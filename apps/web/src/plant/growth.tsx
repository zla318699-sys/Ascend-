import { useEffect, useState } from 'react';
import { useTheme } from '@/ade/theme';
import { leafPath } from './geometry';

const size = (mastery: number) => 0.32 + 0.68 * Math.min(1, Math.max(0, mastery));

/** One leaf that changes from what it was to what it is. The numbers are always written beside it. */
export function LeafGrowth({ before, after, className }: { before: number; after: number; className?: string }) {
  const { plant } = useTheme();
  const [mastery, setMastery] = useState(before);
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setMastery(after)); });
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
  }, [after]);
  const width = { jasmine: 0.46, sage: 0.36, cotton: 0.86, wheat: 0.42, coffee: 0.44, eucalyptus: 0.88 }[plant.kind];
  const length = plant.kind === 'cotton' || plant.kind === 'eucalyptus' ? 62 : 84;
  return (
    <svg viewBox="0 0 120 140" aria-hidden className={className}>
      <path d="M60 140C58 116 63 96 60 74" fill="none" stroke="var(--plant-stem)" strokeWidth={3.5} strokeLinecap="round" />
      <g transform="translate(60 92) rotate(-52)">
        <g style={{ transform: `scale(${size(mastery)})`, transition: 'transform var(--motion-unfurl) var(--ease-enter)' }}>
          <path d={leafPath(plant.kind, length, length * width)} fill={`color-mix(in oklab, var(--plant-leaf), var(--plant-leaf-deep) ${Math.round(after * 100)}%)`} />
          <path d={`M2 0L${length * 0.84} 0`} stroke="var(--window)" strokeOpacity={0.4} />
        </g>
      </g>
      <g transform="translate(60 112) rotate(-140) scale(0.5)"><path d={leafPath(plant.kind, length, length * width)} fill="var(--plant-leaf)" /></g>
    </svg>
  );
}
