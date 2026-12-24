import { Check } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';
import { blockReason, blockTitle, type Block } from '@/features/plan/blocks';

const PETAL = 'M0 0C-9-10-10-30 0-44C10-30 9-10 0 0Z';

/**
 * The week as a flower: seven petals, each as long as that day's study against a seventh of the goal. A day without
 * study keeps the outline of its petal, so nothing is hidden and nothing is invented.
 */
export function WeekFlower({ days, today, goal, className, children }: { days: Schemas['DayMinutes'][]; today: string; goal: number; className?: string; children?: ReactNode }) {
  const { date, minutes, t } = useI18n();
  const share = Math.max(10, goal / 7);
  return (
    <div className={cx('relative', className)}>
      <ul className="sr-only">{days.map((d) => <li key={d.day}>{date(`${d.day}T12:00`, { weekday: 'long' })}: {minutes(d.minutes)}</li>)}</ul>
      <svg viewBox="-62 -62 124 124" className="block w-full" aria-hidden>
        {days.map((d, i) => {
          const angle = (i * 360) / 7;
          const size = d.minutes > 0 ? Math.min(1.18, 0.42 + 0.66 * (d.minutes / share)) : 0;
          const label = 57;
          const rad = ((angle - 90) * Math.PI) / 180;
          return (
            <g key={d.day}>
              <g transform={`rotate(${angle})`}>
                <path d={PETAL} transform="scale(0.98)" fill="none" stroke="var(--border-strong)" strokeWidth={0.9} strokeDasharray="2 2.4" />
                {size > 0 ? <g className="petal" style={{ '--i': i } as CSSProperties}><path d={PETAL} transform={`scale(${size.toFixed(2)})`} fill={d.day === today ? 'var(--accent)' : 'var(--primary)'} fillOpacity={d.day === today ? 1 : 0.86} /></g> : null}
              </g>
              <text x={Math.cos(rad) * label} y={Math.sin(rad) * label + 2.6} textAnchor="middle" fontSize={7.5} fill="var(--text-muted)" fontWeight={d.day === today ? 700 : 400}>{date(`${d.day}T12:00`, { weekday: 'narrow' })}</text>
            </g>
          );
        })}
        <circle r={6.5} fill="var(--surface)" stroke="var(--accent)" strokeWidth={2} />
      </svg>
      {children}
      <span className="sr-only">{t('plan.week')}</span>
    </div>
  );
}

const mark: Record<Block['status'], string> = { done: 'bg-primary border-primary', planned: 'border-field-line bg-raised', missed: 'border-error bg-raised', skipped: 'border-line-strong bg-line-strong' };

/** The day as a stem with a bud for each thing to do. What is next has opened. */
export function Journey({ blocks, action, most = 5 }: { blocks: Block[]; action: (block: Block, next: boolean) => ReactNode; most?: number }) {
  const i18n = useI18n();
  const next = blocks.findIndex((b) => b.status === 'planned');
  const from = Math.max(0, Math.min(next < 0 ? 0 : next - 1, blocks.length - most));
  return (
    <ol className="relative grid">
      {blocks.slice(from, from + most).map((b, n, all) => {
        const now = b.id === blocks[next]?.id;
        return (
          <li key={b.id} className="relative grid grid-cols-[auto_1fr] gap-x-4 pb-5 last:pb-0">
            {n < all.length - 1 ? <span aria-hidden className={cx('absolute start-[0.8rem] top-7 bottom-0 w-0.5 rounded-full', b.status === 'done' ? 'bg-primary' : 'bg-line-strong')} /> : null}
            <span aria-hidden className={cx('leaf-bud relative mt-1 grid size-7 place-items-center border-2', now ? 'border-accent bg-accent text-on-accent' : mark[b.status], b.status === 'done' && 'text-on-primary')}>{b.status === 'done' ? <Check size={14} strokeWidth={3} className="-rotate-45" /> : null}</span>
            <div className={cx('flex min-w-0 items-center justify-between gap-x-4 gap-y-2', now && 'well -mt-2 -mb-1 flex-wrap px-4 py-3')}>
              <div className="min-w-0">
                <p className={cx(now && 'text-lead font-semibold', b.status !== 'planned' && 'text-muted')}><bdi>{blockTitle(b, i18n)}</bdi></p>
                <p className="text-small text-muted"><time className="tabular-nums">{i18n.time(b.start_minute)}</time>{i18n.comma}{blockReason(b, i18n)}{b.status === 'planned' ? `${i18n.comma}${i18n.minutes(b.minutes)}` : ''}</p>
              </div>
              {action(b, now)}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A leaf that hangs lower and drier the closer it is to being forgotten. The words beside it say the same. */
export const Droop = ({ risk, className }: { risk: number; className?: string }) => (
  <svg viewBox="0 0 40 40" aria-hidden className={cx('size-10 shrink-0', className)}>
    <path d="M8 34C9 24 10 16 12 8" fill="none" stroke="var(--plant-stem)" strokeWidth={2} strokeLinecap="round" />
    <g transform={`translate(11.4 13) rotate(${(-18 + risk * 96).toFixed(0)})`}><path d="M0 0C5-8 18-9 25 0C18 7 5 7 0 0Z" fill={`color-mix(in oklab, var(--plant-leaf-deep), var(--plant-dry) ${Math.round(risk * 100)}%)`} /><path d="M2 0H20" stroke="var(--window)" strokeOpacity={0.5} strokeWidth={1} /></g>
  </svg>
);

/** The path of a review: a seed for each interval, each a little further from the last. */
export function Ladder({ days, className }: { days: number[]; className?: string }) {
  const { number, t } = useI18n();
  const at = (d: number) => Math.log(d + 1) / Math.log((days.at(-1) ?? 60) + 1);
  return (
    <ol className={cx('relative grid h-24', className)} style={{ gridTemplateColumns: '1fr' }}>
      <span aria-hidden className="absolute inset-x-2 bottom-8 h-0.5 rounded-full bg-line-strong" />
      {days.map((d, i) => (
        <li key={d} className="absolute bottom-0 grid w-10 -translate-x-1/2 justify-items-center gap-1 rtl:translate-x-1/2" style={{ insetInlineStart: `calc(0.9rem + ${(at(d) * 100).toFixed(1)}% - ${(at(d) * 1.8).toFixed(2)}rem)` }}>
          <span aria-hidden className="leaf-bud grid place-items-center bg-primary" style={{ width: `${12 + i * 3}px`, height: `${12 + i * 3}px`, marginBottom: `${6 - i}px`, opacity: 0.55 + i * 0.09 }} />
          <span className="text-micro text-muted tabular-nums"><span className="sr-only">{t('home.afterDays')} </span>{number(d)}</span>
        </li>
      ))}
    </ol>
  );
}

/** How much of a subject has been mastered, as a ring around its number. */
export function Ring({ value, label, size = 44, children }: { value: number; label: string; size?: number; children?: ReactNode }) {
  const r = 17;
  const round = 2 * Math.PI * r;
  return (
    <span role="img" aria-label={label} className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" aria-hidden className="absolute inset-0 size-full -rotate-90">
        <circle cx={20} cy={20} r={r} fill="none" stroke="var(--border-strong)" strokeWidth={3.5} />
        <circle cx={20} cy={20} r={r} fill="none" stroke="var(--primary)" strokeWidth={3.5} strokeLinecap="round" strokeDasharray={round} strokeDashoffset={round * (1 - Math.min(1, value))} className="ring-in" style={{ '--round': round } as CSSProperties} />
      </svg>
      <span aria-hidden className="relative text-micro font-semibold tabular-nums">{children}</span>
    </span>
  );
}
