import { useState, type KeyboardEvent } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { cx } from '@/ui/cx';

const noon = (day: string) => `${day}T12:00`;
/** The server's weeks start on Monday. Arabic calendars read from Saturday. */
const FIRST = { ar: 6, en: 1 } as const;
const STEPS = [1, 15, 30, 60] as const;
const paint = ['well', 'bg-primary/25', 'bg-primary/50', 'bg-primary/75', 'bg-primary'];
const own = words({
  hint: 'آخر ١٢ أسبوع. المربع الأغمق يوم ذاكرت فيه أكتر.', none: 'مفيش مذاكرة', pick: 'اختار يوم بإيدك أو بالأسهم.', upTo: 'لحد {count} دقيقة', over: '{count} دقيقة وأكتر', scale: 'معنى الألوان',
}, {
  hint: 'The last 12 weeks. A darker square is a day with more study.', none: 'No study', pick: 'Choose a day by hand or with the arrows.', upTo: 'Up to {count} minutes', over: '{count} minutes or more', scale: 'What the colours mean',
});

/**
 * Twelve weeks of study in one look. One hue, more is darker. One day is always chosen, and the line under the squares says
 * its name and its minutes: by finger, by pointer, or with the arrows, a day up and down and a week across.
 */
export function StudyCalendar({ days, label }: { days: Schemas['CalendarDay'][]; label: string }) {
  const { comma, locale, dir, date, minutes } = useI18n();
  const t = useWords(own);
  // Where it stays: the last day with study, or today.
  const last = days.findLastIndex((d) => d.minutes > 0);
  const [kept, setKept] = useState(last < 0 ? days.length - 1 : last);
  const [over, setOver] = useState<number | null>(null);
  const at = over ?? kept;
  const lead = (new Date(noon(days[0]!.day)).getDay() - FIRST[locale] + 7) % 7;
  const cellOf = ({ target }: { target: EventTarget }) => { const cell = (target as HTMLElement).closest<HTMLElement>('[data-i]'); return cell ? Number(cell.dataset.i) : null; };
  const move = (e: KeyboardEvent) => {
    const ahead = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const step = { ArrowUp: -1, ArrowDown: 1, [ahead]: 7, [ahead === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft']: -7, Home: -days.length, End: days.length }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setOver(null);
    setKept((now) => Math.max(0, Math.min(days.length - 1, now + step)));
  };
  const said = (i: number) => `${date(noon(days[i]!.day))}${comma}${days[i]!.minutes ? minutes(days[i]!.minutes) : t('none')}`;
  return (
    <div className="grid gap-3">
      <p className="text-small text-muted">{t('hint')}</p>
      <div role="slider" tabIndex={0} aria-label={label} aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={days.length - 1} aria-valuenow={at} aria-valuetext={said(at)} onKeyDown={move}
        onPointerOver={(e) => { if (e.pointerType === 'mouse') setOver(cellOf(e)); }} onPointerLeave={() => setOver(null)} onClick={(e) => { const i = cellOf(e); if (i !== null) { setKept(i); setOver(null); } }}
        className="grid w-full max-w-lg cursor-pointer touch-manipulation auto-cols-fr grid-flow-col grid-rows-7 gap-1 rounded-control">
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {days.map((d, i) => <span key={d.day} data-i={i} className={cx('aspect-square rounded-[28%]', paint[STEPS.filter((s) => d.minutes >= s).length], at === i && 'outline-2 outline-offset-1 outline-focus')} />)}
      </div>
      <p className="text-small"><strong data-testid="day-said" className="font-semibold">{said(at)}</strong> <span className="block text-muted">{t('pick')}</span></p>
      <ul aria-label={t('scale')} className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted">
        {paint.map((p, i) => <li key={p} className="flex items-center gap-1.5"><span aria-hidden className={cx('size-3.5 rounded-[28%]', p)} />{i === 0 ? t('none') : i === paint.length - 1 ? t('over', { count: STEPS[i - 1]! }) : t('upTo', { count: STEPS[i]! - 1 })}</li>)}
      </ul>
    </div>
  );
}
