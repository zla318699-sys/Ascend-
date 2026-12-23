import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api, ApiError } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { OptionCards } from '@/ui/choice';
import { Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { PageTitle } from '@/ui/text';

type Exam = Schemas['ExamOut'];
type Focus = Exam['focus'];

function CreateExam({ open, onClose, subject }: { open: boolean; onClose: () => void; subject: string | null }) {
  const { t, number, minutes: say } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const subjects = useSubjects();
  const [subjectId, setSubjectId] = useState(subject ?? '');
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(20);
  const [count, setCount] = useState(10);
  const [focus, setFocus] = useState<Focus>('balanced');
  const chosen = subjectId || subjects.data?.[0]?.id || '';
  const make = useMutation({
    mutationFn: () => api.post<Exam>('/exams', { subject_id: chosen, title: title.trim(), minutes, count, focus }),
    onSuccess: (exam) => { if (exam.questions < exam.requested) toast(t('exam.fewer', { questions: t('exam.questions', { count: exam.questions }) }), 'info'); void client.invalidateQueries({ queryKey: keys.exams }); onClose(); },
  });
  const small = make.error instanceof ApiError && make.error.code === 'bank_too_small';
  return (
    <Dialog open={open} onClose={onClose} title={t('exam.create')} footer={<Button busy={make.isPending} disabled={!chosen} onClick={() => make.mutate()}>{t('exam.create')}</Button>}>
      {small ? <Notice tone="warning" live>{t('exam.bankSmall')}</Notice> : make.isError ? <ErrorState error={make.error} /> : null}
      <SelectField label={t('exam.subject')} value={chosen} onChange={(e) => setSubjectId(e.target.value)}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
      <OptionCards label={t('exam.focus')} value={focus} onChange={setFocus} options={[{ value: 'balanced', label: t('exam.balanced') }, { value: 'past_exams', label: t('exam.pastExams') }, { value: 'weak', label: t('exam.weak') }]} />
      <div className="grid grid-cols-2 gap-3">
        <SelectField label={t('exam.count')} value={count} onChange={(e) => setCount(Number(e.target.value))}>{[5, 10, 15, 20, 30, 40, 60].map((n) => <option key={n} value={n}>{number(n)}</option>)}</SelectField>
        <SelectField label={t('exam.minutes')} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[10, 15, 20, 30, 45, 60, 90, 120, 180].map((n) => <option key={n} value={n}>{say(n)}</option>)}</SelectField>
      </div>
      <TextField label={t('plan.examTitle')} optional dir="auto" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
    </Dialog>
  );
}

export function Exams() {
  const { t, minutes, percent, relativeDay } = useI18n();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const subjects = useSubjects();
  const [creating, setCreating] = useState(params.has('subject'));
  const [starting, setStarting] = useState<Exam | null>(null);
  const exams = useQuery({ queryKey: keys.exams, queryFn: () => api.get<Exam[]>('/exams') });
  const begin = useMutation({ mutationFn: (id: string) => api.post<Schemas['ExamAttemptOut']>(`/exams/${id}/attempts`), onSuccess: (paper) => { client.setQueryData(['paper', paper.id], paper); void navigate(`/exams/attempt/${paper.id}`); } });
  const remove = useMutation({ mutationFn: (id: string) => api.delete<void>(`/exams/${id}`), onSuccess: () => client.invalidateQueries({ queryKey: keys.exams }) });
  const subject = (id: string) => subjects.data?.find((s) => s.id === id)?.title ?? '';
  const name = (e: Exam) => e.title || t('exam.untitled', { subject: subject(e.subject_id) });
  return (
    <div className="grid gap-7">
      <PageTitle title={t('exam.title')} hint={t('exam.hint')} action={<Button onClick={() => setCreating(true)}>{t('exam.create')}</Button>} />
      {exams.isPending ? <LoadingBlock lines={3} /> : exams.isError ? <ErrorState error={exams.error} onRetry={() => void exams.refetch()} /> : exams.data.length === 0 ? <EmptyState title={t('exam.none')} hint={t('exam.noneHint')} /> : (
        <ul className="rule">
          {exams.data.map((e) => (
            <li key={e.id} className="grid gap-3 py-5 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="grid min-w-0 gap-1">
                <h2 className="flex flex-wrap items-center gap-2 font-title text-lead"><bdi>{name(e)}</bdi>{e.mine ? null : <Chip tone="info">{t('exam.shared')}</Chip>}{e.ratio === null ? null : <Chip tone={e.ratio! >= 0.8 ? 'success' : e.ratio! >= 0.5 ? 'due' : 'error'}>{percent(e.ratio!)}</Chip>}</h2>
                <p className="text-small text-muted"><bdi>{subject(e.subject_id)}</bdi>، {t('exam.questions', { count: e.questions })}، {minutes(e.minutes)}، {relativeDay(e.created_at)}</p>
              </div>
              <div className="flex items-center gap-1">
                {e.status === 'running' ? <Button busy={begin.isPending} onClick={() => begin.mutate(e.id)}>{t('exam.resume')}</Button> : <>
                  {e.attempt_id ? <LinkButton look="quiet" to={`/exams/attempt/${e.attempt_id}`}>{t('exam.result')}</LinkButton> : null}
                  <Button look={e.attempt_id ? 'plain' : 'quiet'} onClick={() => setStarting(e)}>{t(e.attempt_id ? 'exam.again' : 'exam.begin')}</Button>
                </>}
                {e.mine && e.status !== 'running' ? <IconButton label={`${t('exam.delete')}: ${name(e)}`} disabled={remove.isPending} onClick={() => remove.mutate(e.id)}><Trash2 size={18} aria-hidden /></IconButton> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <CreateExam key={params.get('subject') ?? ''} open={creating} onClose={() => setCreating(false)} subject={params.get('subject')} />
      <Dialog open={starting !== null} onClose={() => setStarting(null)} title={t('exam.before')} footer={<Button busy={begin.isPending} onClick={() => begin.mutate(starting!.id)}>{t('exam.begin')}</Button>}>
        {begin.isError ? <ErrorState error={begin.error} /> : null}
        {starting ? <p><strong><bdi>{name(starting)}</bdi></strong>، {t('exam.questions', { count: starting.questions })}، {minutes(starting.minutes)}.</p> : null}
        <p className="text-muted">{t('exam.beforeHint')}</p>
      </Dialog>
    </div>
  );
}
