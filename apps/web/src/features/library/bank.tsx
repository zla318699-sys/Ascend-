import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Chip, ErrorState, LoadingBlock } from '@/ui/feedback';
import { Tile } from '@/ui/tile';
import { SourceLine } from '@/features/study/source';
import { QuestionDialog } from './question-dialog';
import { useSubject } from './subject';
import { dirOf } from '@/ui/direction';

type Row = Schemas['BankQuestion'];
const SIZE = 20;

const keyOf = (q: Row, comma: string): string => {
  const a = q.answer as { option?: string; options?: string[]; value?: unknown; accept?: string[]; points?: { text: string }[]; order?: string[] };
  const text = new Map((q.options as { id: string; text?: string }[]).map((o) => [o.id, o.text ?? '']));
  if (a.option) return text.get(a.option) ?? '';
  if (a.points) return a.points.map((p) => p.text).join(comma);
  if (a.accept) return a.accept[0] ?? '';
  if (a.order) return a.order.map((id) => text.get(id)).join(comma);
  if (a.options) return a.options.map((id) => text.get(id)).join(comma);
  return String(a.value);
};

export function QuestionBank() {
  const { comma, t } = useI18n();
  const { subject } = useSubject();
  const client = useQueryClient();
  const [shown, setShown] = useState(SIZE);
  const [writing, setWriting] = useState(false);
  const bank = useQuery({ queryKey: ['bank', subject.id, shown], queryFn: () => api.get<Schemas['BankPage']>(`/subjects/${subject.id}/questions`, { limit: Math.min(100, shown) }), placeholderData: (old) => old });
  const set = useMutation({ mutationFn: ({ id, status }: { id: string; status: 'verified' | 'rejected' }) => api.put<Row>(`/questions/${id}/status`, { status }), onSuccess: () => client.invalidateQueries({ queryKey: ['bank', subject.id] }) });
  if (bank.isPending) return <LoadingBlock lines={5} />;
  if (bank.isError) return <ErrorState error={bank.error} onRetry={() => void bank.refetch()} />;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="measure flex-1 basis-60 text-small text-muted">{t('exam.questions', { count: bank.data.total })}. {t('library.questionsHint')}</p><Button look="quiet" onClick={() => setWriting(true)}>{t('library.questionWrite')}</Button></div>
      {writing ? <QuestionDialog subjectId={subject.id} onClose={() => setWriting(false)} /> : null}
      <Tile className="px-5 py-2 @3xl/page:px-6"><ul className="rule">
        {bank.data.items.map((q) => (
          <li key={q.id} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto]">
            <div className="grid min-w-0 gap-1">
              <p className="whitespace-pre-line font-semibold"><bdi dir={dirOf(q.stem)}>{q.stem}</bdi></p>
              {q.kind === 'boolean' ? <p className="text-small">{t(keyOf(q, comma) === 'true' ? 'study.yes' : 'study.no')}</p> : <p className="text-small"><bdi dir={dirOf(keyOf(q, comma))}>{keyOf(q, comma)}</bdi></p>}
              <SourceLine source={q.sources[0]} />
              {q.review_note ? <p className="text-small text-warning-text"><bdi>{q.review_note}</bdi></p> : null}
            </div>
            <div className="flex items-start gap-2">
              {q.status === 'verified' ? null : <Chip tone={q.status === 'draft' ? 'warning' : 'neutral'}>{t(q.status === 'draft' ? 'library.questionWaiting' : 'library.questionRejected')}</Chip>}
              <Button look="plain" busy={set.isPending && set.variables.id === q.id} onClick={() => set.mutate({ id: q.id, status: q.status === 'verified' ? 'rejected' : 'verified' })}>{t(q.status === 'verified' ? 'library.questionReject' : 'library.questionRestore')}</Button>
            </div>
          </li>
        ))}
      </ul></Tile>
      {bank.data.total > shown && shown < 100 ? <Button look="quiet" className="w-fit" busy={bank.isFetching} onClick={() => setShown((n) => n + SIZE)}>{t('common.more')}</Button> : null}
    </div>
  );
}
