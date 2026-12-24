import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import type { Schemas } from '@/api/types';
import { cx } from '@/ui/cx';
import { Glide } from '@/ui/motion';
import { blockTitle } from './blocks';

type Day = Schemas['DayOut'];
const noon = (day: string) => `${day}T12:00`;
export const planWords = words({
  behind: { one: 'فاتتك جلسة واحدة', two: 'فاتتك جلستين', few: 'فاتتك {count} جلسات', many: 'فاتتك {count} جلسة', other: 'فاتتك {count} جلسة' }, behindHint: 'ما ضاعتش. نوزّعها على أول وقت فاضي عندك، والباقي يفضل مكانه.', recover: 'رجّعها للخطة', wasOn: 'كانت {when}',
  free: 'فاضي {time}', noTime: 'مفيش وقت', more: '+{count}', weekHint: 'كل يوم إناء: ارتفاعه وقتك الفاضي، واللي جواه هو اللي اتخطط.', focusOpen: 'افتح وضع التركيز', ready: 'مدى استعدادك', emptyDay: 'اليوم ده فاضي في الخطة.',
}, {
  behind: { one: 'You missed one session', other: 'You missed {count} sessions' }, behindHint: 'Nothing is lost. We can put them into your next free time and leave the rest where it is.', recover: 'Put them back in the plan', wasOn: 'Was due {when}',
  free: '{time} free', noTime: 'No time', more: '+{count}', weekHint: 'Each day is a vessel: as tall as your free time, filled with what is planned.', focusOpen: 'Open focus mode', ready: 'How ready you are', emptyDay: 'Nothing is planned on this day.',
});

/**
 * Seven days as seven vessels. The glass is as tall as the time that is free, and what is planned stands in it. A day
 * without a plan is still a day: its empty glass shows how much would fit.
 */
export function WeekBoard({ days, chosen, today, label, onChoose }: { days: Day[]; chosen: string; today: string; label: string; onChoose: (day: string) => void }) {
  const i18n = useI18n();
  const { date, minutes, number } = i18n;
  const t = useWords(planWords);
  const top = Math.max(60, ...days.map((d) => Math.max(d.free_minutes, d.planned_minutes)));
  return (
    <div role="tablist" aria-label={label} className="grid grid-cols-7 gap-1 @2xl/page:gap-2">
      {days.map((d) => {
        const now = d.day === chosen;
        const room = Math.max(d.free_minutes, d.planned_minutes);
        return (
          <button key={d.day} type="button" role="tab" aria-selected={now} onClick={() => onChoose(d.day)}
            className={cx('tap relative isolate grid min-w-0 content-start justify-items-center gap-1.5 rounded-[1.1rem] px-0.5 pt-2.5 pb-2.5 transition-colors duration-(--motion-quick) @4xl/page:px-2.5', now ? 'text-on-primary' : 'hover:bg-sunken')}>
            {now ? <Glide group="plan-day" className="rounded-[1.1rem] bg-primary shadow-[var(--control-shadow)]" /> : null}
            <span className="sr-only">{date(noon(d.day))}{i18n.comma}{minutes(d.planned_minutes)}{i18n.comma}{d.free_minutes ? t('free', { time: minutes(d.free_minutes) }) : t('noTime')}</span>
            <span aria-hidden className={cx('text-micro', !now && (d.day === today ? 'font-semibold text-ink' : 'text-muted'))}><span className="@3xl/page:hidden">{date(noon(d.day), { weekday: 'narrow' })}</span><span className="hidden @3xl/page:inline">{date(noon(d.day), { weekday: 'long' })}</span></span>
            <strong aria-hidden className={cx('font-title text-heading leading-none', d.day === today && !now && 'underline decoration-(--accent) decoration-2 underline-offset-6')}>{date(noon(d.day), { day: 'numeric' })}</strong>
            <span aria-hidden className="mt-1 flex h-16 w-full max-w-9 items-end @3xl/page:h-24 @3xl/page:max-w-14">
              <span className={cx('relative block w-full overflow-hidden rounded-t-[0.3rem] rounded-b-[0.8rem] border-2 border-t-0', now ? 'border-current/45' : 'border-line-strong')} style={{ height: `${Math.max(10, (room / top) * 100)}%` }}>
                {room > 0 && d.planned_minutes > 0 ? <span className={cx('rise-in absolute inset-x-0 bottom-0 rounded-t-[0.25rem]', now ? 'bg-accent' : 'bg-primary/80')} style={{ height: `${(d.planned_minutes / room) * 100}%` }} /> : null}
              </span>
            </span>
            <span aria-hidden className="hidden w-full gap-1 @4xl/page:grid">
              {d.blocks.slice(0, 2).map((b) => <span key={b.id} className={cx('truncate rounded-md px-1.5 py-0.5 text-micro', now ? 'bg-current/12' : 'well', (b.status === 'done' || b.status === 'skipped') && 'line-through opacity-75')}><bdi>{blockTitle(b, i18n)}</bdi></span>)}
              {d.blocks.length > 2 ? <span className="text-micro">{t('more', { count: number(d.blocks.length - 2) })}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
