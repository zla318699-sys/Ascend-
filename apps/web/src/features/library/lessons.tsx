import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import { useLessons } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { LessonRow } from '@/features/study/lesson-row';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { TextArea } from '@/ui/field';
import { practiceLink } from '../advice/advice';
import { useSubject } from './subject';

function EditPart({ part, onSaved }: { part: Schemas['PartOut']; onSaved: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const [text, setText] = useState({ explanation: part.explanation, alternative: part.alternative, example: part.example, mnemonic: part.mnemonic });
  const save = useMutation({ mutationFn: () => api.patch<Schemas['PartOut']>(`/segments/${part.id}`, text), onSuccess: () => { toast(t('library.edited')); onSaved(); } });
  const field = (name: keyof typeof text, label: string, rows: number) => <TextArea label={label} rows={rows} maxLength={12000} value={text[name]} onChange={(e) => setText((x) => ({ ...x, [name]: e.target.value }))} />;
  return (
    <details className="border-b border-line last:border-0">
      <summary className="tap flex items-center font-semibold"><bdi>{part.title}</bdi></summary>
      <div className="grid gap-4 pb-5">
        {field('explanation', t('study.explanation'), 5)}{field('alternative', t('study.repairTitle'), 4)}{field('example', t('study.example'), 2)}{field('mnemonic', t('study.mnemonic'), 1)}
        {save.isError ? <ErrorState error={save.error} /> : null}
        <Button look="quiet" className="w-fit" busy={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
      </div>
    </details>
  );
}

function EditLesson({ lessonId, onClose }: { lessonId: string; onClose: () => void }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const lesson = useQuery({ queryKey: ['lesson', lessonId], queryFn: () => api.get<Schemas['LessonDetail']>(`/lessons/${lessonId}`) });
  return (
    <Dialog open onClose={onClose} title={t('library.editLesson')}>
      {lesson.isPending ? <LoadingBlock /> : lesson.isError ? <ErrorState error={lesson.error} /> : lesson.data.parts.map((p) => <EditPart key={p.id} part={p} onSaved={() => void client.invalidateQueries({ queryKey: ['lesson', lessonId] })} />)}
    </Dialog>
  );
}

export function Lessons() {
  const { t } = useI18n();
  const { subject, manage } = useSubject();
  const lessons = useLessons(subject.id);
  const [editing, setEditing] = useState<string | null>(null);
  if (lessons.isPending) return <LoadingBlock lines={4} />;
  if (lessons.isError) return <ErrorState error={lessons.error} onRetry={() => void lessons.refetch()} />;
  if (lessons.data.length === 0) return <EmptyState drawing={<Sketch name="stack" show />} title={t('library.lessonsNone')} hint={t('library.lessonsNoneHint')} />;
  const studied = lessons.data.some((l) => l.status === 'completed');
  return (
    <div className="grid gap-5">
      {subject.origin === 'starter' ? <Notice tone="info">{t('library.startersHint')}</Notice> : null}
      {/* The order of the path is the order of learning. */}
      <ol className="lesson-path relative grid gap-(--gap)">
        {lessons.data.map((l) => (
          <li key={l.id} data-state={l.status} className="tile ink-room px-5 @3xl/page:px-7"><LessonRow lesson={l} level={2} />{manage ? <Button look="plain" className="-mt-4 mb-2 -ms-3 text-small font-normal" aria-label={`${t('library.editLesson')}: ${l.title}`} onClick={() => setEditing(l.id)}>{t('library.editLesson')}</Button> : null}</li>
        ))}
      </ol>
      {studied ? <LinkButton look="quiet" className="w-fit" to={practiceLink(subject.id)}>{t('study.practice')}</LinkButton> : null}
      {editing ? <EditLesson lessonId={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
