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
import { Tile } from '@/ui/tile';
import { classWords } from './class-words';

export type Work = Schemas['AssignmentOut'];
const late = (w: Work) => !w.mine && w.due_at !== null && new Date(w.due_at) < new Date();

export function DueText({ at }: { at: string | null }) {
  const { date } = useI18n();
  const c = useWords(classWords);
  return <>{at ? c('dueAt', { when: date(at, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) }) : c('noDue')}</>;
}

/** Opening a piece of work is studying its lesson or sitting its paper. Finishing that hands it in. */
function useOpenWork() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const lesson = useStartLesson();
  const exam = useMutation({ mutationFn: (id: string) => api.post<Schemas['ExamAttemptOut']>(`/exams/${id}/attempts`), onSuccess: (paper) => { client.setQueryData(['paper', paper.id], paper); void navigate(`/exams/attempt/${paper.id}`); } });
  return {
    error: lesson.error ?? exam.error,
    open: (w: Work) => (w.kind === 'lesson' ? lesson.mutate({ lessonId: w.lesson_id! }) : exam.mutate(w.exam_id!)),
    busy: (w: Work) => (w.kind === 'lesson' ? lesson.isPending && lesson.variables.lessonId === w.lesson_id : exam.isPending && exam.variables === w.exam_id),
  };
}

/** What a piece of work is, as a learner reads it. */
export function WorkFacts({ work: w, showClass, plain }: { work: Work; showClass?: boolean; /** Without what became of it. */ plain?: boolean }) {
  const { comma, percent } = useI18n();
  const c = useWords(classWords);
  return (
    <div className="grid min-w-0 gap-1">
      <h3 className="flex flex-wrap items-center gap-2 font-body font-semibold"><bdi>{w.title}</bdi><Chip>{c(w.kind)}</Chip>{plain ? null : w.mine ? <Chip tone={w.mine.status === 'graded' ? 'success' : 'info'}>{c(w.mine.status === 'graded' ? 'graded' : 'submitted')}</Chip> : late(w) ? <Chip tone="due">{c('late')}</Chip> : null}</h3>
      <p className="text-small text-muted">{showClass ? <><bdi>{w.class_name}</bdi>{comma}</> : null}<DueText at={w.due_at} /></p>
      {w.instructions ? <p dir={dirOf(w.instructions)} className="measure text-small whitespace-pre-line">{w.instructions}</p> : null}
      {w.mine?.score != null ? <p className="text-small"><strong>{percent(w.mine.score)}</strong>{w.mine.comment ? <>{comma}<bdi>{w.mine.comment}</bdi></> : null}</p> : null}
    </div>
  );
}

/** The work that is due first, larger than the rest. */
export function NextWork({ work: w, showClass }: { work: Work; showClass?: boolean }) {
  const { comma, relativeDay } = useI18n();
  const c = useWords(classWords);
  const { open, busy, error } = useOpenWork();
  return (
    <Tile tone="velvet" petal className="grid gap-4 p-5 @3xl/page:grid-cols-[1fr_auto] @3xl/page:items-end @3xl/page:p-6">
      <div className="grid min-w-0 gap-1">
        <h2 className="text-small text-muted">{c('next')}</h2>
        <p className="text-heading font-semibold"><bdi>{w.title}</bdi></p>
        <p className="text-small text-muted">{w.due_at ? <><strong className="text-ink">{late(w) ? c('late') : relativeDay(w.due_at)}</strong>{comma}</> : null}<DueText at={w.due_at} />{showClass ? <>{comma}<bdi>{w.class_name}</bdi></> : null}</p>
        {w.instructions ? <p dir={dirOf(w.instructions)} className="measure pt-1 text-small whitespace-pre-line">{w.instructions}</p> : null}
        {error ? <ErrorState error={error} /> : null}
      </div>
      <Button className="w-full @3xl/page:w-auto" busy={busy(w)} aria-label={`${c('open')}: ${w.title}`} onClick={() => open(w)}>{c('open')}</Button>
    </Tile>
  );
}

/** Work a learner was given, with the one button that opens it. */
export function WorkList({ items, showClass }: { items: Work[]; showClass?: boolean }) {
  const c = useWords(classWords);
  const { open, busy, error } = useOpenWork();
  return (
    <>
      {error ? <ErrorState error={error} /> : null}
      <ul className="rule">
        {items.map((w) => (
          <li key={w.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <WorkFacts work={w} {...(showClass ? { showClass } : {})} />
            <Button look={w.mine ? 'plain' : 'quiet'} busy={busy(w)} aria-label={`${c('open')}: ${w.title}`} onClick={() => open(w)}>{c('open')}</Button>
          </li>
        ))}
      </ul>
    </>
  );
}
