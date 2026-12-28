import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import { keys, useLessons, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Dialog } from '@/ui/dialog';
import { ErrorState, Notice, useToast } from '@/ui/feedback';
import { SelectField, TextArea, TextField } from '@/ui/field';
import { classWords } from './class-words';
import { WorkFacts, type Work } from './work';

type Room = Schemas['ClassDetail'];
/** Where a new piece of work starts from: nothing, or a lesson that the class needs. */
export interface Begin { lesson?: string }
/** The time that a field for a day and an hour shows, on the clock of whoever types it. */
const local = (at: string | null) => { if (!at) return ''; const d = new Date(at); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

/** A lesson or an exam, with a day to finish by. It becomes a draft first, and is seen as a learner will see it before it goes out. */
export function AssignDialog({ room, begin, onClose, onSee }: { room: Room; begin: Begin; onClose: () => void; onSee: (work: Work) => void }) {
  const { t } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const toast = useToast();
  const subjects = useSubjects();
  const [kind, setKind] = useState<'lesson' | 'exam'>('lesson');
  const [subject, setSubject] = useState(room.subject_id ?? '');
  const [target, setTarget] = useState(begin.lesson ?? '');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [text, setText] = useState('');
  const from = subject || subjects.data?.[0]?.id || '';
  const lessons = useLessons(from);
  const exams = useQuery({ queryKey: keys.exams, queryFn: () => api.get<Schemas['ExamOut'][]>('/exams'), enabled: kind === 'exam' });
  const choices = kind === 'lesson' ? (lessons.data ?? []).map((l) => ({ id: l.id, title: l.title })) : (exams.data ?? []).filter((e) => e.mine && e.subject_id === from).map((e) => ({ id: e.id, title: e.title || t('exam.title') }));
  const chosen = choices.find((x) => x.id === target);
  const save = useMutation({
    mutationFn: (_: 'see' | 'keep') => api.post<Work>(`/classes/${room.id}/assignments`, { kind, title: title.trim() || chosen!.title, instructions: text.trim(), due_at: due ? new Date(due).toISOString() : null, lesson_id: kind === 'lesson' ? target : null, exam_id: kind === 'exam' ? target : null }),
    onSuccess: (row, then) => { void client.invalidateQueries({ queryKey: keys.classes }); if (then === 'see') onSee(row); else { toast(c('savedDraft')); onClose(); } },
  });
  return (
    <Dialog open onClose={onClose} title={c('assign')} footer={<><Button disabled={!chosen} busy={save.isPending && save.variables === 'see'} onClick={() => save.mutate('see')}>{c('see')}</Button><Button look="quiet" disabled={!chosen || save.isPending} onClick={() => save.mutate('keep')}>{c('saveDraft')}</Button></>}>
      {save.isError ? <ErrorState error={save.error} /> : null}
      <Segmented label={c('kind')} value={kind} onChange={(k) => { setKind(k); setTarget(''); }} options={[{ value: 'lesson', label: c('lesson') }, { value: 'exam', label: c('exam') }]} />
      <SelectField label={c('subject')} value={from} onChange={(e) => { setSubject(e.target.value); setTarget(''); }}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
      {kind === 'exam' && exams.data && choices.length === 0 ? <Notice tone="info" action={<LinkButton look="plain" to={`/exams?subject=${from}`}>{t('exam.create')}</LinkButton>}>{c('examFirst')}</Notice> : (
        <SelectField label={c(kind === 'lesson' ? 'chooseLesson' : 'chooseExam')} value={target} onChange={(e) => setTarget(e.target.value)}><option value="" />{choices.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</SelectField>
      )}
      <TextField label={c('due')} optional type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
      <TextField label={c('assignTitle')} optional dir="auto" maxLength={160} placeholder={chosen?.title} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea label={c('instructions')} optional rows={2} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
    </Dialog>
  );
}

/** How long it takes and what it is made of, read where the lesson or the paper itself says so. */
function Size({ work, room }: { work: Work; room: Room }) {
  const { comma, minutes } = useI18n();
  const c = useWords(classWords);
  const lessons = useLessons(work.kind === 'lesson' ? room.subject_id ?? undefined : undefined);
  const exams = useQuery({ queryKey: keys.exams, queryFn: () => api.get<Schemas['ExamOut'][]>('/exams'), enabled: work.kind === 'exam' });
  const lesson = lessons.data?.find((l) => l.id === work.lesson_id);
  const exam = exams.data?.find((e) => e.id === work.exam_id);
  const told = lesson ? [lesson.title, c('parts', { count: lesson.concepts.length }), minutes(lesson.minutes)] : exam ? [exam.title, c('asks', { count: exam.questions }), ...(exam.minutes ? [minutes(exam.minutes)] : [])].filter(Boolean) : [];
  return told.length > 0 ? <p className="text-small text-muted"><bdi>{told[0]}</bdi>{told.slice(1).map((x) => <span key={x}>{comma}{x}</span>)}</p> : null;
}

/** A piece of work as a learner will see it, and the three things that can be done with it. Publishing says first whom it reaches. */
export function PreviewDialog({ room, work: first, onClose }: { room: Room; work: Work; onClose: () => void }) {
  const { t } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const toast = useToast();
  const [work, setWork] = useState(first);
  const out = work.status === 'published';
  const [doing, setDoing] = useState<'see' | 'edit' | 'drop'>(out ? 'edit' : 'see');
  const [title, setTitle] = useState(first.title);
  const [due, setDue] = useState(local(first.due_at));
  const [text, setText] = useState(first.instructions);
  const refresh = () => client.invalidateQueries({ queryKey: keys.classes });
  const publish = useMutation({ mutationFn: () => api.post<Work>(`/assignments/${work.id}/publish`), onSuccess: () => { toast(c('published')); void refresh(); onClose(); } });
  const save = useMutation({ mutationFn: () => api.patch<Work>(`/assignments/${work.id}`, { title: title.trim(), instructions: text.trim(), due_at: due ? new Date(due).toISOString() : null }), onSuccess: (row) => { setWork(row); void refresh(); toast(c('edited')); if (out) onClose(); else setDoing('see'); } });
  const remove = useMutation({ mutationFn: () => api.delete<void>(`/assignments/${work.id}`), onSuccess: () => { void refresh(); onClose(); } });
  const error = publish.error ?? save.error ?? remove.error;
  const names = { see: 'asLearner', edit: 'edit', drop: 'discard' } as const;
  const actions = {
    see: <><Button busy={publish.isPending} onClick={() => publish.mutate()}>{c('publish')}</Button><Button look="quiet" onClick={() => setDoing('edit')}>{c('edit')}</Button><Button look="plain" onClick={() => setDoing('drop')}>{c('discard')}</Button></>,
    edit: <Button busy={save.isPending} disabled={!title.trim()} onClick={() => save.mutate()}>{c('saveEdit')}</Button>,
    drop: <><Button look="danger" busy={remove.isPending} onClick={() => remove.mutate()}>{c('drop')}</Button><Button look="quiet" onClick={() => setDoing('see')}>{t('common.cancel')}</Button></>,
  };
  return (
    <Dialog open onClose={onClose} title={c(names[doing])} footer={actions[doing]}>
      {error ? <ErrorState error={error} /> : null}
      {doing === 'edit' ? (
        <>
          {out ? <Notice tone="info">{c('editShown')}</Notice> : null}
          <TextField label={c('assignTitle')} dir="auto" maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextField label={c('due')} optional type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
          <TextArea label={c('instructions')} optional rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
        </>
      ) : (
        <>
          <div className="well grid gap-1 p-4"><WorkFacts work={work} plain /><Size work={work} room={room} /></div>
          <p className="text-small">{doing === 'drop' ? c('discardSure') : c('reach', { count: room.students.length })}</p>
        </>
      )}
    </Dialog>
  );
}

function Grade({ row, onSaved }: { row: Schemas['SubmissionOut']; onSaved: () => void }) {
  const { percent } = useI18n();
  const c = useWords(classWords);
  const toast = useToast();
  const [score, setScore] = useState(row.status === 'graded' && row.score !== null ? String(Math.round(row.score * 100)) : '');
  const [comment, setComment] = useState(row.comment);
  const value = score.trim() === '' ? null : Number(score);
  const wrong = value !== null && !(value >= 0 && value <= 100);
  const save = useMutation({ mutationFn: () => api.put(`/submissions/${row.id}/grade`, { score: value === null ? null : value / 100, comment: comment.trim() }), onSuccess: () => { toast(c('gradeSaved')); onSaved(); } });
  return (
    <form className="grid gap-3 pb-4 sm:grid-cols-[7rem_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); if (!wrong) save.mutate(); }}>
      <TextField label={c('grade')} inputMode="numeric" dir="ltr" error={wrong ? c('gradeBad') : null} value={score} onChange={(e) => setScore(e.target.value)} />
      <TextField label={c('comment')} optional dir="auto" maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
      <Button type="submit" look="quiet" busy={save.isPending} disabled={wrong}>{c('saveGrade')}</Button>
      {row.score !== null && row.status !== 'graded' ? <p className="text-small text-muted sm:col-span-3">{c('autoScore', { value: percent(row.score) })}</p> : null}
      {save.isError ? <div className="sm:col-span-3"><ErrorState error={save.error} /></div> : null}
    </form>
  );
}

export function SubmissionsDialog({ work, onClose }: { work: Schemas['AssignmentOut']; onClose: () => void }) {
  const { comma, relativeDay, percent } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const key = [...keys.classes, 'submissions', work.id];
  const rows = useQuery({ queryKey: key, queryFn: () => api.get<Schemas['SubmissionOut'][]>(`/assignments/${work.id}/submissions`) });
  return (
    <Dialog open onClose={onClose} title={c('submissions')}>
      <p><bdi className="font-semibold">{work.title}</bdi></p>
      {rows.isError ? <ErrorState error={rows.error} onRetry={() => void rows.refetch()} /> : rows.data?.length === 0 ? <p className="text-muted">{c('nobodyYet')}</p> : (
        <ul className="rule">
          {rows.data?.map((r) => (
            <li key={r.id}>
              <details>
                <summary className="tap flex cursor-pointer items-center justify-between gap-3 py-2"><span className="min-w-0"><bdi className="font-semibold">{r.student.name}</bdi> <span className="text-small text-muted">{relativeDay(r.submitted_at)}{r.late ? `${comma}${c('late')}` : ''}</span></span><span className="text-small">{r.score === null ? c('waiting') : percent(r.score)}</span></summary>
                <Grade row={r} onSaved={() => { void client.invalidateQueries({ queryKey: key }); void client.invalidateQueries({ queryKey: keys.classes }); }} />
              </details>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
