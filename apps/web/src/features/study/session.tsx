import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { NotebookPen } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode, lazy, Suspense } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, ApiError, OfflineError } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { newId } from '@/api/id';
import { keys, refreshProgress, usePlant, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Actions, FocusFrame } from '@/app/focus';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { toConcepts } from '@/plant/from-api';
import { LeafGrowth } from '@/plant/growth';
import { PlantWindow } from '@/plant/plant';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { Chip, ErrorState, LoadingBlock, Notice, useErrorText, useToast } from '@/ui/feedback';
import { Dialog } from '@/ui/dialog';
import { TextArea } from '@/ui/field';
import { Pieces, type Piece } from '@/ui/progress';
import { Tile } from '@/ui/tile';
import { Prose } from '@/ui/text';
import { cx } from '@/ui/cx';
import { useWide } from '@/ui/use-wide';
import { FeedbackDetails, verdictKey } from './feedback';
import { Notes } from './notes';
import { AnswerForm, ConfidencePicker, isFilled, nothing, Stem, type Answer, type Confidence } from './question';
import { SourceLine } from './source';
import { useElapsed } from './use-elapsed';
import { Visual } from './visual/visual';

const SeeIt = lazy(() => import('@/features/studio/see-it'));
import { dirOf } from '@/ui/direction';

type Session = Schemas['SessionOut'];
type Action = Schemas['ActionIn'];
type Send = (kind: Action['kind'], more?: Partial<Action>) => void;

function useSession(id: string) {
  const client = useQueryClient();
  const toast = useToast();
  const text = useErrorText();
  const { t } = useI18n();
  const session = useQuery({ queryKey: keys.session(id), queryFn: () => api.get<Session>(`/study-sessions/${id}`), staleTime: 0 });
  const act = useMutation({
    mutationFn: (action: Action) => api.post<Session>(`/study-sessions/${id}/actions`, action),
    // The same client_id goes out again, so the server never counts an answer twice.
    retry: (count, error) => error instanceof OfflineError && count < 5,
    retryDelay: (n) => Math.min(8000, 700 * 2 ** n),
    networkMode: 'always',
    onSuccess: async (next) => {
      await keepNewest(client, keys.session(id), next);
      if (next.step === 'summary') refreshProgress(client);
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.code === 'out_of_date' || error.code === 'wrong_step')) {
        toast(t('study.moved'), 'info');
        void client.invalidateQueries({ queryKey: keys.session(id) });
      } else toast(text(error), 'error');
    },
  });
  const send: Send = (kind, more = {}) => {
    const now = client.getQueryData<Session>(keys.session(id));
    if (now && !act.isPending) act.mutate({ client_id: newId(), version: now.version, kind, claimed: [], ...more } as Action);
  };
  return { session, act, send };
}

interface StepProps { session: Session; send: Send; busy: boolean }

function Example({ text, open }: { text: string; open: boolean }) {
  const { t } = useI18n();
  if (!text) return null;
  const body = <p dir={dirOf(text)} className="measure">{text}</p>;
  return open ? <section className="well px-5 py-4"><h2 className="mb-1 text-small font-semibold text-muted">{t('study.example')}</h2>{body}</section>
    : <details className="well px-5"><summary className="tap flex items-center font-semibold">{t('study.example')}</summary><div className="pb-4">{body}</div></details>;
}

const STYLES = ['simple', 'example', 'analogy', 'steps'] as const;
const styleKey = { simple: 'study.styleSimple', example: 'study.styleExample', analogy: 'study.styleAnalogy', steps: 'study.styleSteps' } as const;

function Rephrase({ sessionId }: { sessionId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ask = useMutation({ mutationFn: (style: (typeof STYLES)[number]) => api.post<Schemas['RephraseOut']>(`/study-sessions/${sessionId}/rephrase`, { style }), onSuccess: () => setOpen(false) });
  return {
    shown: ask.data ? (
      <section aria-live="polite" className="appear grid gap-2 tile ink-room px-5 py-4">
        <Prose text={ask.data.text} />
        <p className="text-small text-muted">{t(ask.data.method !== 'model' ? 'study.byRules' : ask.variables === 'example' || ask.variables === 'analogy' ? 'study.byModelOwn' : 'study.byModel')}</p>
      </section>
    ) : null,
    button: (
      <>
        <Button look="quiet" className="max-sm:w-full" busy={ask.isPending} onClick={() => setOpen(true)}>{t('study.rephrase')}</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title={t('study.rephraseTitle')}>
          {ask.isError ? <ErrorState error={ask.error} /> : null}
          <div className="grid grid-cols-2 gap-2">{STYLES.map((s) => <Button key={s} look="quiet" busy={ask.isPending && ask.variables === s} onClick={() => ask.mutate(s)}>{t(styleKey[s])}</Button>)}</div>
        </Dialog>
      </>
    ),
  };
}

function Explain({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const { explain: order, visual_first: visualFirst } = useAccount().user.preferences;
  const part = session.explain!;
  const picture = part.visual ? <Visual spec={part.visual} /> : null;
  const again = Rephrase({ sessionId: session.id });
  const first = order === 'example_first' && part.example;
  return (
    <>
      <div className={cx('grid gap-(--gap)', picture && '@4xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @4xl/page:items-start')}>
        <Tile className={cx('grid gap-6 px-5 py-6 @2xl/page:px-9 @2xl/page:py-8', visualFirst && picture && 'order-2 @4xl/page:order-1')}>
          <header className="grid gap-1"><Phase at="explain" /><h1 className="text-title"><bdi>{part.title}</bdi></h1></header>
          {first ? <Example text={part.example} open /> : null}
          <Prose text={part.text} className="text-lead" />
          {again.shown}
          {first ? null : <Example text={part.example} open={order === 'detailed'} />}
          {part.mnemonic ? <Mnemonic text={part.mnemonic} /> : null}
          <SourceLine source={part.sources[0]} />
        </Tile>
        {picture ? <div className={cx('@4xl/page:sticky @4xl/page:top-20', visualFirst && 'order-1 @4xl/page:order-2')}>{picture}</div> : null}
      </div>
      {/* An idea from the learner's own file may be one that the studio can show at work. */}
      {part.visual?.kind === 'simulation' ? null : <div className="mt-(--gap)"><Suspense fallback={null}><SeeIt inline title={part.title} /></Suspense></div>}
      <Actions><Button className="max-sm:w-full" busy={busy} onClick={() => send('ready')}>{t('study.ready')}</Button>{again.button}</Actions>
    </>
  );
}

const PHASES = ['explain', 'recall', 'feedback', 'repair', 'link'] as const;
/** Where in the cycle this moment is: five petals, one of them open. The word says it as well. */
function Phase({ at }: { at: (typeof PHASES)[number] }) {
  const { t } = useI18n();
  return (
    <p className="flex items-center gap-2 text-small text-muted">
      <svg viewBox="-12 -12 24 24" aria-hidden className="size-6 shrink-0">{PHASES.map((p, i) => <path key={p} d="M0-1.5C-3.4-4.4-3.2-8.6 0-11C3.2-8.6 3.4-4.4 0-1.5Z" transform={`rotate(${i * 72})`} fill={p === at ? 'var(--accent)' : 'var(--border-strong)'} />)}</svg>
      {t(`study.phase.${at}`)}
    </p>
  );
}

const Mnemonic = ({ text }: { text: string }) => {
  const { t } = useI18n();
  return <p className="tile ink-tone measure px-5 py-4" data-tone="accent"><span className="block text-small">{t('study.mnemonic')}</span><strong dir={dirOf(text)} className="font-title text-lead">{text}</strong></p>;
};

const draftKey = (id: string) => `ascend.draft.${id}`;
const readDraft = (id: string): Answer => {
  try { return JSON.parse(sessionStorage.getItem(draftKey(id)) ?? '{}') as Answer; } catch { return {}; }
};
const writeDraft = (id: string, answer: Answer | null) => {
  try { if (answer) sessionStorage.setItem(draftKey(id), JSON.stringify(answer)); else sessionStorage.removeItem(draftKey(id)); } catch { /* private mode: the draft lives in memory only */ }
};

function Recall({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const question = session.question!;
  const [answer, setAnswer] = useState<Answer>(() => readDraft(question.id));
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [started] = useState(() => performance.now());
  const change = (next: Answer) => { setAnswer(next); writeDraft(question.id, next); };
  const submit = (value: Answer) => {
    writeDraft(question.id, null);
    send('answer', { answer: value, confidence, response_ms: Math.round(performance.now() - started) });
  };
  // An order question starts from the shown order, so it counts as filled.
  const value: Answer = question.kind === 'order' && !answer.order ? { order: question.options.map((o) => o.id) } : answer;
  return (
    <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (isFilled(question.kind, value)) submit(value); }}>
      <Tile className="grid gap-6 px-5 py-6 @2xl/page:px-9 @2xl/page:py-8">
        <div className="grid gap-1"><Phase at="recall" /><Stem text={question.stem} /></div>
        <AnswerForm question={question} value={answer} onChange={change} />
        <ConfidencePicker value={confidence} onChange={setConfidence} />
      </Tile>
      <Actions note={t('study.recallHint')}>
        <Button type="submit" className="max-sm:w-full" busy={busy} disabled={!isFilled(question.kind, value)}>{t('study.submit')}</Button>
        <div className="flex gap-2">
          <Button look="plain" className="max-sm:flex-1" disabled={busy} onClick={() => submit(nothing(question.kind))}>{t('study.dontKnow')}</Button>
          <Button look="plain" className="max-sm:flex-1" disabled={busy} onClick={() => send('reread')}>{t('study.reread')}</Button>
        </div>
      </Actions>
    </form>
  );
}

function Verdict({ title, children, before, after }: { title: string; children?: ReactNode; before: number; after: number }) {
  return (
    <header data-tone="velvet" className="tile ink-velvet grid grid-cols-[1fr_auto] items-end gap-4 overflow-hidden ps-6 @2xl/page:ps-9">
      <div className="grid gap-1 self-center py-6"><h1 className="text-title">{title}</h1>{children}</div>
      <div className="arch me-5 mt-5 w-24 overflow-hidden bg-window @2xl/page:me-9 @2xl/page:w-32"><LeafGrowth before={before} after={after} className="block w-full" /></div>
    </header>
  );
}

function ReportQuestion({ questionId }: { questionId: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const report = useMutation({ mutationFn: () => api.post(`/questions/${questionId}/report`, { reason: reason.trim() }), onSuccess: () => { setOpen(false); setReason(''); toast(t('study.reportSent')); } });
  return (
    <>
      <Button look="plain" className="w-fit text-small font-normal" onClick={() => setOpen(true)}>{t('study.reportQuestion')}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('study.reportQuestion')} footer={<Button busy={report.isPending} disabled={reason.trim().length < 3} onClick={() => report.mutate()}>{t('study.reportQuestion')}</Button>}>
        {report.isError ? <ErrorState error={report.error} /> : null}
        <TextArea label={t('study.reportReason')} rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Dialog>
    </>
  );
}

function Feedback({ session, send, busy }: StepProps) {
  const { t, percent } = useI18n();
  const f = session.feedback!;
  const question = session.question!;
  const { before = 0, after = 0 } = session.growth ?? {};
  const title = session.track[session.part]?.title ?? '';
  const next = session.outcome === 'passed' ? t('study.next') : session.outcome === 'confirm' ? t('study.another') : t('study.explainAgain');
  return (
    <>
      <div className="grid grid-cols-1 gap-(--gap)">
        <Verdict title={t(verdictKey(f, session.outcome))} before={before} after={after}>
          {after !== before ? <p className="text-small text-on-feature-muted">{t(after > before ? 'practice.grew' : 'practice.fell', { title, before: percent(before), after: percent(after) })}</p> : null}
        </Verdict>
        <Tile className="grid gap-6 px-5 py-5 @2xl/page:px-9 @2xl/page:py-7">
        <details className="text-small"><summary className="tap inline-flex items-center text-muted">{t('exam.question', { current: session.part + 1, total: session.track.length })}</summary><div className="pt-2"><Stem text={question.stem} level={2} /></div></details>
        {question.kind === 'choice' || question.kind === 'multi' || question.kind === 'boolean' ? <AnswerForm question={question} value={f.given as Answer} onChange={() => undefined} locked solution={f.solution} /> : null}
        <FeedbackDetails feedback={f} kind={question.kind} claiming={busy} onClaim={(claimed) => send('claim', { claimed })} />
        {session.can_park ? <Notice tone="info">{t('study.parkHint')}</Notice> : null}
        <ReportQuestion questionId={question.id} />
        </Tile>
      </div>
      <Actions>
        <Button className="max-sm:w-full" busy={busy} onClick={() => send('continue')}>{next}</Button>
        {session.can_park ? <Button look="quiet" className="max-sm:w-full" disabled={busy} onClick={() => send('park')}>{t('study.park')}</Button> : null}
      </Actions>
    </>
  );
}

function Repair({ session, send, busy }: StepProps) {
  const { t, tx } = useI18n();
  const part = session.repair!;
  const again = Rephrase({ sessionId: session.id });
  return (
    <>
      <Tile className="grid gap-6 px-5 py-6 @2xl/page:px-9 @2xl/page:py-8">
        <header className="grid gap-1"><Phase at="repair" /><h1 className="text-title"><bdi>{part.title}</bdi></h1></header>
        {part.cause ? <Notice tone="info">{tx('study.cause', part.cause.kind).replace('{title}', part.cause.concept?.title ?? '')}</Notice> : null}
        <Prose text={part.text} className="text-lead" />
        {again.shown}
        {part.confused_with ? <section className="well px-5 py-4"><h2 className="text-small text-muted">{t('study.notThis')}</h2><p className="font-semibold"><bdi>{part.confused_with.title}</bdi></p><p dir={dirOf(part.confused_with.summary)} className="measure">{part.confused_with.summary}</p></section> : null}
        <Visual spec={part.visual ?? null} />
        {part.mnemonic ? <Mnemonic text={part.mnemonic} /> : null}
        <SourceLine source={part.sources[0]} />
      </Tile>
      <Actions>
        <Button className="max-sm:w-full" busy={busy} onClick={() => send('ready')}>{t('study.askNow')}</Button>
        {session.can_park ? <Button look="quiet" className="max-sm:w-full" disabled={busy} onClick={() => send('park')}>{t('study.park')}</Button> : again.button}
      </Actions>
    </>
  );
}

function LinkStep({ session, send, busy }: StepProps) {
  const { t } = useI18n();
  const toast = useToast();
  const client = useQueryClient();
  const link = session.link;
  const [text, setText] = useState('');
  const [compare, setCompare] = useState(false);
  const save = useMutation({ mutationFn: () => api.post('/notes', { lesson_id: session.lesson_id, body: text.trim(), segment_id: link?.segment_id ?? null }), onSuccess: () => { toast(t('study.linkSaved')); void client.invalidateQueries({ queryKey: ['notes', session.lesson_id] }); } });
  const prompt = link ? t(link.relation === 'contrasts' ? 'study.linkContrasts' : link.relation === 'prerequisite' ? 'study.linkPrerequisite' : 'study.linkRelated', { concept: link.concept.title, other: link.other.title }) : t('study.linkTitle');
  return (
    <>
      <Tile className="grid gap-6 px-5 py-6 @2xl/page:px-9 @2xl/page:py-8">
        <header className="grid gap-1"><Phase at="link" /><h1 className="text-title">{prompt}</h1></header>
        <TextArea label={t('study.linkWrite')} hint={t('study.linkFree')} rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        {compare && link ? (
          <dl className="appear grid gap-3 sm:grid-cols-2">
            {[link.other, link.concept].map((c) => <div key={c.id} className="well px-5 py-4"><dt className="font-semibold"><bdi>{c.title}</bdi></dt><dd dir={dirOf(c.summary)}>{c.summary}</dd></div>)}
          </dl>
        ) : <Button look="quiet" className="w-fit" onClick={() => setCompare(true)}>{t('study.linkCompare')}</Button>}
      </Tile>
      <Actions><Button className="max-sm:w-full" busy={busy} onClick={() => { if (text.trim()) save.mutate(); send('continue'); }}>{t('study.next')}</Button></Actions>
    </>
  );
}

function Summary({ session }: { session: Session }) {
  const { t, relativeDay, minutes } = useI18n();
  const s = session.summary!;
  const plant = usePlant(session.subject_id);
  const start = useStartLesson();
  const parked = s.reviews.filter((r) => r.parked);
  return (
    <div className="grid gap-(--gap) pb-12">
      <header data-tone="velvet" data-petal="" className="tile ink-velvet grid items-end gap-6 overflow-hidden px-6 pt-6 @2xl/page:grid-cols-[1fr_auto] @2xl/page:px-10">
        <div className="grid gap-1 self-center @2xl/page:pb-8">
          <h1 className="text-display">{t('study.doneTitle')}</h1>
          <p className="text-lead"><bdi>{session.lesson_title}</bdi></p>
          <p className="text-on-feature-muted">{t('study.doneFirst', { right: s.right_first_time, total: session.track.length })} {s.seconds >= 60 ? t('study.doneTime', { time: minutes(Math.round(s.seconds / 60)) }) : ''}</p>
        </div>
        <PlantWindow subject={plant.data?.subject.title ?? ''} concepts={toConcepts(plant.data?.leaves ?? [])} className="mx-auto w-52" />
      </header>
      {parked.length > 0 ? <Tile className="px-6 py-5"><h2 className="mb-2 text-heading">{t('study.parkedTitle')}</h2><ul className="flex flex-wrap gap-2">{parked.map((r) => <li key={r.title}><Chip tone="due"><bdi>{r.title}</bdi></Chip></li>)}</ul></Tile> : null}
      <Tile className="px-6 py-5">
        <h2 className="text-heading">{t('study.reviewsTitle')}</h2>
        <ul className="rule">{s.reviews.map((r) => <li key={r.title} className="flex justify-between gap-4 py-3"><bdi>{r.title}</bdi><span className="text-muted">{relativeDay(r.due_at)}</span></li>)}</ul>
      </Tile>
      <div className="flex flex-wrap gap-2">
        {s.next_lesson && s.next_lesson.status !== 'completed' ? <Button busy={start.isPending} onClick={() => start.mutate({ lessonId: s.next_lesson!.id })}>{t('study.nextLesson')}</Button> : null}
        <LinkButton to="/" look={s.next_lesson ? 'quiet' : 'primary'}>{t('study.toToday')}</LinkButton>
      </div>
    </div>
  );
}

const steps = { explain: Explain, recall: Recall, feedback: Feedback, repair: Repair, link: LinkStep } as const;

export function SessionPage() {
  const { sessionId = '' } = useParams();
  const { t, clock, number } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();
  const { session, act, send } = useSession(sessionId);
  const seconds = useElapsed();
  const [notes, setNotes] = useState(false);
  const wide = useWide();
  const top = useRef<HTMLDivElement>(null);
  const data = session.data;
  const version = data?.version;
  // Each step is a new page to a screen reader and to the scroll position.
  useEffect(() => {
    if (version === undefined) return;
    window.scrollTo({ top: 0 });
    top.current?.focus({ preventScroll: true });
  }, [version]);

  const finished = data?.step === 'summary';
  const leave = () => { if (!finished) toast(t('study.leaveHint'), 'info'); void navigate(finished ? '/' : '/study'); };
  const pieces: Piece[] = (data?.track ?? []).map((x, i) => (x.result === 'passed' ? 'done' : x.result === 'parked' ? 'parked' : i === data?.part && !finished ? 'now' : 'left'));
  const Step = data && data.step !== 'summary' ? steps[data.step] : null;
  return (
    <FocusFrame onLeave={leave} leaveLabel={t('study.leave')} wide={data?.step === 'explain' && Boolean(data.explain?.visual)}
      progress={<Pieces pieces={pieces} label={t('study.progress', { done: number(pieces.filter((p) => p === 'done').length), total: number(pieces.length) })} />}
      end={<>
        <span role="timer" className="min-w-14 text-center text-small tabular-nums text-muted">{clock(seconds)}</span>
        {data ? <IconButton label={t('study.notes')} aria-pressed={notes} onClick={() => setNotes((n) => !n)}><NotebookPen size={20} aria-hidden /></IconButton> : null}
      </>}
      side={notes && data && wide ? <aside aria-label={t('study.notes')} className="pane ink-room sticky top-3 my-3 me-3 h-[calc(100dvh-1.5rem)] w-96 shrink-0 overflow-y-auto rounded-panel p-5"><Notes lessonId={data.lesson_id} onClose={() => setNotes(false)} /></aside> : null}>
      {session.isPending ? <LoadingBlock lines={5} /> : session.isError ? <ErrorState error={session.error} onRetry={() => void session.refetch()} back="/study" /> : (
        <div key={data!.version} ref={top} tabIndex={-1} className="appear flex flex-1 flex-col outline-none">
          {Step ? <Step session={data!} send={send} busy={act.isPending} /> : <Summary session={data!} />}
        </div>
      )}
      {data && !wide ? <Dialog open={notes} onClose={() => setNotes(false)} title={t('study.notes')}><Notes lessonId={data.lesson_id} /></Dialog> : null}
    </FocusFrame>
  );
}
