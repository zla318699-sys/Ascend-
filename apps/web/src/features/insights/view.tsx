import { lazy, Suspense, type ReactNode } from 'react';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/advice/advice';
import { LeafRow, levelTone, type Leaf } from '@/features/progress/progress';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { Chip, EmptyState, Meter, Skeleton } from '@/ui/feedback';
import { WhenSeen } from '@/ui/when-seen';
import { Section } from '@/ui/text';
import { byWeek } from './weeks';

type Insights = Schemas['InsightsOut'];
const MinutesChart = lazy(() => import('./charts').then((m) => ({ default: m.MinutesChart })));
const AccuracyChart = lazy(() => import('./charts').then((m) => ({ default: m.AccuracyChart })));
const noon = (day: string) => `${day}T12:00`;

function Estimate({ data, own }: { data: Insights; own: boolean }) {
  const { t, percent } = useI18n();
  const e = data.estimate;
  if (!e) return (
    <section className="grid justify-items-start gap-4 rounded-panel bg-sunken px-6 py-7 sm:px-8">
      <h2 className="text-heading">{t(own ? 'insights.estimate' : 'insights.estimateOther')}</h2>
      <p className="measure text-muted">{own ? t('insights.needMore', { count: data.answers_needed }) : t('insights.needMoreOther')}</p>
      {own ? <LinkButton look="quiet" to={practiceLink(data.subject.id)}>{t('study.practice')}</LinkButton> : null}
    </section>
  );
  const at = (ratio: number) => `${Math.round(ratio * 1000) / 10}%`;
  const range = t('insights.range', { low: percent(e.low), high: percent(e.high) });
  return (
    <section className="grid gap-5 rounded-panel bg-linear-160 from-feature to-feature-deep px-6 py-7 text-on-feature sm:px-8">
      <div><h2 className="font-body text-body font-normal">{t(own ? 'insights.estimate' : 'insights.estimateOther')}</h2><p className="font-body text-[clamp(1.9rem,7vw,2.75rem)] font-semibold leading-tight">{range}</p></div>
      <div>
        <div role="img" aria-label={`${range}، ${t('insights.middle', { value: percent(e.mean) })}`} className="relative h-3 rounded-full bg-feature-line">
          <span className="absolute inset-y-0 rounded-full bg-feature-action" style={{ insetInlineStart: at(e.low), width: at(Math.max(0.02, e.high - e.low)) }} />
          <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-on-feature rtl:translate-x-1/2" style={{ insetInlineStart: at(e.mean) }} />
        </div>
        <p aria-hidden className="mt-1.5 flex justify-between text-micro text-on-feature-muted"><span>{percent(0)}</span><span>{percent(1)}</span></p>
      </div>
      <p className="measure text-small text-on-feature-muted">{t('insights.basis', { count: e.answers })} {t(own ? 'insights.seen' : 'insights.seenOther', { value: percent(e.seen_share) })} {t(e.basis === 'past_exams' ? 'insights.fromExams' : 'insights.fromImportance')} {own ? t('insights.narrows') : ''}</p>
    </section>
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
  const { t } = useI18n();
  return (
    <Section title={t('insights.confusions')}>
      <ul className="rule">
        {data.confusions.map((c) => (
          <li key={`${c.concept.id}-${c.other.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="font-semibold"><bdi>{c.concept.title}</bdi> {t('insights.and')} <bdi>{c.other.title}</bdi></p><p className="text-small text-muted">{t('insights.confusion', { times: t('common.times', { count: c.times }) })}</p></div>
            {own ? <LinkButton look="quiet" to={practiceLink(data.subject.id, [c.concept.id, c.other.id])} aria-label={`${t('insights.confusionFix')}: ${c.concept.title}، ${c.other.title}`}>{t('insights.confusionFix')}</LinkButton> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Where the learner stands in one subject. A teacher sees the same facts without the actions. */
export function InsightsView({ data, own }: { data: Insights; own: boolean }) {
  const { t, tx, number, percent, date, minutes } = useI18n();
  const seen = data.leaves.filter((l) => l.answers > 0);
  if (seen.length === 0) return <EmptyState title={t('insights.none')} hint={own ? t('insights.noneHint') : undefined} action={own ? <LinkButton to={`/library/${data.subject.id}/lessons`}>{t('advice.exam_gap.action')}</LinkButton> : null} />;
  const rising = (a: Leaf, b: Leaf) => a.mastery - b.mastery;
  const work = seen.filter((l) => l.level === 'weak' || l.level === 'growing').sort(rising).slice(0, 5);
  const strong = seen.filter((l) => l.level === 'mastered').sort((a, b) => b.mastery - a.mastery);
  const fading = seen.filter((l) => l.risk > 0.3).sort((a, b) => b.risk - a.risk).slice(0, 4);
  const mistakes = data.errors.filter((e) => e.count > 0).sort((a, b) => b.count - a.count);
  const most = Math.max(1, ...mistakes.map((e) => e.count));
  const weeks = byWeek(data.days);
  const answered = weeks.filter((w) => w.ratio !== null);
  const total = data.days.reduce((sum, d) => sum + d.minutes, 0);
  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
      <div className="grid content-start gap-10">
        <Estimate data={data} own={own} />
        {work.length > 0 ? <Section title={t('insights.needsWork')} action={own ? <LinkButton look="quiet" to={practiceLink(data.subject.id, work.map((l) => l.concept_id))}>{t('advice.weak_concept.action')}</LinkButton> : null}><ul className="rule">{work.map((l) => <LeafRow key={l.concept_id} leaf={l} />)}</ul></Section> : null}
        {data.confusions.length > 0 ? <Confusions data={data} own={own} /> : null}
        {fading.length > 0 ? <Section title={t('insights.fading')} action={own ? <LinkButton look="quiet" to="/review">{t('nav.review')}</LinkButton> : null}><ul className="flex flex-wrap gap-2">{fading.map((l) => <li key={l.concept_id}><Chip tone="due"><bdi>{l.title}</bdi></Chip></li>)}</ul></Section> : null}
        {strong.length > 0 ? <Section title={t('insights.strong')}><ul className="flex flex-wrap gap-2">{strong.map((l) => <li key={l.concept_id}><Chip tone="success"><bdi>{l.title}</bdi></Chip></li>)}</ul></Section> : null}
      </div>
      <div className="grid content-start gap-10">
        <Section title={t('insights.time')} hint={total > 0 ? `${t('insights.timeHint')}، ${minutes(total)}` : t('insights.timeNone')}>
          {total > 0 ? <WhenSeen placeholder={<Skeleton className="h-52" />}><Suspense fallback={<Skeleton className="h-52" />}><MinutesChart days={data.days} title={t('insights.timeHint')} /></Suspense></WhenSeen> : null}
          <AsTable head={[t('insights.day'), t('insights.minutes'), t('insights.answers')]} rows={[...data.days].reverse().filter((d) => d.minutes > 0 || d.answers > 0).map((d) => [date(noon(d.day)), number(d.minutes), number(d.answers)])} />
        </Section>
        {answered.length > 1 ? (
          <Section title={t('insights.accuracy')} hint={t('insights.accuracyHint')}>
            <WhenSeen placeholder={<Skeleton className="h-52" />}><Suspense fallback={<Skeleton className="h-52" />}><AccuracyChart weeks={weeks} title={t('insights.accuracyHint')} /></Suspense></WhenSeen>
            <AsTable head={[t('insights.week'), t('insights.accuracy'), t('insights.answers')]} rows={[...weeks].reverse().map((w) => [date(noon(w.from), { day: 'numeric', month: 'long' }), w.ratio === null ? '' : percent(w.ratio), number(w.answers)])} />
          </Section>
        ) : null}
        {mistakes.length > 0 ? (
          <Section title={t(own ? 'insights.errors' : 'insights.errorsOther')}>
            {mistakes.length === 1 ? <p>{tx('mistake', mistakes[0]!.kind)}: <strong>{number(most)}</strong></p> : <ul className="grid gap-3">
              {mistakes.map((e) => <li key={e.kind} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 text-small"><span>{tx('mistake', e.kind)}</span><span aria-hidden className="h-3"><span className="block h-full rounded-e-[4px] bg-chart-1" style={{ width: `${(e.count / most) * 100}%` }} /></span><strong className="text-end">{number(e.count)}</strong></li>)}
            </ul>}
          </Section>
        ) : null}
        {data.retention ? <Section title={t('insights.retention')} hint={t('insights.retentionBasis', { count: data.retention.reviews })}><p>{t('insights.retentionValue', { value: percent(data.retention.rate) })}</p><Meter value={data.retention.rate} label={t('insights.retention')} /></Section> : null}
        {data.exams.length > 0 ? (
          <Section title={t('insights.exams')}>
            <ul className="rule">{data.exams.map((e) => <li key={e.at} className="grid gap-2 py-3"><div className="flex items-baseline justify-between gap-3"><bdi>{e.title || t('exam.title')}</bdi><span className="text-small text-muted">{date(e.at, { day: 'numeric', month: 'short' })}، <strong className="text-ink">{percent(e.ratio)}</strong></span></div><Meter value={e.ratio} label={`${e.title}: ${percent(e.ratio)}`} /></li>)}</ul>
          </Section>
        ) : null}
        <details>
          <summary className="tap inline-flex items-center font-semibold">{t('insights.allConcepts')}</summary>
          <table className="w-full text-small">
            <thead><tr><th scope="col" className="py-2 text-start">{t('insights.concept')}</th><th scope="col" className="py-2 text-start">{t('insights.masteryCol')}</th><th scope="col" className="py-2 text-start">{t('insights.answers')}</th></tr></thead>
            <tbody>{data.leaves.map((l) => <tr key={l.concept_id} className="border-t border-line"><th scope="row" className="py-2 text-start font-normal"><bdi>{l.title}</bdi></th><td className="py-2">{l.answers > 0 ? percent(l.mastery) : ''} <Chip tone={levelTone[l.level]}>{t(`insights.level.${l.level}`)}</Chip></td><td className="py-2 tabular-nums">{number(l.answers)}</td></tr>)}</tbody>
          </table>
        </details>
      </div>
    </div>
  );
}
