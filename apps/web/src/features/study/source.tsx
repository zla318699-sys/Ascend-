import { Link } from 'react-router';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';

type Source = Schemas['SourceRef'];

/** Where the words come from. A page of the learner's file opens at that page, a page of a lecture behind a subject everybody gets is only named, and a source that names no page says so. */
export function SourceLine({ source }: { source: Source | undefined }) {
  const { t, number } = useI18n();
  if (!source) return <p className="text-small text-muted">{t('study.fromTeacher')}</p>;
  const title = source.title ?? '';
  const text = source.page ? t('study.fromPage', { page: number(source.page), title }) : t('study.fromFile', { title });
  if (!source.document_id) return <p className="text-small text-muted">{source.origin === 'lecture' ? text : t(source.origin === 'ascend' ? 'study.fromAscend' : 'study.fromTeacher')}</p>;
  const to = `/read/${source.document_id}${source.page ? `?page=${source.page}` : ''}`;
  return (
    <p className="text-small text-muted">
      <Link className="tap inline-flex items-center underline decoration-line-strong underline-offset-4 hover:text-ink" to={to}>{text}</Link>
    </p>
  );
}
