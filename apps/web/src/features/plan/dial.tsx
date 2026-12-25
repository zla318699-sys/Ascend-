import type { ReactNode } from 'react';
import { cx } from '@/ui/cx';

/** Sixty marks around the clock. They go out one by one, so time that has passed can be seen without reading it. */
export function Dial({ share, className, children }: { share: number; className?: string; children: ReactNode }) {
  return (
    <div className={cx('relative grid aspect-square place-items-center', className ?? 'w-[min(21rem,78vw)]')}>
      <svg viewBox="-60 -60 120 120" aria-hidden className="absolute inset-0 size-full">
        {Array.from({ length: 60 }, (_, i) => <rect key={i} x={-1} y={-57} width={2} height={i % 5 === 0 ? 9 : 6} rx={1} transform={`rotate(${i * 6})`} fill={i / 60 < share ? 'var(--border-strong)' : i % 5 === 0 ? 'var(--accent)' : 'var(--primary)'} className="transition-[fill] duration-(--motion-calm)" />)}
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
