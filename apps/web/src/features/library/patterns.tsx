import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { EmptyState, ErrorState, LoadingBlock, Meter } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { Section } from '@/ui/text';
import { Tile } from '@/ui/tile';
import { practiceLink } from '@/features/practice/links';
import { useSubject } from './subject';
import { dirOf } from '@/ui/direction';

type Topic = Schemas['TopicOut'];

function TopicRow({ topic, top }: { topic: Topic; top: number }) {
  const { comma, t, number, percent } = useI18n();
  return (
    <li>
      <details>
        <summary className="grid cursor-pointer gap-2 py-3">
          <span className="flex items-baseline justify-between gap-3"><bdi className="font-semibold">{topic.title}</bdi><span className="text-small text-muted">{t('library.timesAsked', { count: topic.questions })}{comma}{percent(topic.share)}</span></span>
          <Meter value={topic.questions / top} label={`${topic.title}: ${number(topic.questions)}`} />
        </summary>
        <ul className="grid gap-2 pb-4">
          {topic.evidence.map((e) => (
            <li key={`${e.document_id}-${e.number}`} className="well px-4 py-3 text-small">
              <p dir={dirOf(e.text)}>{e.text}</p>
              <Link className="tap inline-flex items-center text-muted underline underline-offset-4" to={`/read/${e.document_id}?page=${e.page}`}><bdi>{e.document_title}</bdi>{comma}{t('library.page', { page: number(e.page) })}</Link>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

/** What past papers ask about. Every count opens the questions behind it. */
export function ExamPatterns() {
  const { t } = useI18n();
  const { subject } = useSubject();
  const patterns = useQuery({ queryKey: ['subjects', subject.id, 'patterns'], queryFn: () => api.get<Schemas['ExamPatternsOut']>(`/subjects/${subject.id}/exam-patterns`) });
  if (patterns.isPending) return <LoadingBlock lines={4} />;
  if (patterns.isError) return <ErrorState error={patterns.error} onRetry={() => void patterns.refetch()} />;
  const p = patterns.data;
  if (p.exams === 0) return <EmptyState drawing={<Sketch name="plot" show />} title={t('library.examsNone')} hint={t('library.examsNoneHint')} />;
  const top = Math.max(1, ...p.topics.map((x) => x.questions));
  const focus = p.topics.filter((x) => p.focus.includes(x.concept_id));
  const rest = p.topics.filter((x) => !p.focus.includes(x.concept_id));
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <Tile className="px-5 py-5 @3xl/page:px-7"><Section title={t('library.focus')} hint={`${t('library.focusHint')} ${t('library.examsHint', { questions: t('exam.questions', { count: p.questions }), exams: t('library.examCount', { count: p.exams }) })}`} action={focus.length > 0 ? <LinkButton look="quiet" to={practiceLink(subject.id, p.focus)}>{t('advice.fix_confusion.action')}</LinkButton> : null}>
        <ul className="rule">{focus.map((x) => <TopicRow key={x.concept_id} topic={x} top={top} />)}</ul>
      </Section></Tile>
      {rest.length > 0 ? <Tile className="px-5 py-5 @3xl/page:px-7"><Section title={t('library.examsTitle')}><ul className="rule">{rest.map((x) => <TopicRow key={x.concept_id} topic={x} top={top} />)}</ul></Section></Tile> : null}
      {p.unmatched > 0 ? <p className="text-small text-muted">{t('library.unmatched', { count: p.unmatched })}</p> : null}
    </div>
  );
}
