import { ArrowUpRight, Check, Plus, Rotate3d } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useLook } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { AdviceAction } from '@/features/advice/advice';
import { ahead, blockReason, blockTitle } from '@/features/plan/blocks';
import { useI18n } from '@/i18n';
import { useAble } from '@/three/gate';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { media } from '@/ui/media';
import { Count, useOnce } from '@/ui/motion';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { BlockAction, Clock, Method, NoPlan, Steps, useFading, useMore, useStep, useWaits, useWeek, type Home, type HomeProps } from './day';
import { Droop } from './parts';
import { useShape, type Shape } from './use-shape';
import './sunlit.css';

/** The plant at the window. One photograph carries the light of the page, from edge to edge of the window. It says nothing that the words do not say. */
function View({ shape }: { shape: Shape }) {
  const { theme, resolvedMode } = useLook();
  const light = useOnce('light');
  const src = media(`/objects/today/${theme}-${shape === 'tall' ? 'tall' : 'wide'}${resolvedMode === 'dark' ? '-night' : ''}.avif`);
  const picture = useRef<HTMLImageElement>(null);
  const asked = useRef(0);
  const [here, setHere] = useState<{ src: string; when: 'now' | 'late' } | null>(null);
  // It was asked for before the app was here. If it has come by now, it is there with the first words. One that is still on its way comes up when it has come.
  useLayoutEffect(() => { asked.current = performance.now(); if (picture.current?.complete && picture.current.naturalWidth > 0) setHere({ src, when: 'now' }); }, [src]);
  return (
    <div aria-hidden onAnimationStart={light.begun} className={cx('sun-view', light.first && 'daylight')}>
      <img key={src} ref={picture} src={src} alt="" decoding="sync" fetchPriority="high" draggable={false} data-here={here?.src === src ? here.when : undefined} onLoad={() => setHere((is) => (is?.src === src ? is : { src, when: performance.now() - asked.current < 100 ? 'now' : 'late' }))} />
    </div>
  );
}

/** The plant that is made of what was learned, a leaf for each idea. It opens in a window of its own, for whoever wants to turn it. */
function Living({ live }: { live: NonNullable<HomeProps['live']> }) {
  const { t } = useI18n();
  const able = useAble();
  const [open, setOpen] = useState(false);
  if (!able) return null;
  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={t('home.wake')} title={t('home.wake')} onClick={() => setOpen(true)} className="sun-wake clay ink-room tap grid place-items-center rounded-full text-icon"><Rotate3d size={18} aria-hidden /></button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('home.wake')}><div className="mx-auto w-full max-w-md">{live(<Thing name="seed" sizes="28rem" className="w-full" />, true)}</div></Dialog>
    </>
  );
}

const Part = ({ className, title, action, children }: { className: string; title: ReactNode; action?: ReactNode; children: ReactNode }) => (
  <section className={cx('sun-part', className)}><header><h2>{title}</h2>{action}</header>{children}</section>
);

/** The day in three lines: the cards, the exam and the time. Each leads to its own page. What needs a second line, such as an exam of a long name, takes its room from the plant: `--more` in sunlit.css. */
function Waits({ home }: { home: Home }) {
  const { t } = useI18n();
  const list = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const ul = list.current!;
    if (typeof ResizeObserver === 'undefined') return;
    const measure = () => ul.closest<HTMLElement>('.sun')!.style.setProperty('--more', `${Math.max(0, ul.offsetHeight - 3 * parseFloat(getComputedStyle(ul.querySelector('a')!).minHeight))}px`);
    const watch = new ResizeObserver(measure);
    watch.observe(ul);
    measure();
    return () => watch.disconnect();
  }, []);
  return (
    <ul ref={list} aria-label={t('home.strip')} className="t-strip sun-waits">
      {useWaits(home).map(({ to, waits, lead, note }) => <li key={to} data-waits={waits || undefined}><Link to={to}><strong>{lead}</strong> <bdi>{note}</bdi></Link></li>)}
    </ul>
  );
}

/** What is planned for today, in its order. What comes next has the one button. */
function Day({ home }: { home: Home }) {
  const i18n = useI18n();
  const { t, comma } = i18n;
  const { quiet } = useLook();
  const { shown, next } = ahead(home.blocks, 4);
  return (
    <Part className="t-journey" title={t('home.journey')} action={<LinkButton to="/plan" look="plain" className="-me-3 text-small">{t('home.planLink')}</LinkButton>}>
      {shown.length > 0 ? (
        <ol className="sun-rows">
          {shown.map((b) => (
            <li key={b.id} data-now={b.id === next?.id || undefined} className={cx(b.status !== 'planned' && 'text-muted')}>
              <time>{i18n.time(b.start_minute)}{b.status === 'done' ? <Check size={16} strokeWidth={2.6} aria-hidden /> : null}</time>
              <div className="min-w-0"><p className="font-semibold"><bdi>{blockTitle(b, i18n)}</bdi></p><p className="text-small text-muted">{blockReason(b, i18n)}{b.status === 'planned' ? `${comma}${i18n.minutes(b.minutes)}` : ''}</p></div>
              <BlockAction block={b} next={b.id === next?.id} />
            </li>
          ))}
        </ol>
      ) : <NoPlan />}
      {quiet && !home.focus ? null : <Clock focus={home.focus} />}
    </Part>
  );
}

function Fading({ home }: { home: Home }) {
  const { title, ideas, counted, hint } = useFading(home);
  return (
    <Part className="t-fading" title={title}>
      {ideas.length > 0 ? <ul className="grid gap-1">{ideas.map((l) => <li key={l.id} className="flex items-center gap-2"><Droop risk={l.risk} className="size-8" /><p className="min-w-0"><bdi className="font-title text-lead font-semibold">{l.title}</bdi>{l.seen ? <span className="ms-3 text-small text-muted">{l.seen}</span> : null}</p></li>)}</ul>
        : counted !== null ? <p className="text-muted">{counted}</p> : <p className="flex items-center gap-2 text-small text-muted"><Droop risk={0} className="size-8" />{hint}</p>}
    </Part>
  );
}

const DROP = 'M10 1.5C14 8 18 12.6 18 17.6A8 8 0 0 1 2 17.6C2 12.6 6 8 10 1.5Z';
/** The week as seven drops of water, each as full as that day was against a seventh of the goal. A day without study keeps its empty drop. */
function Drops({ week, today }: { week: Home['week']; today: string }) {
  const { date, minutes } = useI18n();
  const share = Math.max(10, week.goal_minutes / 7);
  const id = useId();
  return (
    <ul className="sun-drops">
      {week.days.map((d) => (
        <li key={d.day}>
          <svg viewBox="0 0 20 27" aria-hidden>
            <clipPath id={`${id}-${d.day}`}><path d={DROP} /></clipPath>
            <g clipPath={`url(#${id}-${d.day})`}><path d="M0 0H20V27H0Z" className="measured" style={{ transform: `scaleY(${(d.minutes > 0 ? Math.min(1, 0.12 + 0.88 * (d.minutes / share)) : 0).toFixed(2)})` }} fill={d.day === today ? 'var(--accent)' : 'var(--chart-1)'} /></g>
            <path d={DROP} fill="none" stroke="var(--field-border)" strokeWidth={1.2} />
          </svg>
          <span aria-hidden className={d.day === today ? 'font-semibold' : 'text-muted'}>{date(`${d.day}T12:00`, { weekday: 'narrow' })}</span>
          <span className="sr-only">{date(`${d.day}T12:00`, { weekday: 'long' })}: {minutes(d.minutes)}</span>
        </li>
      ))}
    </ul>
  );
}

function Week({ home }: { home: Home }) {
  const { t, percent } = useI18n();
  const { share, says } = useWeek(home.week);
  return (
    <Part className="t-week" title={t('plan.week')}>
      <p className="flex flex-wrap items-baseline gap-x-2 text-small text-muted">{share === null ? null : <Count to={share} format={(n) => percent(n / 100)} className="font-title text-lead font-semibold text-ink" />}<span>{says}</span></p>
      <Drops week={home.week} today={home.today} />
    </Part>
  );
}

function More({ home }: { home: Home }) {
  const { t } = useI18n();
  const more = useMore(home);
  if (!more) return null;
  return (
    <Part className="t-advice" title={t('advice.title')}>
      <div className="min-w-0"><p className="font-semibold"><bdi>{more.title}</bdi></p><p className="text-small text-muted"><bdi>{more.why}</bdi></p></div>
      <div className="flex flex-wrap items-center gap-2"><AdviceAction advice={more.advice} label={more.action} look="quiet" /><LinkButton to="/insights" look="plain" icon={<ArrowUpRight size={18} aria-hidden className="rtl:-scale-x-100" />}>{t('home.why')}</LinkButton></div>
    </Part>
  );
}

/** Introductions to begin from, for whoever has no subject yet: the contents of a book that is still to be written. */
function Contents({ offered, onAdd, adding }: { offered: NonNullable<HomeProps['starters']> } & Pick<HomeProps, 'onAdd' | 'adding'>) {
  const { t } = useI18n();
  return (
    <Part className="t-contents" title={t('home.shelfStart')} action={<LinkButton to="/library" look="plain" className="-me-3 text-small">{t('home.ownFile')}</LinkButton>}>
      <p className="text-small text-muted">{t('library.startersHint')}</p>
      <ul className="sun-rows">
        {offered.map((s) => (
          <li key={s.slug}>
            <Thing name={thingFor(s.title)} sizes="3rem" className="w-12" />
            <h3 className="min-w-0 font-text text-body font-semibold"><bdi>{s.title}</bdi></h3>
            <Button look="plain" icon={<Plus size={16} aria-hidden />} className="-me-3 text-small" busy={adding === s.slug} aria-label={`${t('library.starterAdd')}: ${s.title}`} onClick={() => onAdd?.(s.slug)}>{t('library.starterAdd')}</Button>
          </li>
        ))}
      </ul>
    </Part>
  );
}

function Subjects({ subjects }: { subjects: Schemas['SubjectGrowth'][] }) {
  const { t, percent } = useI18n();
  const shown = subjects.slice(0, 7);
  return (
    <Part className="sun-subjects" title={t('home.shelf')} action={<LinkButton to="/library" look="plain" className="-me-3 text-small">{t('nav.library')}</LinkButton>}>
      <ul style={{ '--n': Math.max(4, shown.length) } as CSSProperties}>
        {shown.map((s) => (
          <li key={s.id}>
            <Link to={`/library/${s.id}${s.origin === 'starter' ? '/lessons' : ''}`} viewTransition>
              <span className="flex items-baseline justify-between gap-2"><bdi className="min-w-0 leading-snug font-semibold wrap-anywhere">{s.title}</bdi><span className="sr-only">{s.seen > 0 ? t('library.mastery', { value: percent(s.mastery) }) : t('home.notStarted')}</span><span aria-hidden className="text-small text-muted tabular-nums">{s.seen > 0 ? percent(s.mastery) : ''}</span></span>
              <span aria-hidden className="sun-bar"><span className="measured" style={{ width: `${Math.round(s.mastery * 100)}%` }} /></span>
            </Link>
          </li>
        ))}
      </ul>
    </Part>
  );
}

/** Today as an open book under the plant at the window: what to do now, the day in its order, and what is worth knowing. */
export function Sunlit({ home, name, starters, onAdd, adding, ladder, morning, corner, live, framed = false }: HomeProps & { framed?: boolean }) {
  const { t } = useI18n();
  const { quiet } = useLook();
  const box = useRef<HTMLDivElement>(null);
  const shape = useShape(box, framed);
  const { title, long, hint, action } = useStep(home);
  const { subject, review } = home.steps;
  const offered = home.subjects.length === 0 ? starters ?? [] : [];
  const waits = subject && !quiet ? <Waits home={home} /> : null;
  const steps = review ? null : <Part className="t-steps" title={t('home.first')}><Steps steps={home.steps} /></Part>;
  const method = review || quiet ? null : <Part className="t-method" title={t('home.method')}><Method ladder={ladder} /></Part>;
  const contents = offered.length > 0 ? <Contents offered={offered} onAdd={onAdd} adding={adding} /> : null;
  const known = subject && !quiet;
  // The first leaf holds what is to be done, and the other one what is worth knowing.
  const first = <>{contents ?? steps}{subject ? <Day home={home} /> : null}</>;
  const other = (contents && steps) || method || known ? <>{waits && shape === 'spread' ? waits : null}{contents ? steps : null}{method}{known ? <><Fading home={home} /><Week home={home} /><More home={home} /></> : null}</> : null;
  return (
    <div ref={box} className="sun" data-clear data-shape={shape} data-framed={framed || undefined}>
      <section className="sun-top ink-room">
        <View shape={shape} />
        <div className="sun-words" data-long={long || undefined}>
          <h1>{name ? t(morning ? 'today.morning' : 'today.evening', { name }) : t(morning ? 'today.goodMorning' : 'today.goodEvening')}</h1>
          <h2>{title}</h2>
          <p>{hint}</p>
        </div>
        <div className="sun-act">{action}</div>
        {corner ? <div className="sun-corner">{corner}</div> : null}
        {live ? <Living live={live} /> : null}
      </section>
      <div className="sun-book ink-room" data-open={(shape === 'spread' && other !== null) || undefined}>
        {shape === 'spread' ? null : waits}
        <div className="sun-leaf">{first}</div>
        {other ? <div className="sun-leaf">{other}</div> : null}
      </div>
      {home.subjects.length > 0 && !quiet ? <Subjects subjects={home.subjects} /> : null}
    </div>
  );
}

/** The same window and the same pages, still blank, while the first answer is on its way. Nothing moves when it comes. */
export function SunlitWaiting() {
  const box = useRef<HTMLDivElement>(null);
  const shape = useShape(box);
  return (
    <div ref={box} className="sun" data-clear data-shape={shape} role="status">
      <div className="sun-top"><View shape={shape} /><div className="sun-words" /><div className="sun-act"><span className="block min-h-14" /></div></div>
      <div className="sun-book sun-blank" data-open={shape === 'spread' || undefined}><div className="sun-leaf" /><div className="sun-leaf" /></div>
    </div>
  );
}
