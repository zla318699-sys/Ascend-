import { useMemo, useState, type PointerEvent } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { cx } from '@/ui/cx';

const noon = (day: string) => `${day}T12:00`;
/** The server's weeks start on Monday. Arabic calendars read from Saturday. */
const FIRST = { ar: 6, en: 1 } as const;
const STEPS = [1, 15, 30, 60] as const;
const paint = ['well', 'bg-primary/25', 'bg-primary/50', 'bg-primary/75', 'bg-primary'];
const own = words({ less: 'أقل', more: 'أكتر', hint: 'آخر ١٢ أسبوع. المربع الأغمق يوم ذاكرت فيه أكتر.', none: 'مفيش مذاكرة', pick: 'اقف على أي يوم تشوف وقته', days: { zero: 'ما ذاكرتش في الفترة دي', one: 'ذاكرت يوم واحد', two: 'ذاكرت يومين', few: 'ذاكرت {count} أيام', many: 'ذاكرت {count} يوم', other: 'ذاكرت {count} يوم' } },
  { less: 'Less', more: 'More', hint: 'The last 12 weeks. A darker square is a day with more study.', none: 'No study', pick: 'Point at a day to see its time', days: { zero: 'No study in this time', one: 'Studied on one day', other: 'Studied on {count} days' } });

/** Twelve weeks of study in one look. One hue, more is darker; the words under it name the day that is pointed at. */
export function StudyCalendar({ days }: { days: Schemas['CalendarDay'][] }) {
  const { comma, locale, date, minutes } = useI18n();
  const t = useWords(own);
  const [at, setAt] = useState<number | null>(null);
  const lead = (new Date(noon(days[0]!.day)).getDay() - FIRST[locale] + 7) % 7;
  const studied = useMemo(() => days.filter((d) => d.minutes > 0).length, [days]);
  const over = (e: PointerEvent) => { const cell = (e.target as HTMLElement).closest<HTMLElement>('[data-i]'); setAt(cell ? Number(cell.dataset.i) : null); };
  const shown = at === null ? null : days[at];
  return (
    <div className="grid gap-3">
      <p className="text-small text-muted">{t('hint')}</p>
      <div role="img" aria-label={t('days', { count: studied })} onPointerOver={over} onPointerDown={over} onPointerLeave={() => setAt(null)} className="grid w-full max-w-lg auto-cols-fr grid-flow-col grid-rows-7 gap-1">
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {days.map((d, i) => <span key={d.day} data-i={i} className={cx('aspect-square rounded-[28%] transition-transform duration-(--time-press)', paint[STEPS.filter((s) => d.minutes >= s).length], at === i && 'scale-125 outline-2 outline-focus')} />)}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-small text-muted">
        <span aria-hidden>{shown ? <><strong className="text-ink">{shown.minutes ? minutes(shown.minutes) : t('none')}</strong>{comma}{date(noon(shown.day))}</> : t('pick')}</span>
        <span aria-hidden className="flex items-center gap-1 text-micro">{t('less')}{paint.map((p) => <span key={p} className={cx('size-3 rounded-[28%]', p)} />)}{t('more')}</span>
      </div>
    </div>
  );
}
