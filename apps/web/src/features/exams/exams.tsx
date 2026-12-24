import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Timer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api, ApiError } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Ring } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { OptionCards } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { SelectField, TextField } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { Tile } from '@/ui/tile';
import { ReadinessCentre, useReadiness } from './readiness';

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

const own = words({ papers: 'امتحاناتك', running: 'لسه شغّال والوقت بيعد', fresh: 'مستني تبدأه' }, { papers: 'Your exams', running: 'Still running, and so is the clock', fresh: 'Ready when you are' });

export function Exams() {
  const { comma, t, minutes, percent, relativeDay } = useI18n();
  const say = useWords(own);
  const client = useQueryClient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const subjects = useSubjects();
  // A suggestion that says "try an exam" opens the form. A subject alone only shows how ready its learner is.
  const [creating, setCreating] = useState<string | null>(params.has('new') ? params.get('subject') ?? '' : null);
  const [starting, setStarting] = useState<Exam | null>(null);
  // The papers stand below the readiness, so they come with it and are not pushed down by it.
  const above = useReadiness().isPending;
  const exams = useQuery({ queryKey: keys.exams, queryFn: () => api.get<Exam[]>('/exams') });
  const begin = useMutation({ mutationFn: (id: string) => api.post<Schemas['ExamAttemptOut']>(`/exams/${id}/attempts`), onSuccess: (paper) => { client.setQueryData(['paper', paper.id], paper); void navigate(`/exams/attempt/${paper.id}`); } });
  const remove = useMutation({ mutationFn: (id: string) => api.delete<void>(`/exams/${id}`), onSuccess: () => client.invalidateQueries({ queryKey: keys.exams }) });
  const subject = (id: string) => subjects.data?.find((s) => s.id === id)?.title ?? '';
  const name = (e: Exam) => e.title || t('exam.untitled', { subject: subject(e.subject_id) });
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="hourglass" word="Exam" title={t('exam.title')} hint={t('exam.hint')} action={<Button onClick={() => setCreating('')}>{t('exam.create')}</Button>} />
      {subjects.data?.length === 0 ? null : <ReadinessCentre first={params.get('subject')} onDate={(id) => void navigate(`/plan?add=exam&subject=${id}`)} onTry={setCreating} />}
      {above ? null : exams.isPending ? <LoadingBlock lines={3} /> : exams.isError ? <ErrorState error={exams.error} onRetry={() => void exams.refetch()} /> : exams.data.length === 0 ? <Tile className="p-2"><EmptyState drawing={<Sketch name="plot" show />} title={t('exam.none')} hint={t('exam.noneHint')} /></Tile> : (
        <section className="grid gap-3"><h2 className="px-1 text-heading">{say('papers')}</h2>
        <ul className="bento @3xl/page:grid-cols-2">
          {exams.data.map((e) => (
            <li key={e.id} className="tile ink-room grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 p-4 @3xl/page:p-5">
              {e.ratio === null ? <span aria-hidden className={cx('well grid size-14 place-items-center rounded-full', e.status === 'running' && 'text-icon-accent')}><Timer size={22} /></span> : <Ring size={56} value={e.ratio!} label={percent(e.ratio!)}>{percent(e.ratio!)}</Ring>}
              <div className="grid min-w-0 gap-0.5">
                <h3 className="flex flex-wrap items-center gap-2 font-title text-lead"><bdi>{name(e)}</bdi>{e.mine ? null : <Chip tone="info">{t('exam.shared')}</Chip>}</h3>
                <p className="text-small text-muted"><bdi>{subject(e.subject_id)}</bdi>{comma}{t('exam.questions', { count: e.questions })}{comma}{minutes(e.minutes)}{comma}{relativeDay(e.created_at)}</p>
                {e.status === 'running' ? <p className="text-small font-semibold">{say('running')}</p> : e.ratio === null ? <p className="text-small">{say('fresh')}</p> : null}
              </div>
              <div className="col-span-2 flex items-center gap-1.5">
                {e.status === 'running' ? <Button busy={begin.isPending} onClick={() => begin.mutate(e.id)}>{t('exam.resume')}</Button> : <>
                  {e.attempt_id ? <LinkButton look="quiet" to={`/exams/attempt/${e.attempt_id}`}>{t('exam.result')}</LinkButton> : null}
                  <Button look={e.attempt_id ? 'plain' : 'quiet'} onClick={() => setStarting(e)}>{t(e.attempt_id ? 'exam.again' : 'exam.begin')}</Button>
                </>}
                {e.mine && e.status !== 'running' ? <IconButton label={`${t('exam.delete')}: ${name(e)}`} className="ms-auto" disabled={remove.isPending} onClick={() => remove.mutate(e.id)}><Trash2 size={18} aria-hidden /></IconButton> : null}
              </div>
            </li>
          ))}
        </ul></section>
      )}
      <CreateExam key={creating ?? 'closed'} open={creating !== null} onClose={() => setCreating(null)} subject={creating} />
      <Dialog open={starting !== null} onClose={() => setStarting(null)} title={t('exam.before')} footer={<Button busy={begin.isPending} onClick={() => begin.mutate(starting!.id)}>{t('exam.begin')}</Button>}>
        {begin.isError ? <ErrorState error={begin.error} /> : null}
        {starting ? <p><strong><bdi>{name(starting)}</bdi></strong>{comma}{t('exam.questions', { count: starting.questions })}{comma}{minutes(starting.minutes)}.</p> : null}
        <p className="text-muted">{t('exam.beforeHint')}</p>
      </Dialog>
    </div>
  );
}
