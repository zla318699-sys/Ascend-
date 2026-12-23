import { Link } from 'react-router';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';

type Source = Schemas['SourceRef'];

/** Where the words come from. A page of the learner's file opens at that page. */
export function SourceLine({ source, subjectId }: { source: Source | undefined; subjectId?: string }) {
  const { t, number } = useI18n();
  if (!source) return <p className="text-small text-muted">{t('study.fromTeacher')}</p>;
  if (!source.document_id) return <p className="text-small text-muted">{t(source.origin === 'ascend' ? 'study.fromAscend' : 'study.fromTeacher')}</p>;
  const text = t('study.fromPage', { page: number(source.page ?? 1), title: source.title ?? '' });
  return (
    <p className="text-small text-muted">
      {subjectId ? <Link className="tap inline-flex items-center underline decoration-line-strong underline-offset-4 hover:text-ink" to={`/library/${subjectId}/read/${source.document_id}?page=${source.page ?? 1}`}>{text}</Link> : text}
    </p>
  );
}
