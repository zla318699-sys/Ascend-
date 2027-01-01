import { ChevronLeft, ChevronRight, Lightbulb, ListVideo, MessageSquarePlus, Pause, Play, RotateCcw, SlidersHorizontal, Undo2 } from 'lucide-react';
import { lazy, Suspense, useContext, useEffect, useEffectEvent, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { IconButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Fold, MotionRoot } from '@/ui/fold';
import { staysBelow } from '@/ui/stays';
import { useWide } from '@/ui/use-wide';
import { Begin, Restart } from './begin';

const Remarks = lazy(() => import('./remarks'));

/** What the learner is asked before the next step shows it. */
export interface Guess { ask: string; options: string[]; right: number }
export interface PlayerProps {
  /** Its name in the catalogue of simulations. Remarks are kept under it. */
  id?: string;
  title: string;
  total: number;
  step: number;
  onStep: (step: number) => void;
  /** What happens at a step, in words. It is enough on its own: the picture only shows it again. */
  caption: (step: number) => ReactNode;
  /** The picture of a step. It draws the end of the movement when `still` is true. */
  view: (step: number, still: boolean) => ReactNode;
  /** A short name for the timeline. */
  mark?: (step: number) => string;
  /** The rule behind a step. */
  why?: (step: number) => ReactNode;
  /** A question about what the next step will show. */
  guess?: (step: number) => Guess | null;
  /** What the learner can change. It is told whether they guess first, for what would give a step away. */
  extra?: ReactNode | ((asks: boolean) => ReactNode);
  /** Where that is not a setting but the work itself, such as code to write or parts to put in, it stays in the page on a phone as well. */
  work?: true;
}

const own = words({
  play: 'شغّل', pause: 'وقّف', speed: 'السرعة', slow: 'بطيء', normal: 'عادي', fast: 'سريع', timeline: 'الخط الزمني', all: 'كل الخطوات', one: 'خطوة خطوة', why: 'ليه؟', change: 'غيّر فيها', done: 'خلّصت تغيير', restart: 'رجّع الأصل',
  guess: 'توقّع الأول', guessHint: 'قبل كل خطوة هنسألك تتوقّع اللي هيحصل.', right: 'توقّعك صح.', wrong: 'لأ. الصح: {answer}. شوف الخطوة اللي جاية.', skip: 'ورّيني من غير توقّع', remark: 'علّق على الخطوة',
}, {
  play: 'Play', pause: 'Pause', speed: 'Speed', slow: 'Slow', normal: 'Normal', fast: 'Fast', timeline: 'Timeline', all: 'All steps', one: 'Step by step', why: 'Why?', change: 'Change it', done: 'Done changing', restart: 'Put it back',
  guess: 'Guess first', guessHint: 'Before each step you will be asked what happens next.', right: 'You guessed right.', wrong: 'No. It is: {answer}. Watch the next step.', skip: 'Show me without a guess', remark: 'Remark on this step',
});
const PACE = { slow: 1.9, normal: 1, fast: 0.55 } as const;
type Pace = keyof typeof PACE;
/** Long enough to read the caption, then a moment to look. */
const stay = (caption: ReactNode, pace: Pace) => (1700 + (typeof caption === 'string' ? Math.min(180, caption.length) * 34 : 2600)) * PACE[pace];

/** Counts only while someone can see it: the tab is open and the player is on the screen. */
function useSeen(ref: { current: HTMLElement | null }): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => {
    let near = true;
    const tell = () => setOn(near && document.visibilityState === 'visible');
    const watch = typeof IntersectionObserver === 'undefined' || !ref.current ? null : new IntersectionObserver(([e]) => { near = e!.isIntersecting; tell(); }, { threshold: 0.15 });
    if (ref.current) watch?.observe(ref.current);
    document.addEventListener('visibilitychange', tell);
    return () => { watch?.disconnect(); document.removeEventListener('visibilitychange', tell); };
  }, [ref]);
  return on;
}

/**
 * Plays an explanation in steps. The learner moves it: one step, back, again, along the timeline, or on its own at the
 * pace of reading. It never starts by itself, and it waits when nobody is looking. All steps can be laid out at once,
 * for paper, for reading aloud, and for anyone who would rather not watch.
 */
export function Player({ id, title, total, step, onStep, caption, view, mark, why, guess, extra, work }: PlayerProps) {
  const { t, dir, number } = useI18n();
  const say = useWords(own);
  const wide = useWide();
  const { still } = useLook();
  const restart = useContext(Restart);
  const frame = useRef<HTMLElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const seen = useSeen(frame);
  const [playing, setPlaying] = useState(false);
  const [pace, setPace] = useState<Pace>('normal');
  const [all, setAll] = useState(false);
  const [asks, setAsks] = useState(false);
  const [open, setOpen] = useState(false);
  const [remarks, setRemarks] = useState(false);
  const [changing, setChanging] = useState(false);
  const [picked, setPicked] = useState<{ step: number; asked: string; choice: number } | null>(null);
  const uid = useId();
  const last = step >= total - 1;
  const running = playing && !last && seen && !all;
  const now = caption(step);
  const question = asks && guess && !last ? guess(step) : null;
  // An answer belongs to what was asked. Something pressed inside the drawing can turn the same step into another question.
  const asked = question ? [question.ask, question.right, ...question.options].join('|') : '';
  const answered = picked?.step === step && picked.asked === asked ? picked.choice : null;
  const begin = useContext(Begin);
  const sent = useEffectEvent(() => { if (begin > 0) onStep(Math.min(begin, total - 1)); });
  useEffect(() => { sent(); }, []);
  const to = (next: number) => { onStep(Math.max(0, Math.min(total - 1, next))); };
  const wait = running && !question ? stay(now, pace) : 0;
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => onStep(step + 1), wait);
    return () => clearTimeout(timer);
  }, [wait, step, onStep]);
  const press = () => { if (last) { onStep(0); setPlaying(true); } else setPlaying(!playing); };
  // The drawing goes to the top of the window, so it stands above what is being changed and is seen to answer.
  const change = () => { setChanging(!changing); if (!changing) drawing.current?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); };
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const Back = dir === 'rtl' ? ChevronRight : ChevronLeft;
  const reason = why?.(step);
  const toggle = 'tap inline-flex items-center gap-1.5 rounded-full px-3 text-small transition-colors duration-(--motion-quick)';
  const guessing = (on: boolean) => { setAsks(on); setPlaying(false); setPicked(null); if (on) onStep(0); };
  const parts = typeof extra === 'function' ? extra(asks) : extra;
  const folds = !wide && !work;
  // Whoever guesses and then changes something has another question in front of them: its answer waits as well.
  const variables = parts ? <div data-chrome onChange={() => { if (asks) { setPicked(null); onStep(0); } }} className={folds ? 'max-h-[42dvh] overflow-y-auto overscroll-contain px-1 pt-1 pb-3' : 'border-t border-line pt-4'}>{parts}</div> : null;
  return (
    <figure ref={frame} aria-label={title} className="tile ink-room @container/player overflow-clip" data-player={running ? 'playing' : 'resting'}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-3 sm:px-5">
        <h2 className="font-title text-lead">{title}</h2>
        <span data-chrome className="flex flex-wrap gap-1">
          {guess ? <button type="button" aria-pressed={asks} title={say('guessHint')} onClick={() => guessing(!asks)} className={cx(toggle, asks ? 'bg-primary text-on-primary' : 'hover:bg-sunken')}><Lightbulb size={16} aria-hidden />{say('guess')}</button> : null}
          <button type="button" aria-pressed={all} onClick={() => { setAll(!all); setPlaying(false); }} className={cx(toggle, all ? 'bg-primary text-on-primary' : 'hover:bg-sunken')}><ListVideo size={16} aria-hidden />{say(all ? 'one' : 'all')}</button>
          {restart && parts ? <button type="button" data-restart onClick={restart} className={cx(toggle, 'hover:bg-sunken')}><Undo2 size={16} aria-hidden />{say('restart')}</button> : null}
        </span>
      </header>
      {all ? (
        <ol className="grid grid-cols-1 gap-5 p-4 sm:p-5">
          {Array.from({ length: total }, (_, i) => <li key={i} className="grid grid-cols-1 gap-3 border-t border-line pt-4 first:border-0 first:pt-0"><p className="wrap-anywhere"><strong>{number(i + 1)}. </strong>{caption(i)}</p><div className="mx-auto w-full max-w-xl"><MotionRoot>{view(i, true)}</MotionRoot></div></li>)}
        </ol>
      ) : (
        <>
          {/* The drawing and what is said about it: one above the other, or beside each other where there is room for both. */}
          <div className="grid grid-cols-1 @3xl/player:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <div ref={drawing} className="grid min-w-0 grid-cols-1 content-start gap-3 p-4 sm:p-5"><MotionRoot>{view(step, false)}</MotionRoot></div>
            <figcaption className="grid min-w-0 grid-cols-1 content-start gap-2 border-line px-3 pt-2.5 pb-3 @max-3xl/player:border-t sm:px-4 @3xl/player:border-s @3xl/player:p-5">
              <p aria-live={playing ? 'off' : 'polite'} className="min-h-[3.4em] px-1 wrap-anywhere">{now}</p>
              {question ? (
                <fieldset className="well grid gap-2 px-4 py-3">
                  <legend className="float-start mb-1 font-semibold">{question.ask}</legend>
                  <span className="flex flex-wrap gap-2">
                    {question.options.map((o, i) => (
                      <button key={o} type="button" disabled={answered !== null} aria-pressed={answered === i} onClick={() => setPicked({ step, asked, choice: i })}
                        className={cx('clay tap rounded-control px-4 text-small', answered !== null && i === question.right && 'answer-chosen bg-success-soft text-success-text', answered === i && i !== question.right && 'bg-error-soft text-error-text')}>{o}</button>
                    ))}
                  </span>
                  {answered !== null ? <p role="status" className="text-small">{answered === question.right ? say('right') : say('wrong', { answer: question.options[question.right]! })}</p> : null}
                </fieldset>
              ) : null}
              {reason ? (
                <div>
                  <button type="button" aria-expanded={open} aria-controls={`${uid}-why`} onClick={() => setOpen(!open)} className="tap inline-flex items-center gap-1 rounded-control px-1 text-small font-semibold">{say('why')}</button>
                  <Fold id={`${uid}-why`} open={open}><p className="px-1 pb-2 text-small">{reason}</p></Fold>
                </div>
              ) : null}
              <div data-chrome className="flex flex-wrap items-center gap-1">
                <label className="text-small"><span className="sr-only">{say('speed')}</span><select value={pace} onChange={(e) => setPace(e.target.value as Pace)} className="field min-h-11 rounded-control px-2.5 text-small">{(['slow', 'normal', 'fast'] as const).map((p) => <option key={p} value={p}>{say(p)}</option>)}</select></label>
                {id ? <IconButton label={say('remark')} aria-expanded={remarks} onClick={() => setRemarks(!remarks)}><MessageSquarePlus size={20} aria-hidden /></IconButton> : null}
              </div>
              {id && remarks ? <Suspense fallback={null}><Remarks sim={id} title={title} step={step} onStep={(s) => { setPlaying(false); to(s); }} /></Suspense> : null}
              {folds ? null : variables}
            </figcaption>
          </div>
          {/* The steps stay in reach of the thumb while the drawing is looked at, right above whatever bar the page has. What can be changed opens between them and the drawing, so the drawing is seen to answer. With very large letters it is an ordinary row: a tall bar would cover what it is about. The tile goes on under it, so no words show through between the two bars. */}
          <div ref={staysBelow} data-chrome className="bottom-[calc(var(--floor,0px)+0.375rem)] z-5 grid @min-[18rem]/player:sticky grid-cols-1 gap-1 rounded-b-[inherit] border-t border-line bg-[image:var(--tile-fill)] bg-surface px-3 pt-2 pb-2.5 after:absolute after:inset-x-0 after:top-full after:h-8 after:bg-surface sm:px-4 lg:bottom-2">
            {folds && variables ? <Fold open={changing}>{variables}</Fold> : null}
            <div className="flex items-center gap-3 px-1">
              <input type="range" min={0} max={total - 1} step={1} value={step} onChange={(e) => { setPlaying(false); to(Number(e.target.value)); }} aria-label={say('timeline')} aria-valuetext={`${t('visual.step', { current: number(step + 1), total: number(total) })}${mark ? `: ${mark(step)}` : ''}`}
                className="timeline w-full" style={{ '--at': total > 1 ? step / (total - 1) : 0, '--steps': Math.max(1, total - 1) } as CSSProperties} />
              <span className="shrink-0 text-end text-small whitespace-nowrap text-muted tabular-nums">{t('visual.step', { current: number(step + 1), total: number(total) })}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-1">
                <IconButton label={t('visual.replay')} disabled={step === 0} onClick={() => to(0)}><RotateCcw size={18} aria-hidden /></IconButton>
                <IconButton label={t('visual.back')} disabled={step === 0} onClick={() => { setPlaying(false); to(step - 1); }}><Back size={22} aria-hidden /></IconButton>
                <button type="button" aria-label={say(playing && !last ? 'pause' : 'play')} title={say(playing && !last ? 'pause' : 'play')} onClick={press} className="control grid size-12 place-items-center rounded-full bg-primary text-on-primary">{playing && !last ? <Pause size={20} aria-hidden fill="currentColor" /> : <Play size={20} aria-hidden fill="currentColor" className="rtl:-scale-x-100" />}</button>
                <IconButton label={question && answered === null ? say('skip') : t('visual.next')} disabled={last} onClick={() => { setPlaying(false); to(step + 1); }}><Next size={22} aria-hidden /></IconButton>
              </span>
              {folds && variables ? <button type="button" aria-expanded={changing} onClick={change} className={cx(toggle, 'min-w-0 px-3.5', changing ? 'bg-primary text-on-primary' : 'bg-primary-soft text-on-primary-soft')}><SlidersHorizontal size={16} aria-hidden className="shrink-0" /><span className="truncate">{say(changing ? 'done' : 'change')}</span></button> : null}
            </div>
          </div>
        </>
      )}
      {all && variables ? <div className="px-4 pb-4 sm:px-5">{variables}</div> : null}
    </figure>
  );
}
