import { useQuery } from '@tanstack/react-query';
import { CalendarPlus, ChevronDown, FileText } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';

import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/practice/links';
import { RangeBar } from '@/features/insights/range';
import { useSource } from '@/features/library/use-source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { ErrorState, LoadingBlock, Meter } from '@/ui/feedback';
import { Fold } from '@/ui/fold';
import { Count } from '@/ui/motion';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { Tile, TileHead } from '@/ui/tile';

export type Readiness = Schemas['ReadinessOut'];
type Topic = Schemas['ReadinessTopic'];

const answers = { one: 'إجابة واحدة', two: 'إجابتين', few: '{count} إجابات', many: '{count} إجابة', other: '{count} إجابة' };
const own = words({
  real: 'الامتحان الحقيقي', noDate: 'من غير ميعاد', noDateHint: 'حط ميعاده، والخطة هتتوزّع على الأيام اللي قبله.', addDate: 'ضيف ميعاد الامتحان', inPlan: 'شوفه في الخطة',
  ready: 'استعدادك', now: 'لو دخلته النهارده', none: 'لسه محتاج بيانات', soFar: 'جاوبت {done} من {all}', need: 'بعد {all} إجابات في المادة نقدر نقول مدى متوقع. قبل كده أي رقم يبقى تخمين.',
  basis: 'تقدير من {answers} على {covered} من المقرر. ده مش درجة مضمونة.', answers, first: 'اتدرّب على الأهم', try: 'جرّب امتحان', last: 'آخر امتحان تدريب: {value}',
  weights: 'المقرر بالأوزان', fromExams: 'الوزن محسوب من الامتحانات اللي رفعتها.', fromImportance: 'الوزن من مكان الموضوع في الدروس، لحد ما ترفع امتحانات سابقة.', weight: 'وزنه {value}', mastery: 'إتقانك {value}', unseen: 'لسه ما ذاكرتوش',
  restsOn: 'إتقانك {value}، محسوب من {answers}.', restsOnNone: 'لسه ما جاوبتش عليه، فمفيش رقم.', asked: { one: 'جه مرة واحدة في امتحاناتك:', two: 'جه مرتين في امتحاناتك:', few: 'جه {count} مرات في امتحاناتك:', many: 'جه {count} مرة في امتحاناتك:', other: 'جه {count} مرة في امتحاناتك:' }, askedNone: 'ما جاش في الامتحانات اللي رفعتها.', paper: '{title}، صفحة {page}، سؤال {number}', practise: 'اتدرّب عليه', place: 'مكانه في الخريطة',
  more: { one: 'وكمان مفهوم واحد وزنه أقل', two: 'وكمان مفهومين وزنهم أقل', few: 'وكمان {count} مفاهيم وزنها أقل', many: 'وكمان {count} مفهوم وزنهم أقل', other: 'وكمان {count} مفهوم وزنهم أقل' }, other: 'باقي موادك',
}, {
  real: 'The real exam', noDate: 'No date yet', noDateHint: 'Give it a date, and the plan will spread the work over the days before it.', addDate: 'Add the exam date', inPlan: 'See it in the plan',
  ready: 'How ready you are', now: 'If you sat it today', none: 'Not enough answers yet', soFar: '{done} of {all} answered', need: 'After {all} answers in this subject we can tell a likely range. Before that any number would be a guess.',
  basis: 'An estimate from {answers} over {covered} of the course. It is not a promised mark.', answers: { one: '1 answer', other: '{count} answers' }, first: 'Practise what matters most', try: 'Try an exam', last: 'Last practice exam: {value}',
  weights: 'The course by weight', fromExams: 'The weights come from the exams you added.', fromImportance: 'The weights come from the place of each topic in the lessons, until you add past exams.', weight: 'weight {value}', mastery: 'your mastery {value}', unseen: 'not studied yet',
  restsOn: 'Your mastery is {value}, worked out from {answers}.', restsOnNone: 'You have not answered on it yet, so there is no number.', asked: { one: 'Asked once in your exams:', other: 'Asked {count} times in your exams:' }, askedNone: 'It did not come up in the exams you added.', paper: '{title}, page {page}, question {number}', practise: 'Practise it', place: 'Its place on the map',
  more: { one: 'And one topic that weighs less', other: 'And {count} topics that weigh less' }, other: 'Your other subjects',
});

const Bar = ({ value, tone }: { value: number; tone: string }) => <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-line-strong/45"><span className={cx('measured block h-full rounded-full', tone)} style={{ width: `${Math.max(2, Math.round(value * 100))}%` }} /></span>;

/** What the number of a topic rests on: the learner's own answers, and the questions of real papers, each with its page. */
function Evidence({ topic: x, subject, fromExams }: { topic: Topic; subject: string; fromExams: boolean }) {
  const say = useWords(own);
  const { percent, number } = useI18n();
  const source = useSource();
  const patterns = useQuery({ queryKey: ['subjects', subject, 'patterns'], queryFn: () => api.get<Schemas['ExamPatternsOut']>(`/subjects/${subject}/exam-patterns`), enabled: x.asked > 0 });
  const found = patterns.data?.topics.find((t) => t.concept_id === x.concept_id)?.evidence ?? [];
  return (
    <div className="grid gap-2 px-4 pt-1 pb-4 text-small @3xl/page:px-5">
      <p>{x.seen ? say('restsOn', { value: percent(x.mastery), answers: say('answers', { count: x.answers }) }) : say('restsOnNone')}</p>
      {x.asked > 0 ? <><p>{say('asked', { count: x.asked })}</p>{patterns.isPending ? <LoadingBlock lines={1} /> : <ul className="grid">{found.slice(0, 5).map((e) => <li key={`${e.document_id}-${e.page}-${e.number}`}><button type="button" onClick={() => source.open(e.document_id, e.page, e.text)} className="tap inline-flex items-center gap-2 text-start font-semibold hover:underline"><FileText size={16} aria-hidden className="shrink-0 text-icon" /><bdi>{say('paper', { title: e.document_title, page: number(e.page), number: number(e.number) })}</bdi></button></li>)}</ul>}</>
        : fromExams ? <p className="text-muted">{say('askedNone')}</p> : null}
      <p className="flex flex-wrap gap-2 pt-1"><LinkButton look="quiet" className="text-small" to={practiceLink(subject, [x.concept_id])}>{say('practise')}</LinkButton><LinkButton look="plain" className="text-small" to={`/library/${subject}/map?concept=${x.concept_id}`}>{say('place')}</LinkButton></p>
    </div>
  );
}

function Topics({ r }: { r: Readiness }) {
  const say = useWords(own);
  const { percent, comma } = useI18n();
  const id = useId();
  const [open, setOpen] = useState<string | null>(null);
  const top = r.topics[0]?.weight ?? 1;
  return (
    <Tile className="overflow-clip">
      <div className="grid gap-0.5 px-4 pt-4 pb-2 @3xl/page:px-5"><TileHead title={say('weights')} /><p className="text-small text-muted">{say(r.basis === 'past_exams' ? 'fromExams' : 'fromImportance')}</p></div>
      <ol aria-label={say('weights')} className="rule">
        {r.topics.map((x) => {
          const here = open === x.concept_id;
          return (
            <li key={x.concept_id}>
              <button type="button" aria-expanded={here} aria-controls={`${id}-${x.concept_id}`} onClick={() => setOpen(here ? null : x.concept_id)} className="grid min-h-13 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2 text-start transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @3xl/page:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] @3xl/page:px-5">
                <bdi className="font-semibold">{x.title}</bdi>
                <span className="grid gap-1 text-small text-muted @max-3xl/page:hidden"><span>{say('weight', { value: percent(x.weight) })}</span><Bar value={x.weight / top} tone="bg-icon-muted" /></span>
                <span className="grid gap-1 text-small @max-3xl/page:hidden"><span className={cx(!x.seen && 'text-muted')}>{x.seen ? say('mastery', { value: percent(x.mastery) }) : say('unseen')}</span>{x.seen ? <Bar value={x.mastery} tone={x.mastery < 0.5 ? 'bg-warning' : 'bg-primary'} /> : null}</span>
                <ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm) @max-3xl/page:row-span-2', here && 'rotate-180')} />
                <span className="text-small text-muted @3xl/page:hidden">{say('weight', { value: percent(x.weight) })}{comma}{x.seen ? say('mastery', { value: percent(x.mastery) }) : say('unseen')}</span>
              </button>
              <Fold id={`${id}-${x.concept_id}`} open={here}><div role="group" aria-label={x.title}>{here ? <Evidence topic={x} subject={r.subject.id} fromExams={r.basis === 'past_exams'} /> : null}</div></Fold>
            </li>
          );
        })}
      </ol>
      {r.concepts > r.topics.length ? <p className="border-t border-line px-4 py-3 text-small text-muted @3xl/page:px-5">{say('more', { count: r.concepts - r.topics.length })}</p> : null}
    </Tile>
  );
}

/** The date is a fact that the learner gave. It has nothing to do with how ready anyone is. */
function Real({ r, onDate }: { r: Readiness; onDate: () => void }) {
  const say = useWords(own);
  const { t, number, date } = useI18n();
  return (
    <Tile tone="velvet" petal aria-label={say('real')} role="region" className="grid grid-cols-[minmax(0,1fr)_auto] content-between gap-4 p-5 @3xl/page:p-6">
      <div className="grid content-start gap-1"><p className="text-small text-muted">{say('real')}</p>
        {r.exam ? <><h2 className="font-title text-heading"><bdi>{r.exam.title}</bdi></h2><p className="text-small text-muted">{date(`${r.exam.day}T12:00`)}</p></> : <><h2 className="font-title text-heading">{say('noDate')}</h2><p className="text-small text-muted">{say('noDateHint')}</p></>}</div>
      <Thing name={thingFor(r.subject.title)} sizes="6rem" className="w-20 self-start tiny:hidden @3xl/page:w-24" />
      <div className="col-span-2 flex flex-wrap items-end justify-between gap-3">
        {r.exam ? (r.exam.days_left === 0 ? <strong className="font-title text-title">{t('home.examToday')}</strong> : <span className="flex items-baseline gap-2"><strong className="font-title text-hero leading-none"><Count to={r.exam.days_left} format={(n) => number(Math.round(n))} /></strong><span>{t('home.days', { count: r.exam.days_left })}</span></span>) : null}
        {r.exam ? <LinkButton look="plain" to="/plan">{say('inPlan')}</LinkButton> : <Button icon={<CalendarPlus size={18} aria-hidden />} onClick={onDate}>{say('addDate')}</Button>}
      </div>
    </Tile>
  );
}

function Ready({ r, onTry }: { r: Readiness; onTry: () => void }) {
  const say = useWords(own);
  const { t, percent, number } = useI18n();
  const heavy = [...r.topics].sort((a, b) => b.weight * (1 - b.mastery) - a.weight * (1 - a.mastery)).slice(0, 3);
  const all = r.answers + r.answers_needed;
  return (
    <Tile aria-label={say('ready')} role="region" className="grid content-between gap-4 p-5 @3xl/page:p-6">
      <div className="grid gap-2">
        <TileHead title={say('ready')} action={r.last_ratio === null ? null : <span className="text-small text-muted">{say('last', { value: percent(r.last_ratio!) })}</span>} />
        {r.estimate ? <>
          <p className="text-small text-muted">{say('now')}</p>
          <p className="font-title text-title [text-wrap:balance]">{t('insights.range', { low: percent(r.estimate.low), high: percent(r.estimate.high) })}</p>
          <RangeBar low={r.estimate.low} high={r.estimate.high} mean={r.estimate.mean} />
          <p className="text-small text-muted">{say('basis', { answers: say('answers', { count: r.answers }), covered: percent(r.covered) })}</p>
        </> : <>
          <p className="font-title text-heading">{say('none')}</p>
          <Meter value={r.answers / all} label={say('soFar', { done: number(r.answers), all: number(all) })} />
          <p className="text-small"><strong>{say('soFar', { done: number(r.answers), all: number(all) })}.</strong> <span className="text-muted">{say('need', { all: number(all) })}</span></p>
        </>}
      </div>
      <div className="flex flex-wrap items-center gap-2"><LinkButton to={practiceLink(r.subject.id, heavy.map((x) => x.concept_id))}>{say('first')}</LinkButton><Button look="plain" onClick={onTry}>{say('try')}</Button></div>
    </Tile>
  );
}

export const useReadiness = () => useQuery({ queryKey: keys.readiness, queryFn: () => api.get<Readiness[]>('/readiness') });

/** Two things that are easily taken for one: when the exam is, and how ready someone probably is for it. What comes between is given by whoever shows them. */
export function ReadinessCentre({ waiting, first, onDate, onTry, children }: { waiting: boolean; first: string | null; onDate: (subject: string) => void; onTry: (subject: string) => void; children?: ReactNode }) {
  const say = useWords(own);
  const { comma, t, percent, number } = useI18n();
  const all = useReadiness();
  const [open, setOpen] = useState(first);
  if (all.isPending || waiting) return <LoadingBlock lines={6} />;
  if (all.isError) return <ErrorState error={all.error} onRetry={() => void all.refetch()} />;
  const main = all.data.find((r) => r.subject.id === open) ?? all.data[0];
  if (!main) return <>{children}</>;
  const rest = all.data.filter((r) => r !== main);
  return (
    <>
      <h2 className="px-1 text-heading"><bdi>{main.subject.title}</bdi></h2>
      <div className="grid grid-cols-1 items-stretch gap-(--gap) @3xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]"><Real r={main} onDate={() => onDate(main.subject.id)} /><Ready r={main} onTry={() => onTry(main.subject.id)} /></div>
      {children}
      <Topics key={main.subject.id} r={main} />
      {rest.length > 0 ? (
        <section className="grid grid-cols-1 gap-3"><h2 className="px-1 text-heading">{say('other')}</h2>
          <ul aria-label={say('other')} className="rule tile ink-room overflow-clip">
            {rest.map((r) => (
              <li key={r.subject.id}><button type="button" onClick={() => { setOpen(r.subject.id); window.scrollTo({ top: 0 }); }} className="grid w-full grid-cols-[2.75rem_minmax(0,1fr)] tiny:grid-cols-1 items-center gap-x-3.5 gap-y-1 px-4 py-2.5 text-start transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @3xl/page:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,16rem)] @3xl/page:px-5">
                <Thing name={thingFor(r.subject.title)} sizes="3rem" className="w-full tiny:hidden" />
                <span className="min-w-0"><bdi className="font-semibold">{r.subject.title}</bdi><span className="block text-small text-muted">{r.exam ? <><bdi>{r.exam.title}</bdi>{comma}{r.exam.days_left === 0 ? t('home.examToday') : `${number(r.exam.days_left)} ${t('home.days', { count: r.exam.days_left })}`}</> : say('noDate')}</span></span>
                <span className="col-start-2 text-small tiny:col-start-1 @3xl/page:col-start-3">{r.estimate ? <><RangeBar thin low={r.estimate.low} high={r.estimate.high} mean={r.estimate.mean} /><span aria-hidden className="mt-1 block">{t('insights.range', { low: percent(r.estimate.low), high: percent(r.estimate.high) })}</span></> : <span className="text-muted">{say('none')}{comma}{say('soFar', { done: number(r.answers), all: number(r.answers + r.answers_needed) })}</span>}</span>
              </button></li>
            ))}
          </ul></section>
      ) : null}
    </>
  );
}

