import { ChevronDown, Flag } from 'lucide-react';
import { useId, type KeyboardEvent, type ReactNode } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n, type I18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { cx } from '@/ui/cx';
import { Fold } from '@/ui/fold';
import { Glide } from '@/ui/motion';
import { blockTitle, brief, loadOf, noon, type Block, type Day } from './blocks';
import { planWords } from './plan-words';

type Exam = Schemas['MilestoneOut'];
type Load = ReturnType<typeof loadOf>;
interface Week { days: Day[]; behind: Block[]; exams: Exam[]; today: string }

/** A glass as tall as the time that is free, with what is planned standing in it. The words beside it say the same. */
function Glass({ load, top, on, className }: { load: Load; top: number; on?: boolean; className?: string }) {
  const room = Math.max(load.free, load.planned);
  return (
    <span aria-hidden className={cx('flex items-end', className)}>
      <span className={cx('relative block w-full overflow-hidden rounded-t-[0.3rem] rounded-b-[0.7rem] border-2 border-t-0', on ? 'border-current/45' : 'border-line-strong')} style={{ height: `${Math.max(12, (room / top) * 100)}%` }}>
        {load.planned > 0 ? <span className={cx('measured absolute inset-x-0 bottom-0 rounded-t-[0.2rem]', on ? 'bg-accent' : 'bg-primary/80')} style={{ height: `${(load.planned / room) * 100}%` }} /> : null}
      </span>
    </span>
  );
}
const topOf = (loads: Load[]) => Math.max(60, ...loads.map((l) => Math.max(l.free, l.planned)));

function factsOf(load: Load, today: boolean, say: (key: 'planned' | 'nothing' | 'left' | 'full' | 'off', values?: { time: string }) => string, i18n: I18n): string[] {
  if (load.free === 0 && load.planned === 0) return [say(today ? 'full' : 'off')];
  return [load.planned > 0 ? say('planned', { time: brief(load.planned, i18n) }) : say('nothing'), load.left > 0 ? say('left', { time: brief(load.left, i18n) }) : say('full')];
}

/** Seven days side by side, for a page that is wide. One stop for the Tab key; the arrows go from day to day. */
export function Calendar({ days, behind, exams, today, chosen, panel, onChoose }: Week & { chosen: string; panel: string; onChoose: (day: string) => void }) {
  const i18n = useI18n();
  const { date, dir, number, time, comma } = i18n;
  const say = useWords(planWords);
  const loads = days.map((d) => loadOf(d, behind));
  const past = new Set(behind.map((b) => b.id));
  const top = topOf(loads);
  const move = (e: KeyboardEvent<HTMLButtonElement>) => {
    const at = days.findIndex((d) => d.day === chosen);
    const ahead = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? days.length - 1 : e.key === ahead ? at + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? at - 1 : null;
    const next = to === null ? undefined : days[to];
    if (to === null) return;
    e.preventDefault();
    if (!next) return;
    onChoose(next.day);
    e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-day="${next.day}"]`)?.focus();
  };
  return (
    <div role="tablist" aria-label={say('days')} className="grid grid-cols-7 gap-1.5">
      {days.map((d, i) => {
        const now = d.day === chosen;
        const facts = factsOf(loads[i]!, d.day === today, say, i18n);
        const due = exams.filter((x) => x.day === d.day);
        const open = d.blocks.filter((b) => b.status !== 'missed' && !past.has(b.id));
        return (
          <button key={d.day} type="button" role="tab" data-day={d.day} id={`${panel}-${d.day}`} aria-selected={now} aria-controls={panel} tabIndex={now ? 0 : -1} onClick={() => onChoose(d.day)} onKeyDown={move}
            className={cx('relative isolate grid min-w-0 content-start gap-2 rounded-[1.1rem] p-3 text-start transition-colors duration-(--motion-quick)', now ? 'text-on-primary' : 'hover:bg-sunken')}>
            {now ? <Glide group="plan-day" className="rounded-[1.1rem] bg-primary shadow-[var(--control-shadow)]" /> : null}
            <span className="flex items-end justify-between gap-2">
              <span className="grid"><span className={cx('text-small', !now && (d.day === today ? 'font-semibold text-ink' : 'text-muted'))}>{date(noon(d.day), { weekday: 'long' })}</span><strong className={cx('font-title text-title leading-none', d.day === today && !now && 'underline decoration-(--accent) decoration-2 underline-offset-6')}>{date(noon(d.day), { day: 'numeric' })}</strong></span>
              <Glass load={loads[i]!} top={top} on={now} className="h-12 w-6" />
            </span>
            <span className="grid text-small leading-snug">{facts.map((f, n) => <span key={f} className={cx(n === 0 && facts.length > 1 ? 'font-semibold' : !now && 'text-muted')}>{f}</span>)}</span>
            {due.map((x) => <span key={x.id} className={cx('flex items-start gap-1.5 text-small font-semibold', !now && 'text-warning-text')}><Flag size={15} aria-hidden className="mt-1 shrink-0" /><bdi className="line-clamp-2">{x.title}</bdi></span>)}
            {open.slice(0, 3).map((b) => (
              <span key={b.id} className={cx('grid min-w-0 rounded-lg px-2 py-1 text-micro leading-snug', now ? 'bg-current/12' : 'well', (b.status === 'done' || b.status === 'skipped') && (now ? 'line-through' : 'text-muted line-through'))}>
                <span className="tabular-nums">{time(b.start_minute)}<span className="sr-only">{comma}</span></span><bdi className="truncate font-semibold">{blockTitle(b, i18n)}</bdi>
              </span>
            ))}
            {open.length > 3 ? <span className="text-micro">{say('more', { count: number(open.length - 3) })}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** The same days as a list, for a phone: each says what it has room for, and opens where it stands. */
export function Agenda({ days, behind, exams, today, open, onToggle, children }: Week & { open: string[]; onToggle: (day: string) => void; children: (day: Day) => ReactNode }) {
  const i18n = useI18n();
  const { date, comma, relativeDay } = i18n;
  const say = useWords(planWords);
  const id = useId();
  const loads = days.map((d) => loadOf(d, behind));
  const top = topOf(loads);
  return (
    <ol aria-label={say('days')} className="rule tile ink-room overflow-clip">
      {days.map((d, i) => {
        const here = open.includes(d.day);
        const due = exams.filter((x) => x.day === d.day);
        return (
          <li key={d.day}>
            <h2 className="text-base font-normal">
              <button type="button" data-day={d.day} aria-expanded={here} aria-controls={`${id}-${d.day}`} onClick={() => onToggle(d.day)} className="grid min-h-15 w-full grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-4 py-2.5 text-start tiny:grid-cols-[minmax(0,1fr)_auto] transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4">
                <Glass load={loads[i]!} top={top} className="h-9 w-7 tiny:hidden" />
                <span className="min-w-0">
                  <span className="font-semibold">{date(noon(d.day))}</span>{d.day === today ? <span className="text-small text-muted">{comma}{relativeDay(noon(d.day))}</span> : null}
                  <span className="block text-small text-muted">{factsOf(loads[i]!, d.day === today, say, i18n).join(comma)}</span>
                  {due.map((x) => <span key={x.id} className="flex items-center gap-1.5 text-small font-semibold text-warning-text"><Flag size={15} aria-hidden className="shrink-0" /><bdi>{x.title}</bdi></span>)}
                </span>
                <ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm)', here && 'rotate-180')} />
              </button>
            </h2>
            <Fold id={`${id}-${d.day}`} open={here}>{here ? <div className="px-4 pt-2 pb-5">{children(d)}</div> : null}</Fold>
          </li>
        );
      })}
    </ol>
  );
}
