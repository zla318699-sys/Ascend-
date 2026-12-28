import { lazy, Suspense, useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/practice/links';
import type { Level } from '@/features/progress/progress';
import { Droop } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { EmptyState, Meter, Skeleton } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { Fold } from '@/ui/motion';
import { useWide } from '@/ui/use-wide';
import { WhenSeen } from '@/ui/when-seen';
import { Section } from '@/ui/text';
import { Tile } from '@/ui/tile';
import { StudyCalendar } from './calendar';
import { DayParts, useBestPart } from './hours';
import { Inside } from './inside';
import { Estimate, Next, Standing } from './standing';
import { byWeek } from './weeks';

type Insights = Schemas['InsightsOut'];
const MinutesChart = lazy(() => import('./charts').then((m) => ({ default: m.MinutesChart })));
const ForgettingChart = lazy(() => import('./charts').then((m) => ({ default: m.ForgettingChart })));
const AccuracyChart = lazy(() => import('./charts').then((m) => ({ default: m.AccuracyChart })));
const noon = (day: string) => `${day}T12:00`;

const AsTable = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => {
  const { t } = useI18n();
  return (
    <details>
      <summary className="tap inline-flex items-center text-small text-muted underline decoration-line-strong underline-offset-4">{t('insights.asTable')}</summary>
      <div className="max-h-80 overflow-y-auto">
        <table className="w-full text-small">
          <thead><tr>{head.map((h) => <th key={h} scope="col" className="py-2 text-start font-semibold">{h}</th>)}</tr></thead>
          <tbody>{rows.map((row, i) => <tr key={i} className="border-t border-line">{row.map((cell, n) => <td key={n} className="py-2 tabular-nums">{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
};

function Confusions({ data, own }: { data: Insights; own: boolean }) {
  const { comma, t } = useI18n();
  return (
    <Section title={t('insights.confusions')}>
      <ul className="rule">
        {data.confusions.map((c) => (
          <li key={`${c.concept.id}-${c.other.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="font-semibold"><bdi>{c.concept.title}</bdi> {t('insights.and')} <bdi>{c.other.title}</bdi></p><p className="text-small text-muted">{t('insights.confusion', { times: t('common.times', { count: c.times }) })}</p></div>
            {own ? <LinkButton look="quiet" to={practiceLink(data.subject.id, [c.concept.id, c.other.id])} aria-label={`${t('insights.confusionFix')}: ${c.concept.title}${comma}${c.other.title}`}>{t('insights.confusionFix')}</LinkButton> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}

const own2 = words({
  over: 'مع الوقت', calendar: 'أيام المذاكرة', forgetting: 'لو ما راجعتش', parts: 'إمتى بتجاوب صح؟', risk: 'احتمال نسيانه {value}', inDays: 'بعد كام يوم', recall: 'احتمال التذكر',
  goes: 'النهارده بتفتكر حوالي {now} من اللي ذاكرته. من غير مراجعة: {week} بعد أسبوع، و{two} بعد أسبوعين.', goesHint: 'ده تقدير من نفس الحسبة اللي بتحدد مواعيد مراجعتك.',
  fewReviews: 'راجعت {count} لحد دلوقتي. بعد ١٠ مراجعات في ميعادها نقدر نقول بتفتكر كام.', times: { zero: 'ولا بطاقة', one: 'بطاقة واحدة', two: 'بطاقتين', few: '{count} بطاقات', many: '{count} بطاقة', other: '{count} بطاقة' },
  onDays: { zero: 'ما ذاكرتش في آخر ١٢ أسبوع', one: 'ذاكرت يوم واحد في آخر ١٢ أسبوع', two: 'ذاكرت يومين في آخر ١٢ أسبوع', few: 'ذاكرت {count} أيام في آخر ١٢ أسبوع', many: 'ذاكرت {count} يوم في آخر ١٢ أسبوع', other: 'ذاكرت {count} يوم في آخر ١٢ أسبوع' }, inWeeks: '{time} في آخر ٤ أسابيع', afterWeek: '{value} بعد أسبوع', lastWeek: '{value} في آخر أسبوع', bestPart: 'أعلى نسبة: {part}', papers: { one: 'امتحان واحد', two: 'امتحانين', few: '{count} امتحانات', many: '{count} امتحان', other: '{count} امتحان' }, early: 'لسه بدري',
  empty: 'اتسلّم فاضي', answered: 'جاوبت {done} من {all}',
}, {
  over: 'Over time', calendar: 'Days of study', forgetting: 'If you did not review', parts: 'When do answers come out right?', risk: '{value} chance of being forgotten', inDays: 'Days from now', recall: 'Chance of remembering',
  goes: 'Today you remember about {now} of what you studied. Without a review: {week} after a week, and {two} after two weeks.', goesHint: 'An estimate, from the same curve that sets your review dates.',
  fewReviews: '{count} reviewed so far. After 10 reviews on their day we can say how much you remember.', times: { zero: 'No card', one: 'One card', other: '{count} cards' },
  onDays: { zero: 'No study in the last 12 weeks', one: 'One day of study in the last 12 weeks', other: '{count} days of study in the last 12 weeks' }, inWeeks: '{time} in the last 4 weeks', afterWeek: '{value} after a week', lastWeek: '{value} in the last week', bestPart: 'Highest: {part}', papers: { one: 'One exam', other: '{count} exams' }, early: 'Too early to say',
  empty: 'Handed in empty', answered: '{done} of {all} answered',
});
/** Under this many reviews a share of them says more about luck than about memory. */
const REVIEWS = 10;

/** A part with a name, so that it can be gone to by it. */
function Part({ title, hint, action, children }: { title: string; hint?: ReactNode; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return <Tile role="region" aria-labelledby={id} className="grid content-start gap-4 p-5 @3xl/page:p-6"><header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1"><div className="grid gap-0.5"><h2 id={id} className="text-lead font-semibold">{title}</h2>{hint ? <p className="text-small text-muted">{hint}</p> : null}</div>{action}</header>{children}</Tile>;
}

/** Two columns that end at about the same height: each part goes under the shorter one. */
function sides<T extends { tall: number }>(parts: T[]): [T[], T[]] {
  const found: [T[], T[]] = [[], []];
  const height = [0, 0];
  for (const p of parts) { const to = height[1]! < height[0]! ? 1 : 0; found[to].push(p); height[to]! += p.tall; }
  return found;
}

/** One line of the record: its name and its one fact. The drawing behind it opens when it is asked for. */
function Line({ title, fact, children }: { title: string; fact: ReactNode; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby={id}>
      <h3 className="text-base font-normal"><button type="button" aria-expanded={open} aria-controls={`${id}-in`} onClick={() => setOpen(!open)} className="grid min-h-15 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2.5 text-start transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4"><span><span id={id} className="font-semibold">{title}</span><span className="block text-small text-muted">{fact}</span></span><ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm)', open && 'rotate-180')} /></button></h3>
      <Fold id={`${id}-in`} open={open}>{open ? <div className="grid gap-4 px-4 pt-1 pb-5">{children}</div> : null}</Fold>
    </section>
  );
}

/** Where the learner stands in one subject. A teacher sees the same facts without the actions. */
export function InsightsView({ data, own }: { data: Insights; own: boolean }) {
  const { comma, t, tx, number, percent, date, minutes } = useI18n();
  const say = useWords(own2);
  const bestPart = useBestPart();
  const wide = useWide();
  const [only, setOnly] = useState<Level | null>(null);
  const [idea, setIdea] = useState<string | null>(null);
  const inside = useId();
  const seen = data.leaves.filter((l) => l.answers > 0);
  if (seen.length === 0) return <Tile><EmptyState drawing={<Sketch name="plot" show />} title={t('insights.none')} hint={own ? t('insights.noneHint') : undefined} action={own ? <LinkButton to={`/library/${data.subject.id}/lessons`}>{t('advice.exam_gap.action')}</LinkButton> : null} /></Tile>;
  const fading = seen.filter((l) => l.risk > 0.3).sort((a, b) => b.risk - a.risk).slice(0, 5);
  const mistakes = data.errors.filter((e) => e.count > 0).sort((a, b) => b.count - a.count);
  const most = Math.max(1, ...mistakes.map((e) => e.count));
  const weeks = byWeek(data.days);
  const answered = weeks.filter((w) => w.ratio !== null);
  const total = data.days.reduce((sum, d) => sum + d.minutes, 0);
  const at = (days: number) => percent(data.forgetting.find((p) => p.in_days === days)?.recall ?? 0);
  const chart = (node: ReactNode) => <WhenSeen placeholder={<Skeleton className="h-52" />}><Suspense fallback={<Skeleton className="h-52" />}>{node}</Suspense></WhenSeen>;
  const down = () => document.getElementById(inside)?.scrollIntoView({ block: 'start' });
  const pick = (level: Level) => { setOnly(only === level ? null : level); setIdea(null); down(); };
  const beside = [data.confusions, fading, mistakes].some((x) => x.length > 0);
  const enough = data.retention && data.retention.reviews >= REVIEWS;
  const record: { title: string; fact: ReactNode; tall: number; body: ReactNode }[] = [
    { title: say('calendar'), tall: 3.3, fact: say('onDays', { count: data.calendar.filter((d) => d.minutes > 0).length }), body: <StudyCalendar days={data.calendar} label={say('calendar')} /> },
    { title: t('insights.time'), tall: 2.3, fact: total > 0 ? say('inWeeks', { time: minutes(total) }) : t('insights.timeNone'), body: <>
      {total > 0 ? chart(<MinutesChart days={data.days} title={t('insights.timeHint')} />) : null}
      <AsTable head={[t('insights.day'), t('insights.minutes'), t('insights.answers')]} rows={[...data.days].reverse().filter((d) => d.minutes > 0 || d.answers > 0).map((d) => [date(noon(d.day)), number(d.minutes), number(d.answers)])} />
    </> },
    { title: say('forgetting'), tall: 2.7, fact: say('afterWeek', { value: at(7) }), body: <>
      <p data-testid="goes" className="measure">{say('goes', { now: at(0), week: at(7), two: at(14) })} <span className="text-small text-muted">{say('goesHint')}</span></p>
      {chart(<ForgettingChart points={data.forgetting} title={say('goesHint')} />)}
      <AsTable head={[say('inDays'), say('recall')]} rows={data.forgetting.map((p) => [number(p.in_days), percent(p.recall)])} />
    </> },
    ...(answered.length > 1 ? [{ title: t('insights.accuracy'), tall: 2.5, fact: say('lastWeek', { value: percent(answered.at(-1)!.ratio!) }), body: <>
      <p className="text-small text-muted">{t('insights.accuracyHint')}</p>
      {chart(<AccuracyChart weeks={weeks} title={t('insights.accuracyHint')} />)}
      <AsTable head={[t('insights.week'), t('insights.accuracy'), t('insights.answers')]} rows={[...weeks].reverse().map((w) => [date(noon(w.from), { day: 'numeric', month: 'long' }), w.ratio === null ? '' : percent(w.ratio), number(w.answers)])} />
    </> }] : []),
    ...(data.retention ? [{ title: t('insights.retention'), tall: 0.9, fact: enough ? t('insights.retentionValue', { value: percent(data.retention.rate) }) : say('early'), body: enough ? <div className="grid gap-2"><p className="text-small text-muted">{t('insights.retentionBasis', { count: data.retention.reviews })}</p><Meter value={data.retention.rate} label={t('insights.retention')} /></div> : <p className="text-small text-muted">{say('fewReviews', { count: say('times', { count: data.retention.reviews }) })}</p> }] : []),
    { title: say('parts'), tall: 2, fact: bestPart(data.hours, (part) => say('bestPart', { part })) ?? say('early'), body: <DayParts hours={data.hours} /> },
    ...(data.exams.length > 0 ? [{ title: t('insights.exams'), tall: 0.7 + data.exams.length * 0.5, fact: say('papers', { count: data.exams.length }), body: (
      <ul className="rule">{data.exams.map((e) => <li key={e.at} className="grid gap-2 py-3"><div className="flex items-baseline justify-between gap-3"><bdi>{e.title || t('exam.title')}</bdi><span className="text-small text-muted">{date(e.at, { day: 'numeric', month: 'short' })}{e.answered > 0 ? <>{comma}<strong className="text-ink">{percent(e.ratio)}</strong></> : null}</span></div>{e.answered > 0 ? <Meter value={e.ratio} label={`${e.title}: ${percent(e.ratio)}`} /> : null}<p className="text-small text-muted">{e.answered > 0 ? say('answered', { done: number(e.answered), all: number(e.questions) }) : say('empty')}</p></li>)}</ul>
    ) }] : []),
  ];
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <div className="grid grid-cols-1 gap-(--gap) @4xl/page:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Standing data={data} own={own} only={only} onOnly={pick} onIdea={(concept) => { setOnly(null); setIdea(concept); down(); }} className={own ? '@4xl/page:row-span-2' : undefined} />
        {own ? <Next data={data} /> : null}
        <Estimate data={data} own={own} />
      </div>
      <div id={inside} className={beside ? 'grid scroll-mt-4 grid-cols-1 items-start gap-(--gap) @4xl/page:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : 'scroll-mt-4'}>
        <Inside key={data.subject.id} data={data} own={own} only={only} onOnly={setOnly} idea={idea} onIdea={setIdea} />
        {beside ? (
          <div className="grid grid-cols-1 gap-(--gap)">
            {data.confusions.length > 0 ? <Tile className="grid p-5 @3xl/page:p-6"><Confusions data={data} own={own} /></Tile> : null}
            {fading.length > 0 ? <Part title={t('insights.fading')} action={own ? <LinkButton look="quiet" to="/review">{t('nav.review')}</LinkButton> : null}><ul className="grid gap-1">{fading.map((l) => <li key={l.concept_id} className="flex items-center gap-3"><Droop risk={l.risk} /><span className="min-w-0"><bdi className="block truncate font-semibold">{l.title}</bdi><span className="text-small text-muted">{say('risk', { value: percent(l.risk) })}</span></span></li>)}</ul></Part> : null}
            {mistakes.length > 0 ? (
              <Part title={t(own ? 'insights.errors' : 'insights.errorsOther')} action={own ? <LinkButton look="quiet" to={`/mistakes?subject=${data.subject.id}`}>{t('mistakes.title')}</LinkButton> : null}>
                <ul className="grid gap-3">
                  {mistakes.map((e) => <li key={e.kind} className="grid grid-cols-[minmax(0,8.5rem)_minmax(1rem,1fr)_minmax(auto,2.5rem)] items-center gap-3 text-small tiny:grid-cols-[minmax(0,1fr)_auto] tiny:gap-y-1"><span className="tiny:col-span-full">{tx('mistake', e.kind)}</span><span aria-hidden className="h-3"><span className="measured block h-full rounded-e-[4px] bg-chart-1" style={{ width: `${(e.count / most) * 100}%` }} /></span><strong className="text-end">{number(e.count)}</strong></li>)}
                </ul>
              </Part>
            ) : null}
          </div>
        ) : null}
      </div>
      <h2 className="px-1 pt-2 text-heading">{say('over')}</h2>
      {wide ? (
        <div className="grid items-start gap-(--gap) @4xl/page:grid-cols-2">
          {sides(record).map((side, n) => <div key={n} className="grid grid-cols-1 gap-(--gap)">{side.map((x) => <Part key={x.title} title={x.title} hint={x.fact}>{x.body}</Part>)}</div>)}
        </div>
      ) : <Tile className="rule overflow-clip">{record.map((x) => <Line key={x.title} title={x.title} fact={x.fact}>{x.body}</Line>)}</Tile>}
    </div>
  );
}
