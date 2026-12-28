import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { PageProblem } from '@/app/problem';
import { InsightsView } from '@/features/insights/view';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { Chip, EmptyState, LoadingBlock } from '@/ui/feedback';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Tile } from '@/ui/tile';
import { DueText } from './work';
import { classWords } from './class-words';

/** What a teacher may see of one student: study progress in the class's subject. Opening it is recorded. */
export function StudentPage() {
  const { classId = '', studentId = '' } = useParams();
  const { percent } = useI18n();
  const c = useWords(classWords);
  const report = useQuery({ queryKey: [...keys.classes, classId, 'student', studentId], queryFn: () => api.get<Schemas['StudentReport']>(`/classes/${classId}/students/${studentId}`) });
  if (report.isPending) return <LoadingBlock lines={6} />;
  if (report.isError) return <PageProblem error={report.error} onRetry={() => void report.refetch()} />;
  const { student, insights, assignments } = report.data;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="rings" title={<bdi>{student.name}</bdi>} hint={c('reportHint')} action={<LinkButton look="quiet" to={`/classes/${classId}`}>{c('backToClass')}</LinkButton>} />
      {insights ? <InsightsView data={insights} own={false} /> : <Tile><EmptyState title={c('noSubject')} /></Tile>}
      {assignments.length > 0 ? (
        <Tile className="p-5 @3xl/page:p-6"><Section title={c('work')}>
          <ul className="rule">{assignments.map((w) => <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><bdi className="font-semibold">{w.title}</bdi><p className="text-small text-muted"><DueText at={w.due_at} /></p></div>{w.mine ? <Chip tone={w.mine.late ? 'warning' : 'success'}>{w.mine.score === null ? c('submitted') : percent(w.mine.score)}</Chip> : <Chip tone="error">{c('missing')}</Chip>}</li>)}</ul>
        </Section></Tile>
      ) : null}
    </div>
  );
}
