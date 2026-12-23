import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';
import { Chip, Meter, type Tone } from '@/ui/feedback';

export type Leaf = Schemas['LeafOut'];
export const levelTone: Record<Leaf['level'], Tone> = { new: 'neutral', weak: 'error', growing: 'due', mastered: 'success' };

export function LeafRow({ leaf }: { leaf: Leaf }) {
  const { t, percent } = useI18n();
  return (
    <li className="grid gap-2 py-3">
      <div className="flex items-center justify-between gap-3"><bdi className="font-semibold">{leaf.title}</bdi><Chip tone={levelTone[leaf.level]}>{t(`insights.level.${leaf.level}`)}</Chip></div>
      <Meter value={leaf.mastery} label={`${leaf.title}: ${percent(leaf.mastery)}`} tone={leaf.level === 'weak' ? 'error' : leaf.level === 'growing' ? 'accent' : 'primary'} />
    </li>
  );
}

/** Seven short bars. The numbers are in the sentence above and in each bar's label. */
export function WeekBars({ days, today }: { days: Schemas['DayMinutes'][]; today: string }) {
  const { date, minutes } = useI18n();
  const top = Math.max(30, ...days.map((d) => d.minutes));
  return (
    <ul className="flex h-24 items-end justify-between gap-2 pt-2">
      {days.map((d) => (
        <li key={d.day} className="grid flex-1 justify-items-center gap-1">
          <span className="sr-only">{date(`${d.day}T12:00`, { weekday: 'long' })}: {minutes(d.minutes)}</span>
          <span aria-hidden className={cx('w-full max-w-7 rounded-t-[5px] rounded-b-[2px]', d.day === today ? 'bg-accent' : 'bg-primary')} style={{ height: `${Math.max(2, (d.minutes / top) * 62)}px`, opacity: d.minutes ? 1 : 0.3 }} />
          <span aria-hidden className="text-micro text-muted">{date(`${d.day}T12:00`, { weekday: 'narrow' })}</span>
        </li>
      ))}
    </ul>
  );
}
