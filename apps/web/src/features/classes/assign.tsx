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

type Room = Schemas['ClassDetail'];

/** A lesson or an exam, with a day to finish by. */
export function AssignDialog({ room, onClose }: { room: Room; onClose: () => void }) {
  const { t } = useI18n();
  const c = useWords(classWords);
  const client = useQueryClient();
  const toast = useToast();
  const subjects = useSubjects();
  const [kind, setKind] = useState<'lesson' | 'exam'>('lesson');
  const [subject, setSubject] = useState(room.subject_id ?? '');
  const [target, setTarget] = useState('');
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [text, setText] = useState('');
  const from = subject || subjects.data?.[0]?.id || '';
  const lessons = useLessons(from);
  const exams = useQuery({ queryKey: keys.exams, queryFn: () => api.get<Schemas['ExamOut'][]>('/exams'), enabled: kind === 'exam' });
  const choices = kind === 'lesson' ? (lessons.data ?? []).map((l) => ({ id: l.id, title: l.title })) : (exams.data ?? []).filter((e) => e.mine && e.subject_id === from).map((e) => ({ id: e.id, title: e.title || t('exam.title') }));
  const chosen = choices.find((c) => c.id === target);
  const save = useMutation({
    mutationFn: async (publish: boolean) => {
      const row = await api.post<Schemas['AssignmentOut']>(`/classes/${room.id}/assignments`, { kind, title: title.trim() || chosen!.title, instructions: text.trim(), due_at: due ? new Date(due).toISOString() : null, lesson_id: kind === 'lesson' ? target : null, exam_id: kind === 'exam' ? target : null });
      return publish ? api.post<Schemas['AssignmentOut']>(`/assignments/${row.id}/publish`) : row;
    },
    onSuccess: (row) => { toast(c(row.status === 'published' ? 'published' : 'savedDraft')); void client.invalidateQueries({ queryKey: keys.classes }); onClose(); },
  });
  return (
    <Dialog open onClose={onClose} title={c('assign')} footer={<><Button disabled={!chosen} busy={save.isPending} onClick={() => save.mutate(true)}>{c('publish')}</Button><Button look="quiet" disabled={!chosen || save.isPending} onClick={() => save.mutate(false)}>{c('saveDraft')}</Button></>}>
      {save.isError ? <ErrorState error={save.error} /> : null}
      <Segmented label={c('kind')} value={kind} onChange={(k) => { setKind(k); setTarget(''); }} options={[{ value: 'lesson', label: c('lesson') }, { value: 'exam', label: c('exam') }]} />
      <SelectField label={c('subject')} value={from} onChange={(e) => { setSubject(e.target.value); setTarget(''); }}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
      {kind === 'exam' && exams.data && choices.length === 0 ? <Notice tone="info" action={<LinkButton look="plain" to={`/exams?subject=${from}`}>{t('exam.create')}</LinkButton>}>{c('examFirst')}</Notice> : (
        <SelectField label={c(kind === 'lesson' ? 'chooseLesson' : 'chooseExam')} value={target} onChange={(e) => setTarget(e.target.value)}><option value="" />{choices.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</SelectField>
      )}
      <TextField label={c('due')} optional type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
      <TextField label={c('assignTitle')} optional dir="auto" maxLength={160} placeholder={chosen?.title} value={title} onChange={(e) => setTitle(e.target.value)} />
      <TextArea label={c('instructions')} optional rows={2} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="text-small text-muted">{c('publishHint')}</p>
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
      {rows.isError ? <ErrorState error={rows.error} /> : rows.data?.length === 0 ? <p className="text-muted">{c('nobodyYet')}</p> : (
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
