import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { homeQuery, usePlant } from '@/api/queries';
import { useAccount } from '@/app/guard';
import { Inside } from '@/app/shell';
import { NoticeBell } from '@/features/today/notices';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { ErrorState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { useWide } from '@/ui/use-wide';
import { Next } from './card';
import { lessonsQuery, queueQuery, useBefore } from './data';
import { keepSubject, lastSubject, useLastWorld } from './last';
import { roadWords } from './road-words';
import { Scene } from './scene';
import { LessonsBeside, LessonsSheet, StationSheet, useProgress } from './sheets';
import { Icon } from './signs';
import { cardOf, examOf, lineOf, roadOf, standAt, subjectOn, type Home, type Road as TheRoad, type Station } from './state';
import { Body, placed, Plate } from './station';
import { useRoom } from './use-room';
import { bodyOf, footOf, wayOf, type Place, type Size } from './way';
import { lookOf, pieceOf, worldNamed, worldOf } from './world';

const Today = lazy(() => import('@/features/today/today').then((m) => ({ default: m.Today })));

const LONG = 19;

/** The first page: the road of one subject. Somebody without a subject to study yet gets the page that has been here all along. */
export function Road() {
  const home = useQuery(homeQuery);
  const [last, setLast] = useState(lastSubject);
  const subject = home.data && subjectOn(home.data, last);
  if (home.isPending) return <Waiting />;
  if (home.isError) return <Broken error={home.error} onRetry={() => void home.refetch()} />;
  if (!subject) return <Old />;
  return <OfSubject key={subject.id} home={home.data} subject={subject} onSubject={setLast} />;
}
const Old = () => <Inside><Suspense fallback={<LoadingBlock />}><Today /></Suspense></Inside>;

/** What the road has to know of its subject. */
type Subject = Pick<Home['subjects'][number], 'id' | 'title' | 'starter'>;
function OfSubject({ home, subject, onSubject }: { home: Home; subject: Subject; onSubject: (id: string) => void }) {
  const lessons = useQuery(lessonsQuery(subject.id));
  const queue = useQuery(queueQuery);
  const { known, before } = useBefore(subject.id, lessons.data);
  // The next time this device opens the app, the lessons are asked for before its code is here: boot.js.
  useEffect(() => keepSubject(subject.id, subject.starter), [subject.id, subject.starter]);
  const [chosen, setChosen] = useState<string>();
  const { ladder = [1] } = useAccount().user.preferences;
  if (lessons.isPending || queue.isPending || !known) return <Waiting subject={subject} />;
  if (lessons.isError) return <Broken subject={subject} error={lessons.error} onRetry={() => void lessons.refetch()} />;
  const now = new Date();
  // A lesson whose ideas were all deleted has no part to stand at.
  const whole = lessons.data.filter((l) => l.concepts.length > 0);
  const road = roadOf({ lessons: whole, queue: queue.data, home, subjectId: subject.id, chosen, before, now });
  if (!road) return <Old />;
  return <World road={road} lessons={whole} stand={standAt(whole, home, subject.id)!.id} home={home} subject={subject} line={lineOf(road, { queue: queue.data, home, ladder, now })} ladder={ladder} now={now} onLesson={setChosen} onSubject={onSubject} />;
}

interface WorldProps { road: TheRoad; lessons: TheRoad['lesson'][]; stand: string; home: Home; subject: Subject; line: ReturnType<typeof lineOf>; ladder: number[]; now: Date; onLesson: (id: string) => void; onSubject: (id: string) => void }
function World({ road, lessons, stand, home, subject, line, ladder, now, onLesson, onSubject }: WorldProps) {
  const say = useWords(roadWords);
  const { number, comma } = useI18n();
  const wide = useWide();
  const progress = useProgress();
  const box = useRef<HTMLDivElement>(null);
  const room = useRoom(box, road.stations.length, wide);
  const [touched, setTouched] = useState<number | null>(null);
  const [choosing, setChoosing] = useState(false);
  const plant = usePlant(subject.id);
  const world = worldNamed(worldOf(subject.starter));
  const { stations, lesson, here } = road;
  const exam = examOf(road, home, subject.id);
  const lit = cardOf(road).kind === 'lit';
  const way = room && !room.column ? wayOf({ ...room, current: here?.at ?? -1, moon: world.end.near[Math.min(exam.left, 2)]!, end: world.end, full: world.full, open: exam.kind === 'ready' }) : null;
  const looks = stations.map((s) => { const side = way?.stations[s.at]?.side ?? (s.at % 2 ? 'r' : 'l'); return { side, look: lookOf(world, s, side, Math.floor(s.at / 2)) }; });
  // A review lights a station again, also on a journey without a network. That picture is on the device before it is needed.
  const soon = stations.filter((s) => s.state === 'fading').map((s) => { const { side } = looks[s.at]!; return pieceOf(world, lookOf(world, { ...s, state: 'understood' }, side, Math.floor(s.at / 2)), side); }).join();
  useEffect(() => { if (soon) for (const src of soon.split(',')) new Image().src = src; }, [soon]);
  const newest = stations.filter((s) => s.fresh).at(-1);
  const open = touched === null ? undefined : stations[touched];
  const lift = useLift(box, open && !wide ? way?.stations[open.at] : undefined);
  // On a window so low that the card stands above the road, the card comes first.
  useInSight(way && here && !room?.low ? way.stations[here.at] : undefined, room?.names[here?.at ?? 0], room?.foot ?? 0, lesson.id);
  const under = (s: Station) => (s.state === 'here' ? (lit ? say('turn') : say('is.here')) : s.fresh ? say('firstDue', { count: ladder[0] ?? 1 }) : undefined);
  return (
    <div ref={box} className="road" data-world={world.id} data-full={world.full || undefined} data-way={room?.column ? 'column' : wide ? 'wide' : 'way'} data-low={room?.low || undefined} data-tall={(way && room && way.height > room.height + 1) || undefined} data-open={open ? '' : undefined} data-known={way || room?.column ? '' : undefined}
      style={{ ...(way ? { minHeight: way.height } : {}), '--lift': `${lift}px`, '--s': way?.scale ?? 1 } as CSSProperties}>
      {way ? <Scene world={world} way={way} scale={way.scale} looks={stations.map((s) => ({ place: way.stations[s.at]!, look: looks[s.at]!.look }))} fresh={newest && way.stations[newest.at]} /> : <div aria-hidden className="road-sky" />}
      <div className="road-aside" data-measure={wide ? 'aside' : undefined} data-under={way?.under || undefined}>
        <header className="road-head" data-measure="head">
          <button type="button" className="road-subject" aria-haspopup="dialog" aria-expanded={choosing} onClick={() => setChoosing(true)}><bdi>{subject.title}</bdi><span className="sr-only">{say('choose')}</span><Icon name="down" size={18} width={2.6} /></button>
          <h1 data-measure="title" data-long={lesson.title.length > LONG || undefined}><bdi>{lesson.title}</bdi></h1>
          <p>{progress(lesson)}</p>
          <span aria-hidden className="road-parts">{stations.map((s) => <i key={s.at} data-done={s.was === 'done' || undefined} />)}</span>
          {wide ? null : <NoticeBell className="road-bell" sheet="road-sheet" />}
        </header>
        <Next road={road} subject={subject} line={line} onLesson={onLesson} />
        {wide ? <LessonsBeside subject={subject.title} lessons={lessons} stand={stand} shown={lesson.id} onLesson={onLesson} /> : null}
      </div>
      <ol className="road-stations" aria-label={say('stations')}>
        {stations.map((s, i) => (
          <li key={s.idea ?? i} className="road-station" data-state={s.state} data-side={looks[i]!.side} data-open={touched === i || undefined} style={way ? placed(way.stations[i]!, way.most[i]!) : undefined}>
            <button type="button" aria-haspopup="dialog" onClick={() => setTouched(i)}>
              <Body world={world} look={looks[i]!.look} side={looks[i]!.side} state={s.state} fresh={s.fresh} />
              <Plate of={s.state} name={s.title} under={under(s)} more={<span className="sr-only">{[under(s) === say(`is.${s.state}`) ? '' : say(`is.${s.state}`), say('of', { at: number(i + 1), total: number(stations.length) })].join(comma)}</span>} />
            </button>
          </li>
        ))}
      </ol>
      <Link to="/exams" className="road-exam road-station" data-side="l" style={way ? placed(way.moon, 260) : undefined}>
        <span className="road-hit" aria-hidden /><Plate of={world.full ? 'goal' : 'exam'} name={say('exam')} under={exam.kind === 'day' ? say('inDays', { count: exam.days }) : exam.kind === 'ready' ? say('ready') : say('lessonsLeft', { count: exam.left })} />
      </Link>
      <div aria-hidden className="road-dim" />
      <StationSheet road={road} station={open ?? null} leaves={plant.data?.leaves ?? (plant.isError ? null : undefined)} now={now} onClose={() => setTouched(null)} />
      <LessonsSheet open={choosing} onClose={() => setChoosing(false)} subject={subject.title} lessons={lessons} stand={stand} shown={lesson.id} onLesson={onLesson} others={home.subjects.filter((s) => s.concepts > 0 && s.id !== subject.id)} onSubject={onSubject} />
    </div>
  );
}

/** How far the road moves up, so that the station that was touched stands clear of the sheet that rises over it. */
function useLift(box: React.RefObject<HTMLElement | null>, place: Place | undefined): number {
  const [lift, setLift] = useState(0);
  useLayoutEffect(() => {
    const all = box.current;
    const sheet = place && all?.querySelector<HTMLElement>('dialog.road-sheet-clear');
    const measure = () => {
      if (!sheet || !place || !all) { setLift(0); return; }
      const top = all.getBoundingClientRect().top + (parseFloat(getComputedStyle(all).top) ? -parseFloat(getComputedStyle(all).top) : 0);
      setLift(Math.max(0, Math.round(top + Math.max(...bodyOf(place).map((b) => b.bottom)) + 14 - (window.innerHeight - sheet.offsetHeight))));
    };
    measure();
    if (!sheet) return;
    const watch = new ResizeObserver(measure);
    watch.observe(sheet);
    return () => watch.disconnect();
  }, [box, place]);
  return lift;
}

/** On a low window the page is longer than the window. It opens with the station at which the learner stands in sight. */
function useInSight(place: Place | undefined, name: Size | undefined, foot: number, lesson: string) {
  const seen = useRef('');
  useLayoutEffect(() => {
    if (!place || !name || seen.current === lesson) return;
    seen.current = lesson;
    const free = window.innerHeight - foot, bottom = footOf(place, name), top = Math.min(...bodyOf(place).map((b) => b.top));
    if (bottom > free - 8) { const to = Math.min(top - 16, bottom - free + (place.tall ? 12 : 24)); requestAnimationFrame(() => window.scrollTo({ top: to })); }
  }, [place, name, foot, lesson]);
}

/** The place of a subject, or of the last one where that is not known yet. */
function usePlace(subject: Subject | undefined) { const last = useLastWorld(); const { id, full } = worldNamed(subject ? worldOf(subject.starter) : last); return { 'data-world': id, 'data-full': full || undefined }; }

/** The world before its answers: the same sky, the same places for the words, and no station that is not known yet. */
function Waiting({ subject }: { subject?: Subject }) {
  const id = useId();
  return (
    <div className="road" {...usePlace(subject)} data-way="way" data-known="" role="status" aria-labelledby={id}>
      <div aria-hidden className="road-sky" />
      <div className="road-aside">
        <header className="road-head">
          {subject ? <span className="road-subject"><bdi>{subject.title}</bdi></span> : <Skeleton className="road-hold h-6 w-24" />}
          <Skeleton className="road-hold my-2 h-8 w-56" /><Skeleton className="road-hold h-5 w-36" />
        </header>
        <section className="road-card"><div className="road-now"><span className="grid gap-2"><Skeleton className="road-hold h-4 w-36" /><Skeleton className="road-hold h-6 w-28" /></span><Skeleton className="road-hold h-12.5 w-26 rounded-tile" /></div><div className="road-line"><Skeleton className="road-hold h-5 w-48" /></div></section>
      </div>
      <Loading id={id} />
    </div>
  );
}
function Loading({ id }: { id: string }) { const { t } = useI18n(); return <span id={id} className="sr-only">{t('common.loading')}</span>; }

function Broken({ subject, error, onRetry }: { subject?: Subject; error: unknown; onRetry: () => void }) {
  const say = useWords(roadWords);
  return (
    <div className="road" {...usePlace(subject)} data-way="way" data-known="">
      <div aria-hidden className="road-sky" />
      <div className="road-aside"><header className="road-head"><h1>{say('road')}</h1></header><section className="road-card"><ErrorState error={error} onRetry={onRetry} /></section></div>
    </div>
  );
}
