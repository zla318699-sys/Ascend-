import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '@/api/client';
import { keys, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { AdviceAction, AdviceList, adviceText, practiceLink } from '@/features/advice/advice';
import { Timeline, type Block } from '@/features/plan/timeline';
import { useI18n } from '@/i18n';
import { toConcepts } from '@/plant/from-api';
import { PlantWindow } from '@/plant/plant';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Chip, ErrorState, LoadingBlock, Meter, type Tone } from '@/ui/feedback';
import { Section } from '@/ui/text';
import { NoticeBell } from './notices';

type Home = Schemas['HomeOut'];
type Leaf = Schemas['LeafOut'];
export const levelTone: Record<Leaf['level'], Tone> = { new: 'neutral', weak: 'error', growing: 'due', mastered: 'success' };

function Hero({ home }: { home: Home }) {
  const i18n = useI18n();
  const { t } = i18n;
  const start = useStartLesson();
  const concepts = useMemo(() => toConcepts(home.plant?.leaves ?? []), [home.plant]);
  const open = home.continue_lesson;
  const first = home.recommendations[0];
  const text = first && !open ? adviceText(first, i18n) : null;
  return (
    <section className="grid items-end gap-x-8 overflow-hidden rounded-panel bg-linear-160 from-feature to-feature-deep px-6 pt-6 text-on-feature sm:grid-cols-[1fr_auto] sm:px-10">
      <div className="order-2 grid justify-items-start gap-2 self-center py-6 sm:order-1">
        <h2 className="text-title">{open ? t('home.continueLesson', { title: open.title }) : text?.title ?? t('today.emptyTitle')}</h2>
        <p className="measure text-on-feature-muted">{open ? t('home.continueHint', { part: open.part, total: open.total, subject: open.subject }) : text?.why ?? t('today.emptyHint')}</p>
        <div className="mt-3 w-full sm:w-auto">
          {open ? <Button look="feature" wide busy={start.isPending} onClick={() => start.mutate({ lessonId: open.lesson_id })}>{t('study.continue')}</Button>
            : first ? <AdviceAction advice={first} look="feature" label={text!.action} /> : <LinkButton to="/library" look="feature">{t('today.emptyAction')}</LinkButton>}
        </div>
      </div>
      <PlantWindow subject={home.plant?.subject.title ?? ''} concepts={concepts} showList className="order-1 mx-auto w-52 sm:order-2 sm:w-60" />
    </section>
  );
}

function BlockAction({ block, next }: { block: Block; next: boolean }) {
  const { t } = useI18n();
  const start = useStartLesson();
  // One button, on what comes next. The rest is only a list.
  if (block.status !== 'planned' || !next) return null;
  const look = 'quiet';
  if (block.kind === 'learn' && block.lesson_id) return <Button look={look} busy={start.isPending} onClick={() => start.mutate({ lessonId: block.lesson_id! })}>{t('plan.openBlock')}</Button>;
  return <LinkButton look={look} to={block.kind === 'review' ? '/review' : practiceLink(block.subject_id)}>{t('plan.openBlock')}</LinkButton>;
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

export function LeafRow({ leaf }: { leaf: Leaf }) {
  const { t, percent } = useI18n();
  return (
    <li className="grid gap-2 py-3">
      <div className="flex items-center justify-between gap-3"><bdi className="font-semibold">{leaf.title}</bdi><Chip tone={levelTone[leaf.level]}>{t(`insights.level.${leaf.level}`)}</Chip></div>
      <Meter value={leaf.mastery} label={`${leaf.title}: ${percent(leaf.mastery)}`} tone={leaf.level === 'weak' ? 'error' : leaf.level === 'growing' ? 'accent' : 'primary'} />
    </li>
  );
}

export function Today() {
  const { t, minutes, relativeDay } = useI18n();
  const me = useAccount();
  const home = useQuery({ queryKey: keys.home, queryFn: () => api.get<Home>('/home') });
  const name = me.user.display_name.split(' ')[0] ?? '';
  const data = home.data;
  const load = (data?.blocks ?? []).filter((b) => b.status === 'planned').reduce((sum, b) => sum + b.minutes, 0);
  const fading = (data?.plant?.leaves ?? []).filter((l) => l.risk > 0.25).sort((a, b) => b.risk - a.risk).slice(0, 3);
  const rest = data ? (data.continue_lesson ? data.recommendations : data.recommendations.slice(1)) : [];
  return (
    <div className="grid gap-8">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-title">{t(new Date().getHours() < 12 ? 'today.morning' : 'today.evening', { name })}</h1>
          {data ? <p className="text-muted">{load > 0 ? t('home.minutesToday', { time: minutes(load) }) : t('home.freeToday')}{data.next_exam ? `، ${t('plan.daysLeft', { title: data.next_exam.title, when: relativeDay(`${data.next_exam.day}T12:00`) })}` : ''}</p> : null}
        </div>
        <NoticeBell />
      </header>
      {home.isPending ? <LoadingBlock lines={5} /> : home.isError ? <ErrorState error={home.error} onRetry={() => void home.refetch()} /> : (
        <>
          <Hero home={home.data} />
          {home.data.plant ? (
            <div className="grid gap-x-10 gap-y-9 lg:grid-cols-[1.35fr_1fr]">
              <div className="grid content-start gap-9">
                <Section title={t('plan.today')} action={<LinkButton to="/plan" look="plain" className="font-normal">{t('home.planLink')}</LinkButton>}>
                  {home.data.blocks.length > 0 ? <Timeline blocks={home.data.blocks} action={(b, next) => <BlockAction block={b} next={next} />} /> : <p className="text-muted">{t('plan.nothing')}</p>}
                </Section>
                {rest.length > 0 ? <Section title={t('advice.title')}><AdviceList items={rest} /></Section> : null}
              </div>
              <div className="grid content-start gap-9">
                <section className="grid gap-1 rounded-tile border border-line bg-surface p-5">
                  <h2 className="text-heading">{t('plan.week')}</h2>
                  <p className="text-small text-muted">{t('plan.weekDone', { done: minutes(home.data.week.done_minutes), goal: minutes(home.data.week.goal_minutes) })}</p>
                  <WeekBars days={home.data.week.days} today={home.data.today} />
                </section>
                {fading.length > 0 ? <Section title={t('home.fading')} action={home.data.due > 0 ? <LinkButton to="/review" look="plain" className="font-normal">{t('home.dueNow', { count: home.data.due })}</LinkButton> : null}><ul className="rule">{fading.map((l) => <LeafRow key={l.concept_id} leaf={l} />)}</ul></Section> : null}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
