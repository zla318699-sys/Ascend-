import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileCheck2, Trash2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api, ApiError } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { Ring } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { OptionCards, Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock, Notice, useToast } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { SelectField, TextField } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { Thing } from '@/ui/thing';
import { Tile } from '@/ui/tile';
import { ReadinessCentre, useReadiness } from './readiness';

const SourceDrawer = lazy(() => import('@/features/library/source-drawer'));

type Exam = Schemas['ExamOut'];
type Focus = Exam['focus'];
const own = words({
  practice: 'امتحانات التدريب', practiceHint: 'أسئلتها معمولة من ملفاتك ودروسك، ومش أسئلة امتحان أصلية.', running: 'لسه شغّال والوقت بيعد', open: 'مفتوح، ومستنيك', fresh: 'مستني تبدأه',
  time: 'الوقت', timed: 'بوقت', free: 'من غير وقت', freeHint: 'سيبه وارجعله، وسلّمه لما تخلص.', start: 'ابدأ', startAgain: 'أعده',
  made: { extracted: '{count} من ملفاتك', teacher: '{count} مكتوبين بالإيد', starter: '{count} من مقدمات ASCEND' },
  ruleClock: 'الوقت بيبدأ لما تدوس، وبيعد على السيرفر حتى لو قفلت الصفحة.', ruleEnd: 'لما يخلص، الامتحان بيتسلّم لوحده باللي اتحفظ.', ruleFree: 'مفيش وقت بيعد. سيبه وارجعله، وسلّمه لما تخلص.', ruleSaved: 'إجاباتك بتتحفظ أول بأول. لو النت قطع بتفضل على الجهاز، وتتبعت لما يرجع.', ruleKey: 'الحلول بتظهر بعد التسليم بس.',
}, {
  practice: 'Practice exams', practiceHint: 'Their questions are made from your files and lessons. None is a question of a real paper.', running: 'Still running, and so is the clock', open: 'Open, and waiting for you', fresh: 'Ready when you are',
  time: 'Time', timed: 'With a clock', free: 'No clock', freeHint: 'Leave it and come back. Hand it in when you are done.', start: 'Begin', startAgain: 'Take it again',
  made: { extracted: '{count} from your files', teacher: '{count} written by hand', starter: '{count} from introductions by ASCEND' },
  ruleClock: 'The clock starts when you press, and runs on the server even when the page is closed.', ruleEnd: 'When it ends, the exam is handed in by itself with what was saved.', ruleFree: 'There is no clock. Leave it and come back, and hand it in when you are done.', ruleSaved: 'Your answers are saved as you go. Without a connection they stay on the device and are sent when it is back.', ruleKey: 'The solutions are shown after you hand it in, and not before.',
});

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
  const [clocked, setClocked] = useState<'timed' | 'free'>('timed');
  const words = useWords(own);
  const chosen = subjectId || subjects.data?.[0]?.id || '';
  const make = useMutation({
    mutationFn: () => api.post<Exam>('/exams', { subject_id: chosen, title: title.trim(), minutes: clocked === 'timed' ? minutes : null, count, focus }),
    onSuccess: (exam) => { if (exam.questions < exam.requested) toast(t('exam.fewer', { questions: t('exam.questions', { count: exam.questions }) }), 'info'); void client.invalidateQueries({ queryKey: keys.exams }); onClose(); },
  });
  const small = make.error instanceof ApiError && make.error.code === 'bank_too_small';
  return (
    <Dialog open={open} onClose={onClose} title={t('exam.create')} footer={<Button busy={make.isPending} disabled={!chosen} onClick={() => make.mutate()}>{t('exam.create')}</Button>}>
      {small ? <Notice tone="warning" live>{t('exam.bankSmall')}</Notice> : make.isError ? <ErrorState error={make.error} /> : null}
      {subjects.isError ? <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} /> : null}
      <SelectField label={t('exam.subject')} disabled={!chosen} value={chosen} onChange={(e) => setSubjectId(e.target.value)}>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
      <OptionCards label={t('exam.focus')} value={focus} onChange={setFocus} options={[{ value: 'balanced', label: t('exam.balanced') }, { value: 'past_exams', label: t('exam.pastExams') }, { value: 'weak', label: t('exam.weak') }]} />
      <SelectField label={t('exam.count')} value={count} onChange={(e) => setCount(Number(e.target.value))}>{[5, 10, 15, 20, 30, 40, 60].map((n) => <option key={n} value={n}>{number(n)}</option>)}</SelectField>
      <Segmented label={words('time')} value={clocked} onChange={setClocked} options={[{ value: 'timed', label: words('timed') }, { value: 'free', label: words('free') }]} />
      {clocked === 'timed' ? <SelectField label={t('exam.minutes')} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[10, 15, 20, 30, 45, 60, 90, 120, 180].map((n) => <option key={n} value={n}>{say(n)}</option>)}</SelectField> : <p className="text-small text-muted">{words('freeHint')}</p>}
      <TextField label={t('plan.examTitle')} optional dir="auto" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
    </Dialog>
  );
}

/** What someone agrees to before the first question. The sand is for a clock that will run. */
function Before({ exam, name }: { exam: Exam; name: string }) {
  const { comma, t, minutes } = useI18n();
  const say = useWords(own);
  const rules = exam.minutes ? ['ruleClock', 'ruleEnd', 'ruleSaved', 'ruleKey'] as const : ['ruleFree', 'ruleSaved', 'ruleKey'] as const;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="grid gap-2"><p><strong><bdi>{name}</bdi></strong>{comma}{t('exam.questions', { count: exam.questions })}{comma}{exam.minutes ? minutes(exam.minutes) : say('free')}.</p><ul className="grid list-disc gap-1.5 ps-5 text-small text-muted">{rules.map((r) => <li key={r}>{say(r)}</li>)}</ul></div>
      {exam.minutes ? <Thing name="hourglass" sizes="5rem" className="w-20" /> : null}
    </div>
  );
}

const MADE = ['extracted', 'teacher', 'starter'] as const;
/** The learner's own papers for practice: what each is made of, and the one thing to do with it next. */
function Papers({ exams, subject, onBegin, onStart, onRemove, busy }: { exams: Exam[]; subject: (id: string) => string; onBegin: (id: string) => void; onStart: (exam: Exam) => void; onRemove: (id: string) => void; busy: boolean }) {
  const { comma, t, minutes, percent, relativeDay, number } = useI18n();
  const say = useWords(own);
  const name = (e: Exam) => e.title || t('exam.untitled', { subject: subject(e.subject_id) });
  return (
    <section className="grid grid-cols-1 gap-3"><div className="px-1"><h2 className="text-heading">{say('practice')}</h2><p className="text-small text-muted">{say('practiceHint')}</p></div>
      <ul aria-label={say('practice')} className="rule tile ink-room overflow-clip">
        {exams.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 @3xl/page:px-5">
            {e.ratio === null ? <span aria-hidden className={cx('grid size-12 shrink-0 place-items-center rounded-full bg-sunken', e.status === 'running' ? 'text-icon-accent' : 'text-icon-muted')}><FileCheck2 size={21} /></span> : <Ring size={48} value={e.ratio!} label={percent(e.ratio!)}>{percent(e.ratio!)}</Ring>}
            <div className="min-w-0 flex-[1_1_min(13rem,100%)]">
              <h3 className="flex flex-wrap items-center gap-2 font-semibold"><bdi>{name(e)}</bdi>{e.mine ? null : <Chip tone="info">{t('exam.shared')}</Chip>}</h3>
              <p className="text-small text-muted"><bdi>{subject(e.subject_id)}</bdi>{comma}{t('exam.questions', { count: e.questions })}{comma}{e.minutes ? minutes(e.minutes) : say('free')}{comma}{relativeDay(e.created_at)}</p>
              <p className="text-small text-muted">{MADE.filter((m) => e.made_of[m] > 0).map((m) => say(`made.${m}`, { count: number(e.made_of[m]) })).join(comma)}</p>
              {e.status === 'running' ? <p className="text-small font-semibold">{say(e.minutes ? 'running' : 'open')}</p> : e.ratio === null ? <p className="text-small">{say('fresh')}</p> : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {e.status === 'running' ? <Button busy={busy} onClick={() => onBegin(e.id)}>{t('exam.resume')}</Button> : <>
                {e.attempt_id ? <LinkButton look="quiet" to={`/exams/attempt/${e.attempt_id}`}>{t('exam.result')}</LinkButton> : null}
                <Button look={e.attempt_id ? 'plain' : 'quiet'} onClick={() => onStart(e)}>{say(e.attempt_id ? 'startAgain' : 'start')}</Button>
              </>}
              {e.mine && e.status !== 'running' ? <IconButton label={`${t('exam.delete')}: ${name(e)}`} onClick={() => onRemove(e.id)}><Trash2 size={18} aria-hidden /></IconButton> : null}
            </div>
          </li>
        ))}
      </ul></section>
  );
}

export function Exams() {
  const { t } = useI18n();
  const say = useWords(own);
  const client = useQueryClient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { permissions } = useAccount();
  const subjects = useSubjects();
  // A suggestion that says "try an exam" opens the form. A subject alone only shows how ready its learner is.
  const [creating, setCreating] = useState<string | null>(params.has('new') ? params.get('subject') ?? '' : null);
  const [starting, setStarting] = useState<Exam | null>(null);
  // The papers stand between the parts of the readiness, so each waits for the other and neither is pushed down.
  const above = useReadiness().isPending;
  const exams = useQuery({ queryKey: keys.exams, queryFn: () => api.get<Exam[]>('/exams') });
  const begin = useMutation({ mutationFn: (id: string) => api.post<Schemas['ExamAttemptOut']>(`/exams/${id}/attempts`), onSuccess: (paper) => { client.setQueryData(['paper', paper.id], paper); void client.invalidateQueries({ queryKey: keys.exams }); void navigate(`/exams/attempt/${paper.id}`); } });
  const remove = useMutation({ mutationFn: (id: string) => api.delete<void>(`/exams/${id}`), onSuccess: () => client.invalidateQueries({ queryKey: keys.exams }) });
  const subject = (id: string) => subjects.data?.find((s) => s.id === id)?.title ?? '';
  const papers = above ? null : exams.isPending ? <LoadingBlock lines={3} /> : exams.isError ? <ErrorState error={exams.error} onRetry={() => void exams.refetch()} />
    : exams.data.length === 0 ? <Tile className="p-2"><EmptyState drawing={<Sketch name="plot" show />} title={t('exam.none')} hint={t('exam.noneHint')} /></Tile>
      : <Papers exams={exams.data} subject={subject} busy={begin.isPending} onBegin={(id) => begin.mutate(id)} onStart={setStarting} onRemove={(id) => remove.mutate(id)} />;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="chest" title={t('exam.title')} hint={t('exam.hint')} action={<Button onClick={() => setCreating('')}>{t('exam.create')}</Button>} />
      {subjects.data?.length === 0 ? papers : <ReadinessCentre waiting={exams.isPending} first={params.get('subject')} onDate={(id) => void navigate(`/plan?add=exam&subject=${id}`)} onTry={setCreating}>{papers}</ReadinessCentre>}
      <CreateExam key={creating ?? 'closed'} open={creating !== null} onClose={() => setCreating(null)} subject={creating} />
      <Dialog open={starting !== null} onClose={() => setStarting(null)} title={t('exam.before')} footer={<Button busy={begin.isPending} onClick={() => begin.mutate(starting!.id)}>{starting?.minutes ? t('exam.begin') : say('start')}</Button>}>
        {begin.isError ? <ErrorState error={begin.error} /> : null}
        {starting ? <Before exam={starting} name={starting.title || t('exam.untitled', { subject: subject(starting.subject_id) })} /> : null}
      </Dialog>
      <Suspense fallback={null}><SourceDrawer manage={permissions.includes('library.manage')} /></Suspense>
    </div>
  );
}
