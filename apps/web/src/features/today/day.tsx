import { CalendarPlus, Check, ClipboardCheck, RotateCcw, Timer, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { AdviceAction, adviceText } from '@/features/advice/advice';
import type { Block } from '@/features/plan/blocks';
import { practiceLink } from '@/features/practice/links';
import { Ladder } from '@/features/review/ladder';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';

/*
 * What Today says, and what can be done from it, out of nothing but the server's answer. Two arrangements stand on this:
 * the open book of the house style (sunlit.tsx) and the tiles of the other eight (home-view.tsx). Neither has words of its
 * own, so they cannot tell a learner two different things. arrangements.test.tsx holds them to it.
 */
export type Home = Schemas['HomeOut'];
type Starter = Schemas['StarterOut'];

export interface HomeProps {
  home: Home;
  name: string;
  /** Introductions that the learner has not added. Shown while there is no subject. */
  starters?: Starter[];
  onAdd?: (slug: string) => void;
  adding?: string | undefined;
  ladder: number[];
  morning: boolean;
  corner?: ReactNode;
  /** The learner's plant, alive in the place of a picture. It waits for its button, unless somebody has `asked` for it already. */
  live?: (picture: ReactNode, asked?: boolean) => ReactNode;
}

/** The step of the day: what to do now, why, and the one loud button of the page. */
export function useStep(home: Home): { title: ReactNode; long: boolean; hint: string; action: ReactNode } {
  const i18n = useI18n();
  const { t } = i18n;
  const start = useStartLesson();
  const open = home.continue_lesson;
  const first = home.recommendations[0];
  const text = first && !open ? adviceText(first, i18n) : null;
  const name = open?.title ?? text?.title ?? t('today.emptyTitle');
  return {
    title: open ? <bdi>{name}</bdi> : name,
    long: name.length > 34,
    hint: open ? t('home.continueWhy', { part: open.part, total: open.total, subject: open.subject }) : text?.why ?? t('today.emptyHint'),
    action: open ? <Button size="large" busy={start.isPending} onClick={() => start.mutate({ lessonId: open.lesson_id })}>{t('study.continue')}</Button>
      : first ? <AdviceAction advice={first} look="primary" size="large" label={text!.action} /> : <LinkButton size="large" to="/library">{t('today.emptyAction')}</LinkButton>,
  };
}

export interface Waiting { to: string; icon: LucideIcon; waits: boolean; lead: string; note: string }
/** What waits today: the cards, the exam and the time. Each leads to its own page. They are in the first window of a phone. */
export function useWaits(home: Home): Waiting[] {
  const { t, number, minutes, relativeDay } = useI18n();
  // A third of a phone is too narrow for "one hour and forty minutes".
  const short = (m: number) => (m < 60 ? minutes(m) : m % 60 === 0 ? minutes(m) : t('home.hours', { time: `${number(Math.floor(m / 60))}:${number(m % 60, { minimumIntegerDigits: 2 })}` }));
  const load = home.blocks.filter((b) => b.status === 'planned').reduce((sum, b) => sum + b.minutes, 0);
  const exam = home.next_exam;
  return [
    { to: '/review', icon: RotateCcw, waits: home.due > 0, lead: home.due > 0 ? number(home.due) : t('home.noReviews'), note: home.due > 0 ? t('home.cardsDue', { count: home.due }) : home.next_review_at ? t('home.nextOne', { when: relativeDay(home.next_review_at) }) : t('home.afterLesson') },
    exam ? { to: `/exams?subject=${exam.subject_id}`, icon: ClipboardCheck, waits: false, lead: exam.days_left > 0 ? number(exam.days_left) : t('home.examToday'), note: exam.days_left > 0 ? `${t('home.days', { count: exam.days_left })}${t('home.until', { title: exam.title })}` : exam.title }
      : { to: '/plan?add=exam', icon: CalendarPlus, waits: false, lead: t('home.noExamShort'), note: t('home.addExam') },
    { to: '/plan', icon: Timer, waits: false, lead: load > 0 ? short(load) : t('home.noLoad'), note: home.free_minutes > 0 ? t('home.freeOf', { time: short(home.free_minutes) }) : t('home.noFree') },
  ];
}

/** One button, on what comes next, and a quiet one: the step at the top of the page is the loud one. */
export function BlockAction({ block, next }: { block: Block; next: boolean }) {
  const { t } = useI18n();
  const start = useStartLesson();
  if (block.status !== 'planned' || !next) return null;
  if (block.kind === 'learn' && block.lesson_id) return <Button look="quiet" busy={start.isPending} onClick={() => start.mutate({ lessonId: block.lesson_id! })}>{t('plan.openBlock')}</Button>;
  return <LinkButton look="quiet" to={block.kind === 'review' ? '/review' : practiceLink(block.subject_id)}>{t('plan.openBlock')}</LinkButton>;
}

export function NoPlan() {
  const { t } = useI18n();
  return <div className="grid justify-items-start gap-3"><p className="text-muted">{t('home.noPlan')}</p><LinkButton to="/plan" look="quiet">{t('plan.first')}</LinkButton></div>;
}

/** The learner's one clock, whichever device it was started on. What is left was true when the page asked, so it is said in minutes. */
export function Clock({ focus }: { focus: Home['focus'] }) {
  const { t, minutes } = useI18n();
  const left = focus ? Math.ceil(focus.planned_minutes - focus.seconds / 60) : 0;
  const says = !focus ? t('home.focusNone') : left <= 0 ? t('home.focusOver') : t(focus.status === 'paused' ? 'home.focusRests' : 'home.focusRuns', { left: minutes(left) });
  return (
    <p className="flex flex-wrap items-center justify-between gap-x-4 border-t border-line pt-2 text-small">
      <span className="flex items-center gap-2"><Timer size={18} aria-hidden className={focus ? 'text-icon-accent' : 'text-icon'} />{says}</span>
      <LinkButton look="plain" to="/focus" className="-me-3 text-small">{t(focus ? 'home.focusBack' : 'home.focusStart')}</LinkButton>
    </p>
  );
}

/** The way from the first subject to the first review. */
export function Steps({ steps }: { steps: Home['steps'] }) {
  const { t } = useI18n();
  const rows = [
    { done: steps.subject, title: t('home.stepSubject'), hint: t('home.stepSubjectHint'), to: '/library' },
    { done: steps.lesson, title: t('home.stepLesson'), hint: t('home.stepLessonHint'), to: '/study' },
    { done: steps.review, title: t('home.stepReview'), hint: t('home.stepReviewHint'), to: '/review' },
  ];
  const now = rows.findIndex((r) => !r.done);
  return (
    <ol className="grid gap-2">
      {rows.map((r, i) => (
        <li key={r.title} className={cx('flex flex-wrap items-center gap-4 rounded-control px-3 py-3', i === now && 'well')}>
          <span aria-hidden className={cx('leaf-bud grid size-8 place-items-center border-2', r.done ? 'border-primary bg-primary text-on-primary' : i === now ? 'border-accent bg-accent text-on-accent' : 'border-line-strong text-muted')}>{r.done ? <Check size={16} strokeWidth={3} className="-rotate-45" /> : null}</span>
          <div className="min-w-0 flex-[1_1_6rem]"><p className={cx('font-semibold', r.done && 'text-muted')}>{r.title}{r.done ? <span className="sr-only"> ({t('common.done')})</span> : null}</p><p className="text-small text-muted">{r.hint}</p></div>
          {i === now ? <LinkButton to={r.to} look="quiet">{t('home.go')}</LinkButton> : null}
        </li>
      ))}
    </ol>
  );
}

/** How reviewing works, for whoever has nothing to review yet. */
export function Method({ ladder }: { ladder: number[] }) {
  const { t } = useI18n();
  return <><Ladder days={ladder} /><p className="text-small text-muted">{t('home.methodHint')}</p></>;
}

/** The week in words. A share only where something was studied: nought per cent says nothing. */
export function useWeek({ goal_minutes, done_minutes }: Home['week']): { share: number | null; says: string } {
  const { t, minutes } = useI18n();
  return done_minutes > 0 ? { share: Math.round((done_minutes / Math.max(1, goal_minutes)) * 100), says: t('plan.weekDone', { done: minutes(done_minutes), goal: minutes(goal_minutes) }) }
    : { share: null, says: t('plan.weekNone', { goal: minutes(goal_minutes) }) };
}

interface Idea { id: string; title: string; risk: number; seen: string | null }
/** Up to three ideas that are closest to being forgotten, with the day they were last seen: that is known, a percentage would be a guess. */
export function useFading(home: Home): { title: string; ideas: Idea[]; counted: string | null; hint: string } {
  const { comma, t, relativeDay } = useI18n();
  const ideas = (home.plant?.leaves ?? []).filter((l) => l.risk > 0.25).sort((a, b) => b.risk - a.risk).slice(0, 3)
    .map((l) => ({ id: l.concept_id, title: l.title, risk: l.risk, seen: l.last_seen_at ? t('home.lastSeen', { when: relativeDay(l.last_seen_at) }) : null }));
  const { overview: o } = home;
  return {
    title: t(ideas.length > 0 ? 'home.fading' : 'home.leaves'), ideas, hint: t('home.leavesHint'),
    counted: home.plant && home.steps.lesson ? ([['mastered', o.mastered], ['growing', o.growing], ['new', o.new + o.weak]] as const).filter(([, count]) => count > 0).map(([level, count]) => t(`home.overview.${level}`, { count })).join(comma) : null,
  };
}

/** One more thing that would help, said quietly: the step at the top is the one to take. */
export function useMore(home: Home) {
  const i18n = useI18n();
  const advice = (home.continue_lesson ? home.recommendations : home.recommendations.slice(1))[0];
  return advice ? { advice, ...adviceText(advice, i18n) } : null;
}
