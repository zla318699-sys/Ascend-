import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { InsightsView } from '@/features/insights/view';
import { useI18n } from '@/i18n';
import { LinkButton } from '@/ui/button';
import { Chip, EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Tile } from '@/ui/tile';
import { DueText } from './work';

/** What a teacher may see of one student: study progress in the class's subject. Opening it is recorded. */
export function StudentPage() {
  const { classId = '', studentId = '' } = useParams();
  const { t, percent } = useI18n();
  const report = useQuery({ queryKey: [...keys.classes, classId, 'student', studentId], queryFn: () => api.get<Schemas['StudentReport']>(`/classes/${classId}/students/${studentId}`) });
  if (report.isPending) return <LoadingBlock lines={6} />;
  if (report.isError) return <ErrorState error={report.error} onRetry={() => void report.refetch()} back="/classes" />;
  const { student, insights, assignments } = report.data;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="rings" word="Growth" title={<bdi>{student.name}</bdi>} hint={t('classes.reportHint')} action={<LinkButton look="quiet" to={`/classes/${classId}`}>{t('classes.backToClass')}</LinkButton>} />
      {insights ? <InsightsView data={insights} own={false} /> : <Tile><EmptyState title={t('classes.noSubject')} /></Tile>}
      {assignments.length > 0 ? (
        <Tile className="p-5 @3xl/page:p-6"><Section title={t('classes.work')}>
          <ul className="rule">{assignments.map((w) => <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><bdi className="font-semibold">{w.title}</bdi><p className="text-small text-muted"><DueText at={w.due_at} /></p></div>{w.mine ? <Chip tone={w.mine.late ? 'warning' : 'success'}>{w.mine.score === null ? t('classes.submitted') : percent(w.mine.score)}</Chip> : <Chip tone="error">{t('classes.missing')}</Chip>}</li>)}</ul>
        </Section></Tile>
      ) : null}
    </div>
  );
}
