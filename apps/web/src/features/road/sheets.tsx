import { lazy, Suspense, useEffect, useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/practice/links';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { Skeleton, useErrorText } from '@/ui/feedback';
import { reviewLink } from './card';
import { Named } from './named';
import { roadWords } from './road-words';
import { Icon, Sign, type IconName } from './signs';
import { daysUntil } from '@/i18n/days';
import { wayInto, type Lesson, type Road, type Station } from './state';

const fetchLab = () => import('./lab-way');
const LabWay = lazy(fetchLab);

const Fact = ({ icon, children }: { icon: IconName; children: ReactNode }) => <p className="road-fact"><Icon name={icon} size={20} width={2.1} /><span className="min-w-0">{children}</span></p>;

/** Where the words of a lesson come from. A page that is not known is said to be not known. */
function Source({ lesson: { origin, source } }: { lesson: Lesson }) {
  const say = useWords(roadWords);
  const { number } = useI18n();
  if (!source) return <Fact icon="page">{say(origin === 'starter' ? 'source.ascend' : origin === 'teacher' ? 'source.teacher' : 'source.lost')}</Fact>;
  const { document_id: file, title, first_page: page } = source;
  if (!file) return <Fact icon="page"><Named say={say} of="source.lecture" title={title} values={{ page: number(page ?? 1) }} /></Fact>;
  return <Fact icon="page"><Link className="road-source" to={`/read/${file}${page ? `?page=${page}` : ''}`}><Named say={say} of={page ? 'source.page' : 'source.unknown'} title={title} {...(page ? { values: { page: number(page) } } : {})} /></Link></Fact>;
}

type Leaf = Schemas['LeafOut'];
/** What stands behind a station: what is known about it, the one thing to do with it, and the lab and the question that belong to it. */
export function StationSheet({ road, station, leaves, now, onClose }: { road: Road; station: Station | null; /** Nothing yet, or nothing at all when they cannot be read. */ leaves: Leaf[] | null | undefined; now: Date; onClose: () => void }) {
  const say = useWords(roadWords);
  const { minutes } = useI18n();
  const wrong = useErrorText();
  const start = useStartLesson();
  const way = station && wayInto(road, station);
  const leaf = station && leaves?.find((l) => l.concept_id === station.idea);
  const about = say('about', { time: minutes(road.minutes) });
  // Once the road stands, so that it is there before anybody touches a station.
  useEffect(() => { fetchLab().catch(() => undefined); }, []);
  const { state } = station ?? {};
  const says = !station ? null : state === 'fading' ? say('says.fading', { count: station.cards }) : state === 'not-yet' && road.here && station.at > road.here.at ? <Named say={say} of="says.after" title={road.stations[station.at - 1]!.title} />
    : say(`says.${state as 'here' | 'understood' | 'parked' | 'not-yet'}`, { about });
  const days = (value: string) => daysUntil(new Date(value), now);
  const begin = () => { if (way?.kind === 'start') start.mutate({ lessonId: way.lesson, ...(way.at === undefined ? {} : { at: way.at }), ...(way.onlyParked ? { onlyParked: true } : {}) }); };
  return (
    <Dialog open={station !== null} onClose={onClose} title={station?.title ?? ''} lead={state ? <Sign of={state} className="road-sign-large" /> : null} className="road-sheet road-sheet-clear">
      {station && way ? (
        <>
          <p className="road-says">{says}</p>
          {leaves === undefined ? <Skeleton className="h-6 w-1/2" /> : leaf?.last_seen_at ? <Fact icon="clock">{say('seen', { count: Math.max(0, -days(leaf.last_seen_at)) })}</Fact> : null}
          {state === 'understood' && leaf?.due_at && days(leaf.due_at) >= 0 ? <Fact icon="lamp">{say('due', { count: days(leaf.due_at) })}</Fact> : null}
          <Source lesson={road.lesson} />
          {start.isError ? <p role="alert" className="road-says">{wrong(start.error)}</p> : null}
          {way.kind === 'start' ? <Button className="road-gold" wide busy={start.isPending} onClick={begin}>{way.from ? <Named say={say} of="do.from" title={way.from.title} /> : say(state === 'here' ? 'start' : way.onlyParked || state === 'parked' ? 'do.again' : 'do.here')}</Button>
            : <LinkButton className="road-gold" wide to={way.kind === 'review' ? reviewLink(way.idea) : practiceLink(road.lesson.subject_id, [way.idea])}>{say(way.kind === 'review' ? 'do.review' : 'do.practice')}</LinkButton>}
          <div className="road-ways">
            <Suspense fallback={null}><LabWay idea={station.title} /></Suspense>
            <LinkButton className="road-quiet" to={`/ask?q=${encodeURIComponent(station.title)}`} icon={<Icon name="ask" size={21} width={2.2} />}>{say('ask')}</LinkButton>
          </div>
        </>
      ) : null}
    </Dialog>
  );
}

/** How far a lesson has come, in one line. */
export function useProgress() {
  const say = useWords(roadWords);
  const { minutes, comma } = useI18n();
  return (lesson: Lesson) => {
    const total = lesson.concepts.length;
    const said = lesson.done === 0 ? say('ahead', { count: total, about: say('about', { time: minutes(lesson.minutes) }) }) : lesson.done === total ? say('whole', { count: total }) : say('done', { count: lesson.done, total });
    return lesson.parked > 0 ? `${said}${comma}${say('parked', { count: lesson.parked })}` : said;
  };
}
const signOf = (lesson: Lesson, stand: string) => (lesson.id === stand ? 'here' as const : lesson.status === 'completed' ? 'understood' as const : 'not-yet' as const);

interface Lessons { lessons: Lesson[]; /** Where the learner stands. */ stand: string; /** The one on the road. */ shown: string; onLesson: (id: string) => void }
interface Others { /** What else is studied here. */ others: { id: string; title: string }[]; onSubject: (id: string) => void }
/** All lessons of the subject, and the way to the others. */
export function LessonsSheet({ open, onClose, subject, lessons, stand, shown, onLesson, others, onSubject }: Lessons & Others & { open: boolean; onClose: () => void; subject: string }) {
  const say = useWords(roadWords);
  const progress = useProgress();
  const id = useId();
  return (
    <Dialog open={open} onClose={onClose} title={say('lessonsOf', { title: subject })} className="road-sheet">
      <ul className="grid gap-2.5">
        {lessons.map((l) => (
          <li key={l.id}><button type="button" className="road-row" data-here={l.id === stand || undefined} aria-current={l.id === shown || undefined} onClick={() => { onLesson(l.id); onClose(); }}>
            <Sign of={signOf(l, stand)} className="road-sign-row" /><span className="grid min-w-0 flex-1 text-start"><bdi className="road-title">{l.title}</bdi><span className="road-under">{progress(l)}</span></span><Icon name="next" size={20} width={2.6} />
          </button></li>
        ))}
      </ul>
      {others.length > 0 ? (
        <section className="mt-5 grid gap-2.5">
          <h3 id={id} className="road-why">{say('others')}</h3>
          <ul aria-labelledby={id} className="grid gap-2.5">
            {others.map((s) => <li key={s.id}><button type="button" className="road-row" onClick={() => { onSubject(s.id); onClose(); }}><Icon name="road" size={26} width={2.2} /><bdi className="road-title min-w-0 flex-1 text-start">{s.title}</bdi><Icon name="next" size={20} width={2.6} /></button></li>)}
          </ul>
        </section>
      ) : null}
      <Link className="road-row mt-2.5" to="/library"><Icon name="books" size={26} width={2.2} /><span className="road-title min-w-0 flex-1">{say('rest')}</span><Icon name="next" size={20} width={2.6} /></Link>
    </Dialog>
  );
}

/** Beside the road on a computer they are always in sight. */
export function LessonsBeside({ subject, lessons, stand, shown, onLesson }: Lessons & { subject: string }) {
  const say = useWords(roadWords);
  const { number } = useI18n();
  return (
    <nav aria-label={say('lessonsOf', { title: subject })} className="road-beside">
      <p className="road-why"><Named say={say} of="lessonsOf" title={subject} /></p>
      <ul className="grid gap-1.5">
        {lessons.map((l) => (
          <li key={l.id}><button type="button" className={cx('road-short')} aria-current={l.id === shown || undefined} onClick={() => onLesson(l.id)}>
            <Sign of={signOf(l, stand)} /><bdi className="road-title min-w-0 flex-1 text-start">{l.title}</bdi><span className="shrink-0">{say('of', { at: number(l.done), total: number(l.concepts.length) })}</span>
          </button></li>
        ))}
      </ul>
    </nav>
  );
}
