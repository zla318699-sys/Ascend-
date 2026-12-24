import { useQuery } from '@tanstack/react-query';
import { CalendarPlus } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/advice/advice';
import { RangeBar } from '@/features/insights/range';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { ErrorState, Skeleton } from '@/ui/feedback';
import { Count } from '@/ui/motion';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { Tile, TileHead } from '@/ui/tile';

export type Readiness = Schemas['ReadinessOut'];
type Topic = Schemas['ReadinessTopic'];

const own = words({
  title: 'جاهز للامتحان؟', now: 'لو دخلته النهارده', none: 'لسه بدري على التقدير',
  need: { one: 'جاوب سؤال كمان ونقول لك المدى المتوقع.', two: 'جاوب سؤالين كمان ونقول لك المدى المتوقع.', few: 'جاوب {count} أسئلة كمان ونقول لك المدى المتوقع.', many: 'جاوب {count} سؤال كمان ونقول لك المدى المتوقع.', other: 'جاوب {count} سؤال كمان ونقول لك المدى المتوقع.' },
  estimate: { one: 'تقدير من إجابة واحدة، ومش درجة مضمونة.', two: 'تقدير من إجابتين، ومش درجة مضمونة.', few: 'تقدير من {count} إجابات، ومش درجة مضمونة.', many: 'تقدير من {count} إجابة، ومش درجة مضمونة.', other: 'تقدير من {count} إجابة، ومش درجة مضمونة.' },
  covered: 'مرّيت على {value} من المقرر', weights: 'المقرر بالأوزان', weightsHint: 'كل صف ارتفاعه وزن الموضوع، واللي اتلوّن منه هو إتقانك.', fromExams: 'الوزن من الامتحانات اللي عندك.', fromImportance: 'الوزن من مكان الموضوع في الدروس، لحد ما تضيف امتحانات سابقة.',
  topic: '{title}: وزنه {weight}، وإتقانك {mastery}', unseen: '{title}: وزنه {weight}، ولسه ما ذاكرتوش', first: 'ابدأ بالأتقل', noDate: 'من غير ميعاد', addDate: 'ضيف ميعاد الامتحان', other: 'باقي موادك', more: { one: 'وكمان مفهوم واحد وزنه أقل', two: 'وكمان مفهومين وزنهم أقل', few: 'وكمان {count} مفاهيم وزنها أقل', many: 'وكمان {count} مفهوم وزنهم أقل', other: 'وكمان {count} مفهوم وزنهم أقل' },
  papers: { zero: 'ما جرّبتش امتحان لسه', one: 'جرّبت امتحان واحد', two: 'جرّبت امتحانين', few: 'جرّبت {count} امتحانات', many: 'جرّبت {count} امتحان', other: 'جرّبت {count} امتحان' }, last: 'آخر نتيجة {value}', try: 'جرّب امتحان', gaps: 'لسه ما ذاكرتوش', see: 'شوف استعدادك',
}, {
  title: 'Ready for the exam?', now: 'If you sat it today', none: 'Too early for an estimate',
  need: { one: 'Answer one more question and we can tell you the likely range.', other: 'Answer {count} more questions and we can tell you the likely range.' },
  estimate: { one: 'An estimate from one answer, not a promised mark.', other: 'An estimate from {count} answers, not a promised mark.' },
  covered: 'You have covered {value} of the course', weights: 'The course by weight', weightsHint: 'The height of a row is the weight of its topic. The coloured part is your mastery.', fromExams: 'The weights come from the exams you added.', fromImportance: 'The weights come from the place of each topic in the lessons, until you add past exams.',
  topic: '{title}: weight {weight}, your mastery {mastery}', unseen: '{title}: weight {weight}, not studied yet', first: 'Start with the heaviest', noDate: 'No date yet', addDate: 'Add the exam date', other: 'Your other subjects', more: { one: 'And one topic that weighs less', other: 'And {count} topics that weigh less' },
  papers: { zero: 'No practice exam yet', one: 'One practice exam taken', other: '{count} practice exams taken' }, last: 'Last result {value}', try: 'Try an exam', gaps: 'Not studied yet', see: 'See how ready you are',
});

/** The course as a wall of rows: as tall as each topic weighs, as wide as it is known. What is filled is what an exam would find. */
function Weights({ topics }: { topics: Topic[] }) {
  const t = useWords(own);
  const { percent } = useI18n();
  const top = topics[0]?.weight ?? 1;
  return (
    <ol className="grid gap-1">
      {topics.map((x, i) => (
        <li key={x.concept_id} className="well relative flex items-center overflow-hidden rounded-[0.6rem] px-3" style={{ minHeight: `${(2.1 + (x.weight / top) * 1.7).toFixed(2)}rem` }}>
          <span aria-hidden className={cx('grow-in absolute inset-y-0 start-0', x.mastery < 0.5 ? 'bg-warning-soft' : 'bg-primary-soft')} style={{ width: `${(x.mastery * 100).toFixed(0)}%`, '--i': i } as CSSProperties} />
          <span className="sr-only">{t(x.seen ? 'topic' : 'unseen', { title: x.title, weight: percent(x.weight), mastery: percent(x.mastery) })}</span>
          <span aria-hidden className="relative flex w-full items-center justify-between gap-3 text-small"><bdi className="truncate font-semibold">{x.title}</bdi><span className={cx('shrink-0 tabular-nums', !x.seen && 'text-muted')}>{x.seen ? percent(x.mastery) : t('gaps')}</span></span>
        </li>
      ))}
    </ol>
  );
}

function Days({ exam }: { exam: NonNullable<Readiness['exam']> }) {
  const { t, number } = useI18n();
  return exam.days_left === 0 ? <strong className="font-title text-heading">{t('home.examToday')}</strong> : <span className="flex items-baseline gap-2"><strong className="font-title text-hero leading-none"><Count to={exam.days_left} format={(n) => number(Math.round(n))} /></strong><span className="text-small">{t('home.days', { count: exam.days_left })}</span></span>;
}

function Main({ r, onDate, onTry }: { r: Readiness; onDate: (subject: string) => void; onTry: (subject: string) => void }) {
  const t = useWords(own);
  const { comma, t: say, percent } = useI18n();
  const heavy = [...r.topics].sort((a, b) => b.weight * (1 - b.mastery) - a.weight * (1 - a.mastery)).slice(0, 3);
  return (
    <div className="bento @4xl/page:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Tile tone="velvet" petal className="grid content-between gap-6 p-6 @3xl/page:p-8">
        <header className="flex items-start justify-between gap-4 pe-10">
          <div className="grid gap-1"><h2 className="text-lead"><bdi>{r.exam?.title ?? r.subject.title}</bdi></h2>{r.exam ? <Days exam={r.exam} /> : <p className="text-small text-muted">{t('noDate')}</p>}</div>
          <Thing name={thingFor(r.subject.title)} sizes="7rem" className="w-24 @3xl/page:w-28" />
        </header>
        {r.estimate ? (
          <div className="grid gap-3">
            <p className="text-small text-muted">{t('now')}</p>
            <p className="font-title text-title [text-wrap:balance]">{say('insights.range', { low: percent(r.estimate.low), high: percent(r.estimate.high) })}</p>
            <RangeBar low={r.estimate.low} high={r.estimate.high} mean={r.estimate.mean} className="[--range:var(--accent)]" />
            <p className="text-small text-muted">{t('estimate', { count: r.estimate.answers })}</p>
          </div>
        ) : <div className="grid gap-1.5"><p className="font-title text-title">{t('none')}</p><p className="text-muted">{t('need', { count: r.answers_needed })}</p></div>}
        <footer className="flex flex-wrap items-center gap-2.5">
          <LinkButton to={practiceLink(r.subject.id, heavy.map((x) => x.concept_id))}>{t('first')}</LinkButton>
          {r.exam ? <Button look="plain" onClick={() => onTry(r.subject.id)}>{t('try')}</Button> : <Button look="plain" icon={<CalendarPlus size={18} aria-hidden />} onClick={() => onDate(r.subject.id)}>{t('addDate')}</Button>}
        </footer>
      </Tile>
      <Tile className="grid content-start gap-3 p-5 @3xl/page:p-6">
        <TileHead title={t('weights')} action={<span className="text-small text-muted">{t('covered', { value: percent(r.covered) })}</span>} />
        <Weights topics={r.topics} />
        {r.concepts > r.topics.length ? <p className="text-small font-semibold">{t('more', { count: r.concepts - r.topics.length })}</p> : null}
        <p className="text-small text-muted">{t('weightsHint')} {t(r.basis === 'past_exams' ? 'fromExams' : 'fromImportance')}</p>
        <p className="text-small text-muted">{t('papers', { count: r.papers })}{r.last_ratio === null ? '' : `${comma}${t('last', { value: percent(r.last_ratio!) })}`}</p>
      </Tile>
    </div>
  );
}

export const useReadiness = () => useQuery({ queryKey: keys.readiness, queryFn: () => api.get<Readiness[]>('/readiness') });

/** How ready someone is, subject by subject. The one that comes first is open, the others are one press away. */
export function ReadinessCentre({ first, onDate, onTry }: { first: string | null; onDate: (subject: string) => void; onTry: (subject: string) => void }) {
  const t = useWords(own);
  const { comma, t: say, percent, number } = useI18n();
  const all = useReadiness();
  const [open, setOpen] = useState(first);
  if (all.isPending) return <Skeleton className="h-80 rounded-tile" />;
  if (all.isError) return <ErrorState error={all.error} onRetry={() => void all.refetch()} />;
  const main = all.data.find((r) => r.subject.id === open) ?? all.data[0];
  if (!main) return null;
  const rest = all.data.filter((r) => r !== main);
  return (
    <section aria-label={t('title')} className="grid grid-cols-1 gap-(--gap)">
      <h2 className="sr-only">{t('title')}</h2>
      <Main key={main.subject.id} r={main} onDate={onDate} onTry={onTry} />
      {rest.length > 0 ? (
        <ul aria-label={t('other')} className="bento @2xl/page:grid-cols-2 @5xl/page:grid-cols-3">
          {rest.map((r) => (
            <li key={r.subject.id}>
              <button type="button" onClick={() => setOpen(r.subject.id)} className="tile tile-press ink-room grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 p-4 text-start">
                <span className="grid min-w-0"><bdi className="truncate font-title text-lead">{r.subject.title}</bdi><span className="truncate text-small text-muted">{r.exam ? <><bdi>{r.exam.title}</bdi>{comma}{r.exam.days_left === 0 ? say('home.examToday') : `${number(r.exam.days_left)} ${say('home.days', { count: r.exam.days_left })}`}</> : t('noDate')}</span></span>
                <Thing name={thingFor(r.subject.title)} sizes="4rem" className="w-14" />
                <span className="col-span-2 grid gap-1.5 text-small">
                  {r.estimate ? <><RangeBar thin low={r.estimate.low} high={r.estimate.high} mean={r.estimate.mean} /><span aria-hidden>{say('insights.range', { low: percent(r.estimate.low), high: percent(r.estimate.high) })}</span></> : <span className="text-muted">{t('need', { count: r.answers_needed })}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
