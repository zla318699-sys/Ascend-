import { lazy, Suspense, type ReactNode } from 'react';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/advice/advice';
import { LeafRow, levelTone, type Leaf } from '@/features/progress/progress';
import { Droop } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { toConcepts } from '@/plant/from-api';
import { PlantWindow } from '@/plant/plant';
import { LinkButton } from '@/ui/button';
import { Chip, EmptyState, Meter, Skeleton } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { WhenSeen } from '@/ui/when-seen';
import { Section } from '@/ui/text';
import { Tile, TileHead } from '@/ui/tile';
import { cx } from '@/ui/cx';
import { StudyCalendar } from './calendar';
import { DayParts } from './hours';
import { RangeBar } from './range';
import { byWeek } from './weeks';

type Insights = Schemas['InsightsOut'];
const MinutesChart = lazy(() => import('./charts').then((m) => ({ default: m.MinutesChart })));
const ForgettingChart = lazy(() => import('./charts').then((m) => ({ default: m.ForgettingChart })));
const AccuracyChart = lazy(() => import('./charts').then((m) => ({ default: m.AccuracyChart })));
const noon = (day: string) => `${day}T12:00`;

function Estimate({ data, own, className }: { data: Insights; own: boolean; className?: string }) {
  const { t, percent } = useI18n();
  const e = data.estimate;
  return (
    <Tile tone="velvet" petal className={cx('grid content-between gap-6 p-6 @3xl/page:p-8', className)}>
      <h2 className="font-body text-lead font-normal">{t(own ? 'insights.estimate' : 'insights.estimateOther')}</h2>
      {e ? (
        <>
          <div className="grid gap-5"><p className="font-title text-display leading-tight text-balance">{t('insights.range', { low: percent(e.low), high: percent(e.high) })}</p><RangeBar low={e.low} high={e.high} mean={e.mean} className="[--range:var(--accent)]" /></div>
          <p className="measure text-small text-muted">{t('insights.basis', { count: e.answers })} {t(own ? 'insights.seen' : 'insights.seenOther', { value: percent(e.seen_share) })} {t(e.basis === 'past_exams' ? 'insights.fromExams' : 'insights.fromImportance')} {own ? t('insights.narrows') : ''}</p>
        </>
      ) : <><p className="measure font-title text-title text-balance">{own ? t('insights.needMore', { count: data.answers_needed }) : t('insights.needMoreOther')}</p>{own ? <LinkButton className="w-fit" to={practiceLink(data.subject.id)}>{t('study.practice')}</LinkButton> : null}</>}
    </Tile>
  );
}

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
  plant: 'المادة كنبتة', plantHint: 'كل ورقة مفهوم. بتكبر مع إتقانك، وبتدبل لو قرّب يتنسي.', calendar: 'أيام المذاكرة', forgetting: 'لو ما راجعتش', forgettingHint: 'تقدير: متوسط احتمال إنك تفتكر اللي ذاكرته، يوم بعد يوم.', parts: 'إمتى بتجاوب صح؟', risk: 'احتمال نسيانه {value}', inDays: 'بعد كام يوم', recall: 'احتمال التذكر',
}, {
  plant: 'The subject as a plant', plantHint: 'Each leaf is a concept. It grows with your mastery and droops when it is fading.', calendar: 'Days of study', forgetting: 'If you did not review', forgettingHint: 'An estimate: the mean chance that you still remember what you studied, day by day.', parts: 'When do answers come out right?', risk: '{value} chance of being forgotten', inDays: 'Days from now', recall: 'Chance of remembering',
});

/** Where the learner stands in one subject. A teacher sees the same facts without the actions. */
export function InsightsView({ data, own }: { data: Insights; own: boolean }) {
  const { comma, t, tx, number, percent, date, minutes } = useI18n();
  const say = useWords(own2);
  const seen = data.leaves.filter((l) => l.answers > 0);
  if (seen.length === 0) return <Tile><EmptyState drawing={<Sketch name="plot" show />} title={t('insights.none')} hint={own ? t('insights.noneHint') : undefined} action={own ? <LinkButton to={`/library/${data.subject.id}/lessons`}>{t('advice.exam_gap.action')}</LinkButton> : null} /></Tile>;
  const rising = (a: Leaf, b: Leaf) => a.mastery - b.mastery;
  const work = seen.filter((l) => l.level === 'weak' || l.level === 'growing').sort(rising).slice(0, 5);
  const strong = seen.filter((l) => l.level === 'mastered').sort((a, b) => b.mastery - a.mastery);
  const fading = seen.filter((l) => l.risk > 0.3).sort((a, b) => b.risk - a.risk).slice(0, 5);
  const mistakes = data.errors.filter((e) => e.count > 0).sort((a, b) => b.count - a.count);
  const most = Math.max(1, ...mistakes.map((e) => e.count));
  const weeks = byWeek(data.days);
  const answered = weeks.filter((w) => w.ratio !== null);
  const total = data.days.reduce((sum, d) => sum + d.minutes, 0);
  const pad = 'grid content-start gap-4 p-5 @3xl/page:p-6';
  // Whoever has just begun has little to show in the first column, so the hours stand there and not under the longer one.
  const brief = [work, data.confusions, fading, strong, mistakes, answered.slice(1)].filter((x) => x.length > 0).length < 4;
  const hours = <Tile className={pad}><TileHead title={say('parts')} /><DayParts hours={data.hours} /></Tile>;
  const chart = (node: ReactNode) => <WhenSeen placeholder={<Skeleton className="h-52" />}><Suspense fallback={<Skeleton className="h-52" />}>{node}</Suspense></WhenSeen>;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <div className="bento @4xl/page:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Estimate data={data} own={own} />
        <Tile className={cx(pad, 'content-between')}><TileHead title={say('plant')} /><PlantWindow subject={data.subject.title} concepts={toConcepts(data.leaves)} className="mx-auto w-full max-w-60" /><p className="text-small text-muted">{say('plantHint')}</p></Tile>
      </div>
      <div className="bento items-start @4xl/page:grid-cols-2">
        <div className="grid grid-cols-1 gap-(--gap)">
          {work.length > 0 ? <Tile className={pad}><Section title={t('insights.needsWork')} action={own ? <LinkButton look="quiet" to={practiceLink(data.subject.id, work.map((l) => l.concept_id))}>{t('advice.weak_concept.action')}</LinkButton> : null}><ul className="rule">{work.map((l) => <LeafRow key={l.concept_id} leaf={l} />)}</ul></Section></Tile> : null}
          {data.confusions.length > 0 ? <Tile className={pad}><Confusions data={data} own={own} /></Tile> : null}
          {fading.length > 0 ? <Tile className={pad}><Section title={t('insights.fading')} action={own ? <LinkButton look="quiet" to="/review">{t('nav.review')}</LinkButton> : null}><ul className="grid gap-1">{fading.map((l) => <li key={l.concept_id} className="flex items-center gap-3"><Droop risk={l.risk} /><span className="min-w-0"><bdi className="block truncate font-semibold">{l.title}</bdi><span className="text-small text-muted">{say('risk', { value: percent(l.risk) })}</span></span></li>)}</ul></Section></Tile> : null}
          {strong.length > 0 ? <Tile className={pad}><Section title={t('insights.strong')}><ul className="flex flex-wrap gap-2">{strong.map((l) => <li key={l.concept_id}><Chip tone="success"><bdi>{l.title}</bdi></Chip></li>)}</ul></Section></Tile> : null}
          {mistakes.length > 0 ? (
            <Tile className={pad}><Section title={t(own ? 'insights.errors' : 'insights.errorsOther')} action={own ? <LinkButton look="quiet" to={`/mistakes?subject=${data.subject.id}`}>{t('mistakes.title')}</LinkButton> : null}>
              <ul className="grid gap-3">
                {mistakes.map((e) => <li key={e.kind} className="grid grid-cols-[minmax(0,8.5rem)_minmax(1rem,1fr)_minmax(auto,2.5rem)] items-center gap-3 text-small"><span>{tx('mistake', e.kind)}</span><span aria-hidden className="h-3"><span className="grow-in block h-full rounded-e-[4px] bg-chart-1" style={{ width: `${(e.count / most) * 100}%` }} /></span><strong className="text-end">{number(e.count)}</strong></li>)}
              </ul>
            </Section></Tile>
          ) : null}
          <Tile className={pad}><Section title={t('insights.time')} hint={total > 0 ? `${t('insights.timeHint')}${comma}${minutes(total)}` : t('insights.timeNone')}>
            {total > 0 ? chart(<MinutesChart days={data.days} title={t('insights.timeHint')} />) : null}
            <AsTable head={[t('insights.day'), t('insights.minutes'), t('insights.answers')]} rows={[...data.days].reverse().filter((d) => d.minutes > 0 || d.answers > 0).map((d) => [date(noon(d.day)), number(d.minutes), number(d.answers)])} />
          </Section></Tile>
          {answered.length > 1 ? (
            <Tile className={pad}><Section title={t('insights.accuracy')} hint={t('insights.accuracyHint')}>
              {chart(<AccuracyChart weeks={weeks} title={t('insights.accuracyHint')} />)}
              <AsTable head={[t('insights.week'), t('insights.accuracy'), t('insights.answers')]} rows={[...weeks].reverse().map((w) => [date(noon(w.from), { day: 'numeric', month: 'long' }), w.ratio === null ? '' : percent(w.ratio), number(w.answers)])} />
            </Section></Tile>
          ) : null}
          {brief ? hours : null}
        </div>
        <div className="grid grid-cols-1 gap-(--gap)">
          <Tile className={pad}><TileHead title={say('calendar')} /><StudyCalendar days={data.calendar} /></Tile>
          <Tile className={pad}><Section title={say('forgetting')} hint={say('forgettingHint')}>
            {chart(<ForgettingChart points={data.forgetting} title={say('forgettingHint')} />)}
            <AsTable head={[say('inDays'), say('recall')]} rows={data.forgetting.map((p) => [number(p.in_days), percent(p.recall)])} />
          </Section></Tile>
          {brief ? null : hours}
          {data.retention ? <Tile className={pad}><Section title={t('insights.retention')} hint={t('insights.retentionBasis', { count: data.retention.reviews })}><p>{t('insights.retentionValue', { value: percent(data.retention.rate) })}</p><Meter value={data.retention.rate} label={t('insights.retention')} /></Section></Tile> : null}
          {data.exams.length > 0 ? (
            <Tile className={pad}><Section title={t('insights.exams')}>
              <ul className="rule">{data.exams.map((e) => <li key={e.at} className="grid gap-2 py-3"><div className="flex items-baseline justify-between gap-3"><bdi>{e.title || t('exam.title')}</bdi><span className="text-small text-muted">{date(e.at, { day: 'numeric', month: 'short' })}{comma}<strong className="text-ink">{percent(e.ratio)}</strong></span></div><Meter value={e.ratio} label={`${e.title}: ${percent(e.ratio)}`} /></li>)}</ul>
            </Section></Tile>
          ) : null}
        </div>
      </div>
      <Tile className="p-5 @3xl/page:p-6">
        <details>
          <summary className="tap inline-flex items-center font-semibold">{t('insights.allConcepts')}</summary>
          <table className="w-full text-small">
            <thead><tr><th scope="col" className="py-2 text-start">{t('insights.concept')}</th><th scope="col" className="py-2 text-start">{t('insights.masteryCol')}</th><th scope="col" className="py-2 text-start">{t('insights.answers')}</th></tr></thead>
            <tbody>{data.leaves.map((l) => <tr key={l.concept_id} className="border-t border-line"><th scope="row" className="py-2 text-start font-normal"><bdi>{l.title}</bdi></th><td className="py-2">{l.answers > 0 ? percent(l.mastery) : ''} <Chip tone={levelTone[l.level]}>{t(`insights.level.${l.level}`)}</Chip></td><td className="py-2 tabular-nums">{number(l.answers)}</td></tr>)}</tbody>
          </table>
        </details>
      </Tile>
    </div>
  );
}
