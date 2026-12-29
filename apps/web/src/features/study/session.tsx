import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, MessageCircleQuestionMark, NotebookPen } from 'lucide-react';
import { useContext, useEffect, useEffectEvent, useId, useRef, useState, type ReactNode, lazy, Suspense } from 'react';
import { preload } from 'react-dom';
import { useNavigate, useParams } from 'react-router';
import { useLook } from '@/ade/theme';
import { api, ApiError, OfflineError } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { newId } from '@/api/id';
import { keys, refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Actions, FocusFrame } from '@/app/focus';
import { useAccount } from '@/app/guard';
import { PageProblem } from '@/app/problem';
import { LabHands } from '@/features/stp/place';
import { firstOf, inLab, photograph, shapeOfWindow, staysInLab, topicOf } from '@/features/stp/topic';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton } from '@/ui/button';
import { ErrorState, LoadingBlock, Notice, Skeleton, useErrorText, useToast } from '@/ui/feedback';
import { Dialog } from '@/ui/dialog';
import { TextArea } from '@/ui/field';
import { Pieces, type Piece } from '@/ui/progress';
import { Panes, type Pane } from '@/ui/panes';
import { Tile } from '@/ui/tile';
import { RightMark } from '@/ui/moves';
import { Prose } from '@/ui/text';
import { cx } from '@/ui/cx';
import { useWide } from '@/ui/use-wide';
import { FeedbackDetails, verdictKey } from './feedback';
import { AnswerForm, ConfidencePicker, isFilled, nothing, Stem, type Answer, type Confidence } from './question';
import { SourceLine } from './source';
import { useElapsed } from './use-elapsed';
import { dirOf } from '@/ui/direction';

// The words of a lesson do not wait for its drawings. Which ideas have a simulation is asked for with this page
// (vite.config.ts asks for it earlier still), so it is known when the lesson arrives, and nothing is pushed away later.
const visual = () => import('./visual/visual');
const Visual = lazy(() => visual().then((x) => ({ default: x.Visual })));
const scenes = import('@/features/studio/scene-for');
let known: Awaited<typeof scenes> | null = null;
void scenes.then((x) => { known = x; }, () => undefined);
/** The simulation of an idea. Which there are is known before the lesson's first word on most days, and the text never waits for it. */
function useScene(title: string, wanted: boolean) {
  const [here, setHere] = useState(known);
  useEffect(() => { if (!here) void scenes.then(setHere, () => undefined); }, [here]);
  return wanted ? here?.sceneFor(title) ?? null : null;
}
/** The lesson that happens in its lab: the same steps, in a room of their own. */
const LabRoom = lazy(() => import('@/features/stp/room'));
const PagePeek = lazy(() => import('@/features/library/page-peek'));
const Beside = lazy(() => import('@/features/ask/beside'));
const Notes = lazy(() => import('./notes'));
// What comes after an answer is fetched while the first part is being read.
const after = () => import('./after');
const LeafGrowth = lazy(() => after().then((x) => ({ default: x.LeafGrowth })));
const Summary = lazy(() => after().then((x) => ({ default: x.Summary })));

type Session = Schemas['SessionOut'];
type Action = Schemas['ActionIn'];
type Send = (kind: Action['kind'], more?: Partial<Action>) => void;

const Drawing = ({ spec }: { spec: Record<string, unknown> }) => <Suspense fallback={<Skeleton className="h-96 rounded-tile" />}><Visual spec={spec} /></Suspense>;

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

const own = words({
  desk: 'الدرس قدامك', text: 'الشرح', lab: 'التجربة', source: 'المصدر', close: 'اقفل اللي جنب الشرح', open: 'افتح {label} جنب الشرح',
  parts: 'أجزاء الدرس', done: 'خلصت', now: 'دلوقتي', parked: 'مؤجّلة لبكرة', left: 'لسه', asked: 'السؤال المفتوح دلوقتي', askPart: 'اسأل عن الجزء ده', askQuestion: 'اسأل عن السؤال ده',
}, {
  desk: 'The lesson in front of you', text: 'Explanation', lab: 'Experiment', source: 'Source', close: 'Close what is beside the explanation', open: 'Open the {label} beside the explanation',
  parts: 'Parts of the lesson', done: 'done', now: 'now', parked: 'left for tomorrow', left: 'not yet', asked: 'The question that is open now', askPart: 'Ask about this part', askQuestion: 'Ask about this question',
});

/** What someone who asks for the source is shown. The pane that holds it listens for this. */
const toSource = new EventTarget();

/** The text of a part with its experiment and its source: beside it where there is room, or one press away. */
function Desk({ part, lesson, start, children }: { part: Schemas['ExplainOut']; lesson: string; start?: string | undefined; children: ReactNode }) {
  const say = useWords(own);
  const [asked, setAsked] = useState(0);
  useEffect(() => { const show = () => setAsked((n) => n + 1); toSource.addEventListener('show', show); return () => toSource.removeEventListener('show', show); }, []);
  // In the lab the experiment is the room itself.
  const room = inLab(lesson);
  // A drawing of a later part is there when that part comes. The lab draws nothing beside itself.
  useEffect(() => { if (!room) void visual().catch(() => undefined); }, [room]);
  const scene = useScene(part.title, !part.visual && !room);
  const lab = room ? null : part.visual ? <Drawing spec={part.visual} /> : scene;
  const source = part.sources.find((x) => x.document_id);
  const beside: Pane[] = [
    ...(lab ? [{ id: 'lab', label: say('lab'), body: lab }] : []),
    ...(source ? [{ id: 'source', label: say('source'), body: <Suspense fallback={<Skeleton className="h-[60dvh]" />}><PagePeek source={source} /></Suspense> }] : []),
  ];
  return <Panes label={say('desk')} first={say('text')} main={children} beside={beside} start={lab ? start : undefined} show={source ? { id: 'source', n: asked } : undefined} words={{ close: say('close'), open: (label) => say('open', { label }) }} />;
}

function Example({ text, open }: { text: string; open: boolean }) {
  const { t } = useI18n();
  if (!text) return null;
  const body = <p dir={dirOf(text)} className="measure">{text}</p>;
  return open ? <section className="well px-5 py-4 tiny:px-3"><h2 className="mb-1 text-small font-semibold text-muted">{t('study.example')}</h2>{body}</section>
    : <details className="well px-5 tiny:px-3"><summary className="tap flex items-center font-semibold">{t('study.example')}</summary><div className="pb-4">{body}</div></details>;
}

/** The words of a part, with the example before them for whoever learns that way. What the lab puts in the hand comes after the first of them, if they are few. */
function Words({ text, example }: { text: string; example?: ReactNode }) {
  const hands = useContext(LabHands);
  const [first = '', ...more] = text.split('\n').filter((line) => line.trim());
  const lead = hands && !example && first.length <= 160 ? first : '';
  const rest = lead ? more.join('\n') : text;
  return <>{lead ? <Prose text={lead} className="text-reading" /> : null}{hands}{example}{rest ? <Prose text={rest} className="text-reading" /> : null}</>;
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
        <Button look="quiet" className="text-small" busy={ask.isPending} onClick={() => setOpen(true)}>{t('study.rephrase')}</Button>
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
  const again = Rephrase({ sessionId: session.id });
  const first = order === 'example_first' && part.example;
  return (
    <>
      <Desk part={part} lesson={session.lesson_title} start={visualFirst ? 'lab' : undefined}>
        <Tile className="grid grid-cols-1 gap-5 px-5 py-5 tiny:px-4 @2xl/page:px-8 @2xl/page:py-7">
          <header className="flex items-start justify-between gap-4 tiny:flex-wrap"><h1 className="text-title"><bdi>{part.title}</bdi></h1><Phase at="explain" /></header>
          <Words text={part.text} example={first ? <Example text={part.example} open /> : null} />
          {again.shown}
          {/* A short example is part of the explanation. A long one waits until it is wanted. */}
          {first ? null : <Example text={part.example} open={order === 'detailed' || part.example.length < 260} />}
          {part.mnemonic ? <Mnemonic text={part.mnemonic} /> : null}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><SourceLine source={part.sources[0]} />{again.button}</div>
        </Tile>
      </Desk>
      <Actions><Button size="large" className="max-sm:w-full" busy={busy} onClick={() => send('ready')}>{t('study.ready')}</Button></Actions>
    </>
  );
}

const PHASES = ['explain', 'recall', 'feedback', 'repair', 'link'] as const;
/** Where in the cycle this moment is, like a stamp in the corner of the sheet: five petals, one of them open, and the word under them. */
function Phase({ at }: { at: (typeof PHASES)[number] }) {
  const { t } = useI18n();
  return (
    <p className="phase grid shrink-0 justify-items-center gap-0.5 text-micro text-muted">
      <svg viewBox="-12 -12 24 24" aria-hidden className="size-8">{PHASES.map((p, i) => <path key={p} d="M0-1.5C-3.4-4.4-3.2-8.6 0-11C3.2-8.6 3.4-4.4 0-1.5Z" transform={`rotate(${i * 72})`} fill={p === at ? 'var(--accent)' : 'var(--border-strong)'} />)}</svg>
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
        <div className="flex items-start justify-between gap-4 tiny:flex-wrap"><Stem text={question.stem} /><Phase at="recall" /></div>
        <AnswerForm question={question} value={answer} onChange={change} />
        <ConfidencePicker value={confidence} onChange={setConfidence} />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><p className="measure flex-[1_1_16rem] text-small text-muted">{t('study.recallHint')}</p><Button look="plain" className="-mx-3 text-small" disabled={busy} onClick={() => send('reread')}>{t('study.reread')}</Button></div>
      </Tile>
      <Actions>
        <div className="flex flex-wrap gap-2.5 sm:contents">
          <Button type="submit" size="large" className="max-sm:flex-1" busy={busy} disabled={!isFilled(question.kind, value)}>{t('study.submit')}</Button>
          <Button look="quiet" size="large" className="px-6" disabled={busy} onClick={() => submit(nothing(question.kind))}>{t('study.dontKnow')}</Button>
        </div>
      </Actions>
    </form>
  );
}

function Verdict({ title, right, children, before, after }: { title: string; right?: boolean; children?: ReactNode; before: number; after: number }) {
  return (
    <header data-tone="velvet" className="tile ink-velvet grid grid-cols-[1fr_auto] items-end gap-4 overflow-hidden ps-6 @2xl/page:ps-9">
      <div className="grid gap-1 self-center py-6"><h1 className="flex items-center gap-3 text-title">{right ? <RightMark /> : null}{title}</h1>{children}</div>
      <div className="arch me-5 mt-5 w-24 overflow-hidden bg-window @2xl/page:me-9 @2xl/page:w-32"><span className="block aspect-6/7"><Suspense fallback={null}><LeafGrowth before={before} after={after} className="block w-full" /></Suspense></span></div>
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
        <Verdict title={t(verdictKey(f, session.outcome))} right={f.verdict === 'correct'} before={before} after={after}>
          {after !== before ? <p className="text-small text-on-feature-muted">{t(after > before ? 'practice.grew' : 'practice.fell', { title, before: percent(before), after: percent(after) })}</p> : null}
        </Verdict>
        <Tile className="grid gap-6 px-5 py-5 @2xl/page:px-9 @2xl/page:py-7">
        <details className="text-small"><summary className="tap inline-flex items-center text-muted">{t('exam.question', { current: session.part + 1, total: session.track.length })}</summary><div className="pt-2"><Stem text={question.stem} level={2} /></div></details>
        {question.kind === 'choice' || question.kind === 'multi' || question.kind === 'boolean' ? <AnswerForm question={question} value={f.given as Answer} onChange={() => undefined} locked solution={f.solution} /> : null}
        <FeedbackDetails H="h2" feedback={f} kind={question.kind} claiming={busy} onClaim={(claimed) => send('claim', { claimed })} />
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
      <Desk part={part} lesson={session.lesson_title}>
        <Tile className="grid grid-cols-1 gap-5 px-5 py-5 tiny:px-4 @2xl/page:px-8 @2xl/page:py-7">
          <header className="flex items-start justify-between gap-4 tiny:flex-wrap"><h1 className="text-title"><bdi>{part.title}</bdi></h1><Phase at="repair" /></header>
          {part.cause ? <Notice tone="info">{tx('study.cause', part.cause.kind).replace('{title}', part.cause.concept?.title ?? '')}</Notice> : null}
          <Words text={part.text} />
          {again.shown}
          {part.confused_with ? <section className="well px-5 py-4 tiny:px-3"><h2 className="text-small text-muted">{t('study.notThis')}</h2><p className="font-semibold"><bdi>{part.confused_with.title}</bdi></p><p dir={dirOf(part.confused_with.summary)} className="measure">{part.confused_with.summary}</p></section> : null}
          {part.mnemonic ? <Mnemonic text={part.mnemonic} /> : null}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><SourceLine source={part.sources[0]} />{again.button}</div>
        </Tile>
      </Desk>
      <Actions>
        <Button size="large" className="max-sm:w-full" busy={busy} onClick={() => send('ready')}>{t('study.askNow')}</Button>
        {session.can_park ? <Button look="quiet" className="max-sm:w-full" disabled={busy} onClick={() => send('park')}>{t('study.park')}</Button> : null}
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
        <header className="flex items-start justify-between gap-4 tiny:flex-wrap"><h1 className="text-title">{prompt}</h1><Phase at="link" /></header>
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

/** Every part of the lesson and how far it is, under the bar that shows the same in pieces. The part that is asked about has no name: the name can be the answer. */
function Parts({ session, pieces }: { session: Session; pieces: Piece[] }) {
  const { comma, t, number } = useI18n();
  const say = useWords(own);
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const progress = t('study.progress', { done: number(pieces.filter((p) => p === 'done').length), total: number(pieces.length) });
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`${say('parts')}${comma}${progress}`} title={say('parts')} className="flex min-h-11 min-w-0 flex-1 items-center rounded-control px-1"><Pieces pieces={pieces} /></button>
      <div ref={list} id={id} popover="auto" className="parts pane ink-room w-[min(24rem,calc(100vw-1.5rem))] rounded-tile p-3">
        <p className="px-2 pb-1 text-small font-semibold">{say('parts')}</p>
        <ol aria-label={say('parts')} className="grid">
          {session.track.map((x, i) => {
            const at = pieces[i]!;
            return (
              <li key={i} aria-current={at === 'now' ? 'step' : undefined} className={cx('flex items-center gap-3 rounded-control px-2 py-2', at === 'now' && 'well')}>
                <span aria-hidden className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2 text-micro font-semibold', at === 'done' ? 'border-primary bg-primary text-on-primary' : at === 'now' ? 'border-accent bg-accent text-on-accent' : at === 'parked' ? 'border-warning text-ink' : 'border-line-strong text-muted')}>{at === 'done' ? <Check size={13} strokeWidth={3} /> : number(i + 1)}</span>
                <span className="min-w-0 flex-1">{x.title ? <bdi>{x.title}</bdi> : say('asked')}</span><span className="shrink-0 text-small text-muted">{say(at)}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}

/** A guess before the explanation needs a drawing, and this page has none. So it goes on to the explanation by itself. */
function NoDrawing({ send }: StepProps) {
  const goOn = useEffectEvent(() => send('skip'));
  useEffect(() => goOn(), []);
  return <LoadingBlock lines={5} />;
}

const steps = { try: NoDrawing, explain: Explain, recall: Recall, feedback: Feedback, repair: Repair, link: LinkStep } as const;

export function SessionPage() {
  const { sessionId = '' } = useParams();
  const { t, clock } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();
  const { session, act, send } = useSession(sessionId);
  const seconds = useElapsed();
  const say = useWords(own);
  const [side, setSide] = useState<'notes' | 'ask' | null>(null);
  const wide = useWide();
  const top = useRef<HTMLDivElement>(null);
  const data = session.data;
  const version = data?.version;
  // Something was still to be done when this page was opened, so its end is an event and not a page of the past.
  const [worked, setWorked] = useState(false);
  if (data && !worked && data.step !== 'summary') setWorked(true);
  useEffect(() => { const soon = setTimeout(() => void after().catch(() => undefined), 2500); return () => clearTimeout(soon); }, []);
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
  const asking = data?.step === 'recall';
  const { resolvedMode } = useLook();
  const askName = say(asking ? 'askQuestion' : 'askPart');
  const part = data?.explain ?? data?.repair ?? null;
  const close = () => setSide(null);
  const turn = (to: 'notes' | 'ask') => setSide((now) => (now === to ? null : to));
  const panel = !data || finished || side === null ? null : side === 'notes' ? <Suspense fallback={<LoadingBlock lines={3} />}><Notes lesson={{ id: data.lesson_id, subject: data.subject_id, title: data.lesson_title }} {...(wide ? { onClose: close } : {})} /></Suspense> : (
    <Suspense fallback={<LoadingBlock lines={3} />}>
      <Beside session={data.id} subject={data.subject_id} open={asking} title={askName} part={asking ? null : part?.title ?? data.track[data.part]?.title ?? null} contrasts={part?.contrasts ?? []} {...(wide ? { onClose: close } : {})}
        onSource={part?.sources.some((x) => x.document_id) ? () => { toSource.dispatchEvent(new Event('show')); if (!wide) close(); } : undefined} onQuiz={part ? () => { close(); send('ready'); } : undefined} />
    </Suspense>
  );
  const frame = {
    onLeave: leave,
    leaveLabel: t('study.leave'),
    progress: data ? <Parts session={data} pieces={pieces} /> : <Pieces pieces={pieces} />,
    end: (
      <>
        <span role="timer" className="min-w-12 text-center text-small tabular-nums text-muted max-[26rem]:hidden">{clock(seconds)}</span>
        {data && !finished ? <><IconButton label={askName} aria-expanded={side === 'ask'} onClick={() => turn('ask')}><MessageCircleQuestionMark size={20} aria-hidden /></IconButton><IconButton label={t('study.notes')} aria-expanded={side === 'notes'} onClick={() => turn('notes')}><NotebookPen size={20} aria-hidden /></IconButton></> : null}
      </>
    ),
    side: panel && wide ? <aside aria-label={side === 'notes' ? t('study.notes') : askName} className="pane ink-room sticky top-3 my-3 me-3 h-[calc(100dvh-1.5rem)] w-96 shrink-0 overflow-y-auto rounded-panel p-5">{panel}</aside> : null,
  };
  const page = (
    <>
      {session.isPending ? <LoadingBlock lines={5} /> : session.isError ? <PageProblem error={session.error} onRetry={() => void session.refetch()} /> : (
        <div key={data!.version} ref={top} tabIndex={-1} className="appear flex flex-1 flex-col outline-none">
          {Step ? <Step session={data!} send={send} busy={act.isPending} /> : <Suspense fallback={<LoadingBlock lines={4} />}><Summary session={data!} now={worked} /></Suspense>}
        </div>
      )}
      {data && !wide ? <Dialog open={panel !== null} onClose={close} title={side === 'notes' ? t('study.notes') : askName}>{panel}</Dialog> : null}
    </>
  );
  if (staysInLab(sessionId, data?.lesson_title)) {
    // The photograph that this part begins with is asked for together with the code of the lab, and not after it.
    if (data) preload(photograph(shapeOfWindow(), firstOf(topicOf(part?.title)), resolvedMode === 'dark'), { as: 'image', fetchPriority: 'high' });
    return <Suspense fallback={<LoadingBlock />}><LabRoom {...frame} at={data?.step} part={part?.title} moment={version}>{page}</LabRoom></Suspense>;
  }
  return <FocusFrame {...frame} wide={Boolean(part)}>{page}</FocusFrame>;
}
