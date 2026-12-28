import type { Schemas } from '@/api/types';
import type { I18n } from '@/i18n';

export type Block = Schemas['BlockOut'];
export type Day = Schemas['DayOut'];

/** Noon of a day, so that no time zone turns it into the one before. */
export const noon = (day: string) => `${day}T12:00`;

export function blockTitle(b: Pick<Block, 'kind' | 'title' | 'values'>, { t }: I18n): string {
  if (b.kind === 'review') return `${t('plan.kind.review')}${b.values.count ? ` ${t('review.cards', { count: Number(b.values.count) })}` : ''}`;
  const kind = t(`plan.kind.${b.kind}`);
  return b.title ? `${kind}: ${b.title}` : kind;
}
export const blockReason = (b: Pick<Block, 'reason' | 'values' | 'status'>, { t, tx }: I18n): string =>
  b.status === 'done' || b.status === 'missed' || b.status === 'skipped' ? t(`plan.status.${b.status}`) : tx('plan.reason', b.reason).replace('{exam}', String(b.values.exam ?? ''));

/** "Thursday, 6:00 pm": a day and a time in one breath. */
export const whenOf = (day: string, minute: number, { date, time, comma }: I18n) => `${date(noon(day), { weekday: 'long' })}${comma}${time(minute)}`;

/** Hours and minutes as a clock says them, for where a line has no room for words. */
export const brief = (m: number, { minutes, number, t }: I18n) => (m < 60 || m % 60 === 0 ? minutes(m) : t('home.hours', { time: `${number(Math.floor(m / 60))}:${number(m % 60, { minimumIntegerDigits: 2 })}` }));

/** The part of a day that is worth seeing: what comes next, what came before it, and what follows. */
export function ahead(blocks: Block[], most: number): { shown: Block[]; next: Block | undefined } {
  const next = blocks.findIndex((b) => b.status === 'planned');
  const from = Math.max(0, Math.min(next < 0 ? 0 : next - 1, blocks.length - most));
  return { shown: blocks.slice(from, from + most), next: blocks[next] };
}

const lengthOf = (blocks: Block[]) => blocks.reduce((sum, b) => sum + b.minutes, 0);

/** What one day has room for. What has passed without being done is waiting elsewhere: it is not work of this day any more. */
export function loadOf(day: Day, behind: Block[]) {
  const past = new Set(behind.map((b) => b.id));
  return {
    free: day.free_minutes,
    planned: lengthOf(day.blocks.filter((b) => b.status === 'planned' && !past.has(b.id))),
    left: day.gaps.reduce((sum, g) => sum + g.end_minute - g.start_minute, 0),
    done: lengthOf(day.blocks.filter((b) => b.status === 'done')),
    outside: day.outside_minutes,
  };
}

export interface Place { day: string; start: number }
const STEP = 5;
/** The first time in each free stretch that is long enough, a day at a time, so that the choice is between days as well. */
export function placesFor(minutes: number, days: Day[], most = 6): Place[] {
  const each = days.map((d) => d.gaps.map((g) => ({ start: Math.ceil(g.start_minute / STEP) * STEP, end: g.end_minute })).filter((g) => g.start + minutes <= g.end).map((g) => ({ day: d.day, start: g.start })));
  const found: Place[] = [];
  for (let turn = 0; found.length < most && each.some((list) => list.length > turn); turn += 1) for (const list of each) if (list[turn] && found.length < most) found.push(list[turn]!);
  return found.sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start);
}
/** Whether a time lies in the learner's own free hours. A day that is not shown cannot be judged. */
export const isFree = ({ day, start }: Place, minutes: number, days: Day[], own?: Block): boolean | null => {
  const there = days.find((d) => d.day === day);
  if (!there) return null;
  if (own && own.day === day && own.start_minute === start) return true;
  // Its own place is free for it, so a small shift within it is not a move out of the hours.
  const gaps = there.gaps.map((g) => [g.start_minute, g.end_minute] as const);
  if (own?.day === day) gaps.push([own.start_minute, own.start_minute + own.minutes]);
  const joined = gaps.sort((a, b) => a[0] - b[0]).reduce<[number, number][]>((all, [a, b]) => { const last = all.at(-1); if (last && a <= last[1]) last[1] = Math.max(last[1], b); else all.push([a, b]); return all; }, []);
  return joined.some(([a, b]) => a <= start && start + minutes <= b);
};
