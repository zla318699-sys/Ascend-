import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flag, Hourglass, LayoutGrid } from 'lucide-react';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, ApiError } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { dropDevice, readDevice, writeDevice } from '@/api/offline';
import { refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Actions, FocusFrame } from '@/app/focus';
import { PageProblem } from '@/app/problem';
import { AnswerForm, isFilled, Stem, type Answer } from '@/features/study/question';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, useToast } from '@/ui/feedback';
import { Pieces } from '@/ui/progress';
import { secondsLeft, spokenMinutes, type Anchor } from './countdown';
import { Result } from './result';

type Paper = Schemas['ExamAttemptOut'];
const own = words({ free: 'من غير وقت', back: 'إجابات كانت على الجهاز رجعت واتبعتت.' }, { free: 'No clock', back: 'Answers that were still on this device are back and have been sent.' });
/** What the server has not confirmed yet. It outlives the page, and not the account on this device. */
interface Unsent { answers: Record<string, Answer>; flags: string[] }
const unsent = (id: string) => `exam.${id}`;

/** Seconds left on the server's clock, counted here without looking at the time of day. Null for a paper that has no clock. */
function useCountdown(paper: Paper, onEnd: () => void): number | null {
  const [anchor] = useState<Anchor | null>(() => (paper.remaining_seconds === null ? null : { remaining: paper.remaining_seconds, at: performance.now() }));
  const [left, setLeft] = useState(paper.remaining_seconds);
  const ended = useRef(false);
  useEffect(() => {
    if (!anchor) return;
    const tick = () => {
      const now = secondsLeft(anchor, performance.now());
      setLeft(now);
      if (now === 0 && !ended.current) { ended.current = true; onEnd(); }
    };
    const timer = setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [anchor, onEnd]);
  return left;
}

function Running({ paper }: { paper: Paper }) {
  const { comma, t, clock, number, minutes } = useI18n();
  const say = useWords(own);
  const client = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const [answers, setAnswers] = useState<Record<string, Answer>>(paper.answers as Record<string, Answer>);
  const [flags, setFlags] = useState<string[]>(paper.flags);
  const [at, setAt] = useState(0);
  const [map, setMap] = useState(false);
  const [asking, setAsking] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const key = ['paper', paper.id];
  const close = useMutation({
    mutationFn: async () => { await flush(); return api.post<Paper>(`/exam-attempts/${paper.id}/submit`); },
    onSuccess: async (closed) => { await keepNewest(client, key, closed); refreshProgress(client); },
  });
  const save = useMutation({
    mutationFn: (change: { answers: Record<string, Answer>; flags: string[] }) => api.put<Schemas['SavedOut']>(`/exam-attempts/${paper.id}/answers`, change),
    // One request at a time and in order, so an older answer never overwrites a newer one.
    scope: { id: `paper-${paper.id}` },
    retry: (count, error) => !(error instanceof ApiError) && count < 30,
    retryDelay: (n) => Math.min(10_000, 1000 * 2 ** n),
    networkMode: 'always',
    onError: (error) => { if (error instanceof ApiError && error.code === 'exam_closed') { toast(t('exam.closed'), 'info'); void client.invalidateQueries({ queryKey: key }); } },
  });
  const pending = useRef<Record<string, Answer>>({});
  // Everything since the last answer of the server, also what is on its way.
  const held = useRef<Record<string, Answer>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { mutateAsync } = save;
  const latestFlags = useRef(flags);
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const change = pending.current;
    if (Object.keys(change).length === 0) return;
    pending.current = {};
    await mutateAsync({ answers: change, flags: latestFlags.current }).then(() => { if (Object.keys(pending.current).length === 0) { held.current = {}; void dropDevice(unsent(paper.id)); } }, () => undefined);
  }, [mutateAsync, paper.id]);
  // A page that was closed while there was no network left its answers on the device. They come back, and go.
  const comeBack = useEffectEvent((kept: Unsent | undefined) => {
    if (!kept || Object.keys(kept.answers).length === 0) return;
    setAnswers((a) => ({ ...a, ...kept.answers })); setFlags(kept.flags); latestFlags.current = kept.flags;
    pending.current = { ...kept.answers, ...pending.current };
    void flush().then(() => toast(say('back'), 'info'));
  });
  useEffect(() => { let here = true; void readDevice<Unsent>(unsent(paper.id)).then((kept) => { if (here) comeBack(kept); }); return () => { here = false; }; }, [paper.id]);
  useEffect(() => {
    const hide = () => { if (document.hidden) void flush(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); void flush(); };
  }, [flush]);
  const end = useCallback(() => { void flush().then(() => client.invalidateQueries({ queryKey: ['paper', paper.id] })); toast(t('exam.closed'), 'info'); }, [flush, client, paper.id, toast, t]);
  const left = useCountdown(paper, end);
  const [atOpen] = useState(paper.remaining_seconds);
  const spoken = left === null || atOpen === null ? null : spokenMinutes(atOpen, left);

  const question = paper.questions[at]!;
  const filled = (id: string) => { const q = paper.questions.find((x) => x.id === id)!; return isFilled(q.kind, answers[id] ?? {}); };
  const change = (answer: Answer) => {
    setAnswers((a) => ({ ...a, [question.id]: answer }));
    pending.current[question.id] = answer;
    held.current = { ...held.current, [question.id]: answer };
    void writeDevice(unsent(paper.id), { answers: held.current, flags: latestFlags.current } satisfies Unsent);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 600);
  };
  const flag = () => {
    const next = flags.includes(question.id) ? flags.filter((f) => f !== question.id) : [...flags, question.id];
    setFlags(next);
    latestFlags.current = next;
    save.mutate({ answers: pending.current, flags: next });
    pending.current = {};
  };
  const go = (next: number) => { setAt(next); setMap(false); window.scrollTo({ top: 0 }); requestAnimationFrame(() => top.current?.focus({ preventScroll: true })); };
  const empty = paper.questions.filter((q) => !filled(q.id)).length;
  const flagged = flags.includes(question.id);
  const last = at === paper.questions.length - 1;
  return (
    <FocusFrame onLeave={() => void flush().then(() => navigate('/exams'))} leaveLabel={t('study.leave')}
      progress={<Pieces pieces={paper.questions.map((q, i) => (i === at ? 'now' : filled(q.id) ? 'done' : 'left'))} label={t('study.progress', { done: number(paper.questions.length - empty), total: number(paper.questions.length) })} />}
      end={<>{left === null ? <span className="px-1 text-small text-muted">{say('free')}</span> : <span role="timer" aria-label={t('exam.timeLeft', { time: clock(left) })} className={cx('flex min-w-16 items-center justify-center gap-1.5 font-semibold tabular-nums', left < 60 ? 'text-error-text' : left < 300 && 'text-warning-text')}><Hourglass size={16} aria-hidden className="max-[26rem]:hidden" />{clock(left)}</span>}<IconButton label={t('exam.map')} onClick={() => setMap(true)}><LayoutGrid size={20} aria-hidden /></IconButton></>}>
      <p role="status" className="sr-only">{spoken ? t('exam.timeLeft', { time: minutes(spoken) }) : ''}</p>
      <div key={question.id} ref={top} tabIndex={-1} className="appear flex flex-1 flex-col outline-none">
        <div className="grid gap-6">
          <p className="text-small text-muted">{t('exam.question', { current: at + 1, total: paper.questions.length })}</p>
          <Stem text={question.stem} />
          <AnswerForm question={question} value={answers[question.id] ?? {}} onChange={change} />
          <button type="button" aria-pressed={flagged} onClick={flag} className="tap inline-flex w-fit items-center gap-2 rounded-control pe-3 text-small hover:underline"><Flag size={20} aria-hidden fill={flagged ? 'var(--accent)' : 'none'} className="text-icon-accent" />{t(flagged ? 'exam.flagged' : 'exam.flag')}</button>
        </div>
        <Actions note={<span role="status">{save.isError || save.failureCount > 0 ? t('exam.notSaved') : save.isPending ? t('exam.saving') : t('exam.saved')}</span>}>
          <div className="flex gap-2.5 tiny:flex-wrap">
            {last ? <Button className="flex-1" onClick={() => setAsking(true)}>{t('exam.submit')}</Button> : <Button className="flex-1" onClick={() => go(at + 1)}>{t('exam.next')}</Button>}
            <Button look="quiet" disabled={at === 0} onClick={() => go(at - 1)}>{t('exam.prev')}</Button>
          </div>
        </Actions>
      </div>
      <Dialog open={map} onClose={() => setMap(false)} title={t('exam.map')} footer={<Button onClick={() => { setMap(false); setAsking(true); }}>{t('exam.submit')}</Button>}>
        <ol className="grid grid-cols-5 gap-2 sm:grid-cols-8">
          {paper.questions.map((q, i) => <li key={q.id}><button type="button" onClick={() => go(i)} aria-current={i === at || undefined} aria-label={`${t('exam.question', { current: i + 1, total: paper.questions.length })}${comma}${t(filled(q.id) ? 'exam.answered' : 'exam.unanswered')}${flags.includes(q.id) ? `${comma}${t('exam.flagged')}` : ''}`} className={cx('tap relative grid w-full place-items-center rounded-control border', filled(q.id) ? 'border-primary bg-primary text-on-primary' : 'border-line-strong bg-surface', i === at && 'outline-3 outline-offset-2 outline-focus')}>{number(i + 1)}{flags.includes(q.id) ? <span aria-hidden className="absolute end-1 top-1 size-2 rounded-full bg-accent" /> : null}</button></li>)}
        </ol>
      </Dialog>
      <Dialog open={asking} onClose={() => setAsking(false)} title={t('exam.submit')} footer={<><Button busy={close.isPending} onClick={() => close.mutate()}>{t('exam.submit')}</Button><Button look="quiet" onClick={() => setAsking(false)}>{t('exam.keepGoing')}</Button></>}>
        {close.isError ? <ErrorState error={close.error} /> : null}
        <p>{t('exam.submitHint', { count: empty })}</p>
      </Dialog>
    </FocusFrame>
  );
}

export function PaperPage() {
  const { attemptId = '' } = useParams();
  const { t } = useI18n();
  const navigate = useNavigate();
  const paper = useQuery({ queryKey: ['paper', attemptId], queryFn: () => api.get<Paper>(`/exam-attempts/${attemptId}`), staleTime: Infinity });
  if (paper.data?.status === 'running') return <Running key={paper.data.id} paper={paper.data} />;
  return (
    <FocusFrame onLeave={() => void navigate('/exams')} leaveLabel={t('common.close')} progress={<span className="flex-1" />}>
      {paper.isPending ? <LoadingBlock lines={5} /> : paper.isError ? <PageProblem error={paper.error} onRetry={() => void paper.refetch()} /> : <Result paper={paper.data} />}
    </FocusFrame>
  );
}
