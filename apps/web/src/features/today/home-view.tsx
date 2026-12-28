import { ArrowUpRight, CalendarPlus, Check, ClipboardCheck, Plus, RotateCcw, Timer } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useLook } from '@/ade/theme';
import { useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { AdviceAction, adviceText } from '@/features/advice/advice';
import { practiceLink } from '@/features/practice/links';
import { Ladder } from '@/features/review/ladder';
import type { Block } from '@/features/plan/blocks';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Count } from '@/ui/motion';
import { Stage } from '@/ui/stage';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { LinkTile, Tile, TileHead } from '@/ui/tile';
import { Droop, Journey, Ring, WeekFlower } from './parts';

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
  live?: (picture: ReactNode) => ReactNode;
}

function BlockAction({ block, next }: { block: Block; next: boolean }) {
  const { t } = useI18n();
  const start = useStartLesson();
  // One button, on what comes next, and a quiet one: the step at the top of the page is the loud one.
  if (block.status !== 'planned' || !next) return null;
  if (block.kind === 'learn' && block.lesson_id) return <Button look="quiet" busy={start.isPending} onClick={() => start.mutate({ lessonId: block.lesson_id! })}>{t('plan.openBlock')}</Button>;
  return <LinkButton look="quiet" to={block.kind === 'review' ? '/review' : practiceLink(block.subject_id)}>{t('plan.openBlock')}</LinkButton>;
}

function FirstSteps({ steps, className }: { steps: Home['steps']; className?: string }) {
  const { t } = useI18n();
  const rows = [
    { done: steps.subject, title: t('home.stepSubject'), hint: t('home.stepSubjectHint'), to: '/library' },
    { done: steps.lesson, title: t('home.stepLesson'), hint: t('home.stepLessonHint'), to: '/study' },
    { done: steps.review, title: t('home.stepReview'), hint: t('home.stepReviewHint'), to: '/review' },
  ];
  const now = rows.findIndex((r) => !r.done);
  return (
    <Tile className={cx('grid content-start gap-4 p-5 @3xl:p-7', className)}>
      <TileHead title={t('home.first')} />
      <ol className="grid gap-2">
        {rows.map((r, i) => (
          <li key={r.title} className={cx('flex flex-wrap items-center gap-4 rounded-control px-3 py-3', i === now && 'well')}>
            <span aria-hidden className={cx('leaf-bud grid size-8 place-items-center border-2', r.done ? 'border-primary bg-primary text-on-primary' : i === now ? 'border-accent bg-accent text-on-accent' : 'border-line-strong text-muted')}>{r.done ? <Check size={16} strokeWidth={3} className="-rotate-45" /> : null}</span>
            <div className="min-w-0 flex-[1_1_6rem]"><p className={cx('font-semibold', r.done && 'text-muted')}>{r.title}{r.done ? <span className="sr-only"> ({t('common.done')})</span> : null}</p><p className="text-small text-muted">{r.hint}</p></div>
            {i === now ? <LinkButton to={r.to} look="quiet">{t('home.go')}</LinkButton> : null}
          </li>
        ))}
      </ol>
    </Tile>
  );
}

/** How reviewing works, for whoever has nothing to review yet. */
function Method({ ladder, className }: { ladder: number[]; className?: string }) {
  const { t } = useI18n();
  return <Tile className={cx('grid content-between gap-3 p-5 @3xl:p-7', className)}><TileHead title={t('home.method')} /><Ladder days={ladder} /><p className="text-small text-muted">{t('home.methodHint')}</p></Tile>;
}

/**
 * What waits today in one line: the cards, the exam and the time. Each leads to its own page, and none of them is as
 * loud as the step above it. They are in the first window of a phone.
 */
function Strip({ home }: { home: Home }) {
  const { t, number, minutes, relativeDay } = useI18n();
  // A third of a phone is too narrow for "one hour and forty minutes".
  const short = (m: number) => (m < 60 ? minutes(m) : m % 60 === 0 ? minutes(m) : t('home.hours', { time: `${number(Math.floor(m / 60))}:${number(m % 60, { minimumIntegerDigits: 2 })}` }));
  const load = home.blocks.filter((b) => b.status === 'planned').reduce((sum, b) => sum + b.minutes, 0);
  const exam = home.next_exam;
  const cells = [
    { to: '/review', icon: RotateCcw, waits: home.due > 0, lead: home.due > 0 ? number(home.due) : t('home.noReviews'), note: home.due > 0 ? t('home.cardsDue', { count: home.due }) : home.next_review_at ? t('home.nextOne', { when: relativeDay(home.next_review_at) }) : t('home.afterLesson') },
    exam ? { to: `/exams?subject=${exam.subject_id}`, icon: ClipboardCheck, waits: false, lead: exam.days_left > 0 ? number(exam.days_left) : t('home.examToday'), note: exam.days_left > 0 ? `${t('home.days', { count: exam.days_left })}${t('home.until', { title: exam.title })}` : exam.title }
      : { to: '/plan?add=exam', icon: CalendarPlus, waits: false, lead: t('home.noExamShort'), note: t('home.addExam') },
    { to: '/plan', icon: Timer, waits: false, lead: load > 0 ? short(load) : t('home.noLoad'), note: home.free_minutes > 0 ? t('home.freeOf', { time: short(home.free_minutes) }) : t('home.noFree') },
  ];
  return (
    <ul aria-label={t('home.strip')} className="t-strip tile ink-room grid grid-cols-3 overflow-hidden tiny:grid-cols-1">
      {cells.map(({ to, icon: Icon, waits, lead, note }, i) => (
        <li key={to} data-waits={waits || undefined} className={cx('flex min-w-0', i > 0 && 'border-s border-line tiny:border-s-0 tiny:border-t')}>
          <Link to={to} className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-0.5 px-3 py-3 no-underline transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @2xl/page:flex-row @2xl/page:items-center @2xl/page:px-6 @2xl/page:py-4">
            <span aria-hidden className={cx('grid size-7 shrink-0 place-items-center rounded-full @2xl/page:size-10', waits ? 'bg-accent text-on-accent' : 'bg-primary-soft text-on-primary-soft')}><Icon size={16} strokeWidth={2} /></span>
            <span className="min-w-0"><strong className="block font-title text-heading leading-snug">{lead}</strong><span className="block text-micro text-muted @2xl/page:text-small"><bdi>{note}</bdi></span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Week({ home, className }: { home: Home; className?: string }) {
  const { t, minutes, percent } = useI18n();
  const { week } = home;
  return (
    <Tile className={cx('grid content-start gap-2 p-5 @3xl:p-6', className)}>
      <TileHead title={t('plan.week')} />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <WeekFlower days={week.days} today={home.today} goal={week.goal_minutes} className="mx-auto w-full max-w-44" />
        {week.done_minutes > 0 ? (
          <div className="text-end">
            <p className="font-title text-title tabular-nums"><Count to={Math.round((week.done_minutes / Math.max(1, week.goal_minutes)) * 100)} format={(n) => percent(n / 100)} /></p>
            <p className="max-w-28 text-small text-muted">{t('plan.weekDone', { done: minutes(week.done_minutes), goal: minutes(week.goal_minutes) })}</p>
          </div>
        ) : <p className="max-w-32 text-small text-muted">{t('plan.weekNone', { goal: minutes(week.goal_minutes) })}</p>}
      </div>
    </Tile>
  );
}

/** Up to three ideas that are closest to being forgotten, with the day they were last seen: that is known, a percentage would be a guess. */
function Fading({ home, className }: { home: Home; className?: string }) {
  const { comma, t, relativeDay } = useI18n();
  const fading = (home.plant?.leaves ?? []).filter((l) => l.risk > 0.25).sort((a, b) => b.risk - a.risk).slice(0, 3);
  const { overview: o } = home;
  return (
    <Tile className={cx('grid content-start gap-2 p-5 @3xl:p-6', className)}>
      <TileHead title={t(fading.length > 0 ? 'home.fading' : 'home.leaves')} />
      {fading.length > 0 ? (
        <ul className="grid gap-1">
          {fading.map((l) => (
            <li key={l.concept_id} className="flex items-center gap-3"><Droop risk={l.risk} /><span className="min-w-0 flex-1"><bdi className="block truncate font-semibold">{l.title}</bdi>{l.last_seen_at ? <span className="text-small text-muted">{t('home.lastSeen', { when: relativeDay(l.last_seen_at) })}</span> : null}</span></li>
          ))}
        </ul>
      ) : home.plant && home.steps.lesson ? <p className="text-muted">{([['mastered', o.mastered], ['growing', o.growing], ['new', o.new + o.weak]] as const).filter(([, count]) => count > 0).map(([level, count]) => t(`home.overview.${level}`, { count })).join(comma)}</p> : <p className="flex items-center gap-3 text-small text-muted"><Droop risk={0} />{t('home.leavesHint')}</p>}
    </Tile>
  );
}

function Shelf({ home, starters, onAdd, adding, className }: Pick<HomeProps, 'home' | 'starters' | 'onAdd' | 'adding'> & { className?: string }) {
  const { t, percent } = useI18n();
  const own = home.subjects;
  const offered = own.length === 0 ? starters ?? [] : [];
  if (own.length === 0 && offered.length === 0) return null;
  const card = 'relative grid w-40 shrink-0 snap-start content-end gap-1 px-4 pt-2 pb-4 @3xl:w-full @3xl:shrink';
  return (
    <section className={cx('grid gap-3', className)}>
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 px-1">
        <div className="min-w-0 flex-[1_1_12rem]"><h2 className="text-heading">{t(own.length > 0 ? 'home.shelf' : 'home.shelfStart')}</h2>{own.length > 0 ? null : <p className="measure text-small text-muted">{t('library.startersHint')}</p>}</div>
        <LinkButton to="/library" look="plain">{t(own.length > 0 ? 'nav.library' : 'home.ownFile')}</LinkButton>
      </header>
      <ul className="-mx-(--pad) flex snap-x gap-(--gap) overflow-x-auto px-(--pad) pt-1 pb-5 [scroll-padding-inline:var(--pad)] @3xl:mx-0 @3xl:grid @3xl:overflow-visible @3xl:px-0 @3xl:pb-0" style={{ gridTemplateColumns: `repeat(${Math.min(7, Math.max(4, own.length || offered.length))}, minmax(0, 1fr))` }}>
        {own.slice(0, 7).map((s) => (
          <li key={s.id} className="flex">
            <LinkTile to={`/library/${s.id}${s.origin === 'starter' ? '/lessons' : ''}`} viewTransition className={card}>
              <Thing name={thingFor(s.title)} sizes="9rem" className="mx-auto w-28 max-w-full @3xl:w-32" />
              <span className="flex items-center justify-between gap-2"><bdi className="min-w-0 truncate font-semibold">{s.title}</bdi><Ring value={s.mastery} size={38} label={s.seen > 0 ? t('library.mastery', { value: percent(s.mastery) }) : t('home.notStarted')}>{s.seen > 0 ? percent(s.mastery).replace(/[%٪]/, '') : ''}</Ring></span>
            </LinkTile>
          </li>
        ))}
        {offered.map((s) => (
          <li key={s.slug} className="flex">
            <Tile className={cx(card, 'justify-items-start')}>
              <Thing name={thingFor(s.title)} sizes="9rem" className="mx-auto w-28 max-w-full @3xl:w-32" />
              <h3 className="font-text text-small font-semibold"><bdi>{s.title}</bdi></h3>
              <Button look="plain" icon={<Plus size={16} aria-hidden />} className="-mx-3 -mb-2 text-small" busy={adding === s.slug} aria-label={`${t('library.starterAdd')}: ${s.title}`} onClick={() => onAdd?.(s.slug)}>{t('library.starterAdd')}</Button>
            </Tile>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One more thing that would help, said quietly: the step at the top is the one to take. */
function Advice({ home, className }: { home: Home; className?: string }) {
  const i18n = useI18n();
  const advice = (home.continue_lesson ? home.recommendations : home.recommendations.slice(1))[0];
  if (!advice) return null;
  const text = adviceText(advice, i18n);
  return (
    <Tile className={cx('flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 @3xl:px-6', className)}>
      <div className="min-w-0 flex-[1_1_16rem]"><h2 className="text-small text-muted">{i18n.t('advice.title')}</h2><p className="font-semibold"><bdi>{text.title}</bdi></p><p className="text-small text-muted"><bdi>{text.why}</bdi></p></div>
      <div className="flex flex-wrap items-center gap-2"><AdviceAction advice={advice} label={text.action} look="quiet" /><LinkButton to="/insights" look="plain" icon={<ArrowUpRight size={18} aria-hidden className="rtl:-scale-x-100" />}>{i18n.t('home.why')}</LinkButton></div>
    </Tile>
  );
}

/** The learner's one clock, whichever device it was started on. What is left was true when the page asked, so it is said in minutes. */
function Clock({ focus }: { focus: Home['focus'] }) {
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

/** Today, from nothing but what the server said. The same page for the first day and for the hundredth. */
export function HomeView({ home, name, starters, onAdd, adding, ladder, morning, corner, live }: HomeProps) {
  const i18n = useI18n();
  const { t } = i18n;
  const { quiet } = useLook();
  const start = useStartLesson();
  const open = home.continue_lesson;
  const first = home.recommendations[0];
  const text = first && !open ? adviceText(first, i18n) : null;
  const fresh = !home.steps.review;
  const hint = open ? t('home.continueWhy', { part: open.part, total: open.total, subject: open.subject }) : text?.why ?? t('today.emptyHint');
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <Stage thing="seed" {...(live ? { live } : {})} corner={corner}
        greeting={t(morning ? 'today.morning' : 'today.evening', { name })}
        title={open ? <bdi>{open.title}</bdi> : text?.title ?? t('today.emptyTitle')} hint={hint}
        action={open ? <Button size="large" busy={start.isPending} onClick={() => start.mutate({ lessonId: open.lesson_id })}>{t('study.continue')}</Button>
          : first ? <AdviceAction advice={first} look="primary" size="large" label={text!.action} /> : <LinkButton size="large" to="/library">{t('today.emptyAction')}</LinkButton>} />
      {home.steps.subject && !quiet ? <Strip home={home} /> : null}
      {home.subjects.length === 0 ? <Shelf home={home} {...(starters ? { starters } : {})} {...(onAdd ? { onAdd } : {})} adding={adding} className="mt-2" /> : null}
      <div className="home-bento bento grid-flow-dense grid-cols-1 @2xl/page:grid-cols-6 @5xl/page:grid-cols-12">
        {fresh ? <FirstSteps steps={home.steps} className={cx('t-steps @2xl/page:col-span-6', quiet ? '@5xl/page:col-span-12' : '@5xl/page:col-span-7')} /> : null}
        {fresh && !quiet ? <Method ladder={ladder} className="t-method @2xl/page:col-span-6 @5xl/page:col-span-5" /> : null}
        {home.steps.subject ? (
          <Tile className={cx('t-journey grid content-start gap-5 p-5 @2xl/page:col-span-6 @3xl:p-7', quiet ? '@5xl/page:col-span-12' : '@5xl/page:col-span-7 @5xl/page:row-span-2')}>
            <TileHead title={t('home.journey')} action={<LinkButton to="/plan" look="plain" className="-me-3 text-small">{t('home.planLink')}</LinkButton>} />
            {home.blocks.length > 0 ? <Journey blocks={home.blocks} most={4} action={(b, next) => <BlockAction block={b} next={next} />} /> : <div className="grid justify-items-start gap-3"><p className="text-muted">{t('home.noPlan')}</p><LinkButton to="/plan" look="quiet">{t('plan.first')}</LinkButton></div>}
            {quiet && !home.focus ? null : <Clock focus={home.focus} />}
          </Tile>
        ) : null}
        {quiet || !home.steps.subject ? null : (
          <>
            <Week home={home} className="t-week @2xl/page:col-span-3 @5xl/page:col-span-5" />
            <Fading home={home} className="t-fading @2xl/page:col-span-3 @5xl/page:col-span-5" />
            <Advice home={home} className="t-advice @2xl/page:col-span-6 @5xl/page:col-span-12" />
          </>
        )}
      </div>
      {home.subjects.length > 0 && !quiet ? <Shelf home={home} adding={adding} className="mt-2" /> : null}
    </div>
  );
}
