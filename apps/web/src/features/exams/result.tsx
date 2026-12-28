import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/practice/links';
import { FeedbackDetails } from '@/features/study/feedback';
import { AnswerForm, Stem, type Answer } from '@/features/study/question';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { Chip, Meter, Notice } from '@/ui/feedback';
import { Count } from '@/ui/motion';
import { Section } from '@/ui/text';
import { Tile } from '@/ui/tile';
import { dirOf } from '@/ui/direction';

/** The result: the score, where it was lost, and every answer with its page. */
export function Result({ paper }: { paper: Schemas['ExamAttemptOut'] }) {
  const { comma, t, tx, number, percent, minutes } = useI18n();
  const r = paper.result!;
  const missed = r.by_concept.filter((c) => c.score < c.max_score).map((c) => c.concept_id);
  const errors = Object.entries(r.by_error);
  return (
    <div className="grid gap-(--gap) pb-14">
      <header data-tone="velvet" data-petal="" className="tile ink-velvet grid gap-2 px-7 py-8">
        <p><bdi>{paper.title || t('exam.title')}</bdi></p>
        <h1 className="font-title text-figure leading-none"><Count to={r.ratio} format={percent} /></h1>
        <p className="text-muted">{t('exam.score', { score: number(r.score), total: number(r.max_score) })}{r.minutes_used === null ? '' : `${comma}${t('exam.used', { time: minutes(r.minutes_used) })}`}{r.unanswered > 0 ? `${comma}${t('exam.unansweredCount', { count: r.unanswered })}` : ''}</p>
      </header>
      {paper.status === 'expired' ? <Notice tone="info">{t('exam.closed')}</Notice> : null}
      <Tile className="p-5 sm:p-6"><Section title={t('exam.byConcept')} action={missed.length > 0 ? <LinkButton to={practiceLink(paper.subject_id, missed)}>{t('exam.practiceWeak')}</LinkButton> : null}>
        <ul className="rule">
          {r.by_concept.map((c) => {
            const share = c.max_score > 0 ? c.score / c.max_score : 0;
            return <li key={c.concept_id} className="grid gap-2 py-3"><div className="flex justify-between gap-4 tiny:flex-wrap"><bdi>{c.title}</bdi><span className="text-small text-muted">{t('exam.score', { score: number(c.score), total: number(c.max_score) })}</span></div><Meter value={share} label={`${c.title}: ${percent(share)}`} tone={share < 0.5 ? 'error' : share < 0.8 ? 'accent' : 'primary'} /></li>;
          })}
        </ul>
      </Section></Tile>
      {errors.length > 0 ? <Tile className="p-5 sm:p-6"><Section title={t('exam.mistakes')} action={<LinkButton look="quiet" to={`/mistakes?subject=${paper.subject_id}`}>{t('mistakes.title')}</LinkButton>}><ul className="flex flex-wrap gap-2">{errors.map(([kind, count]) => <li key={kind}><Chip>{tx('mistake', kind)}: {number(count)}</Chip></li>)}</ul></Section></Tile> : null}
      <Tile className="p-5 sm:p-6"><Section title={t('exam.reviewAnswers')}>
        <ol className="rule">
          {r.items.map((item, i) => (
            <li key={item.question.id}>
              <details>
                <summary className="flex cursor-pointer items-start justify-between gap-4 py-4 tiny:flex-wrap"><span className="min-w-0"><span className="text-muted">{number(i + 1)}. </span><bdi>{item.question.stem.split('\n')[0]}</bdi></span><Chip tone={item.score >= item.question.worth ? 'success' : item.score > 0 ? 'due' : 'error'}>{t('exam.score', { score: number(item.score), total: number(item.question.worth) })}</Chip></summary>
                <div className="grid gap-5 pb-6">
                  <Stem text={item.question.stem} level={3} />
                  {item.feedback ? null : <Notice tone="info">{t('exam.noAnswer')}</Notice>}
                  {item.question.kind === 'choice' || item.question.kind === 'multi' || item.question.kind === 'boolean' ? <AnswerForm question={item.question} value={(item.feedback?.given ?? {}) as Answer} onChange={() => undefined} locked solution={item.solution} /> : null}
                  {item.feedback ? <FeedbackDetails feedback={item.feedback} kind={item.question.kind} /> : <p dir={dirOf(`${item.solution.text ?? ''} ${item.explanation}`)}>{item.solution.text || item.solution.items?.join(comma)} {item.explanation}</p>}
                </div>
              </details>
            </li>
          ))}
        </ol>
      </Section></Tile>
    </div>
  );
}
