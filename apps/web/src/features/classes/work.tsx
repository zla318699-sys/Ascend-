import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { api } from '@/api/client';
import { useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Chip, ErrorState } from '@/ui/feedback';
import { dirOf } from '@/ui/direction';
import { classWords } from './class-words';

type Work = Schemas['AssignmentOut'];

export function DueText({ at }: { at: string | null }) {
  const { date } = useI18n();
  const c = useWords(classWords);
  return <>{at ? c('dueAt', { when: date(at, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) }) : c('noDue')}</>;
}

/** Work a student was given, with the one button that opens it. Finishing it hands it in. */
export function WorkList({ items, showClass }: { items: Work[]; showClass?: boolean }) {
  const { comma, percent } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const navigate = useNavigate();
  const lesson = useStartLesson();
  const exam = useMutation({ mutationFn: (id: string) => api.post<Schemas['ExamAttemptOut']>(`/exams/${id}/attempts`), onSuccess: (paper) => { client.setQueryData(['paper', paper.id], paper); void navigate(`/exams/attempt/${paper.id}`); } });
  const open = (w: Work) => (w.kind === 'lesson' ? lesson.mutate({ lessonId: w.lesson_id! }) : exam.mutate(w.exam_id!));
  const busy = (w: Work) => (w.kind === 'lesson' ? lesson.isPending && lesson.variables.lessonId === w.lesson_id : exam.isPending && exam.variables === w.exam_id);
  return (
    <>
      {lesson.isError || exam.isError ? <ErrorState error={lesson.error ?? exam.error} /> : null}
      <ul className="rule">
        {items.map((w) => {
          const late = !w.mine && w.due_at !== null && new Date(w.due_at) < new Date();
          return (
            <li key={w.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="grid min-w-0 gap-1">
                <h3 className="flex flex-wrap items-center gap-2 font-body font-semibold"><bdi>{w.title}</bdi><Chip>{c(`${w.kind}`)}</Chip>{w.mine ? <Chip tone={w.mine.status === 'graded' ? 'success' : 'info'}>{c(w.mine.status === 'graded' ? 'graded' : 'submitted')}</Chip> : late ? <Chip tone="error">{c('late')}</Chip> : null}</h3>
                <p className="text-small text-muted">{showClass ? <><bdi>{w.class_name}</bdi>{comma}</> : null}<DueText at={w.due_at} /></p>
                {w.instructions ? <p dir={dirOf(w.instructions)} className="measure text-small whitespace-pre-line">{w.instructions}</p> : null}
                {w.mine?.score != null ? <p className="text-small"><strong>{percent(w.mine.score)}</strong>{w.mine.comment ? <>{comma}<bdi>{w.mine.comment}</bdi></> : null}</p> : null}
              </div>
              <Button look={w.mine ? 'plain' : 'quiet'} busy={busy(w)} aria-label={`${c('open')}: ${w.title}`} onClick={() => open(w)}>{c('open')}</Button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
