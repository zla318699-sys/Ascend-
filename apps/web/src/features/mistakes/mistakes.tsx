import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronDown, CircleCheck, CircleDashed, CircleDot, CircleX, Lock } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { mendLink, practiceLink, recoveryLink } from '@/features/practice/links';
import { FeedbackDetails } from '@/features/study/feedback';
import { AnswerForm, Stem, type Answer } from '@/features/study/question';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Chip, EmptyState, ErrorState, LoadingBlock, Notice, type Tone } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { Fold } from '@/ui/fold';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Tile, TileHead } from '@/ui/tile';
import { useMistake } from './use-mistake';
import { blankIcon, Sides, useWhy, whyIcon } from './why';
import { classWords } from '@/features/classes/class-words';

type Mistake = Schemas['MistakeOut'];
type Detail = Schemas['MistakeDetail'];
type State = Mistake['state'];
const STATES = ['open', 'healing', 'fixed'] as const;

const own = words({
  hint: 'كل فكرة غلطت فيها بتفضل هنا لحد ما تجاوب عليها صح مرتين، وفي سؤالين مختلفين.', start: 'ابدأ جلسة علاج', all: 'كل المواد', ideas: 'الأفكار', order: 'الأول اللي الامتحانات بتسأل فيه أكتر، وبعده اللي غلطت فيه أكتر.',
  open: 'مفتوحة', healing: 'بتتصلّح', fixed: 'اتصلّحت', show: 'الحالة', every: 'الكل', causes: 'شكل الغلط', none: 'مفيش أخطاء هنا', noneHint: 'لما تغلط في سؤال، الفكرة بتيجي هنا ومعاها السبب والصفحة.', noneState: 'مفيش أفكار في الحالة دي.',
  left: { zero: 'اتصلّحت بإجابتين صح في سؤالين مختلفين', one: 'فاضل إجابة صح واحدة في سؤال تاني', two: 'محتاجة إجابتين صح في سؤالين مختلفين', few: 'محتاجة {count} إجابات صح', many: 'محتاجة {count} إجابة صح', other: 'محتاجة {count} إجابة صح' },
  locked: 'عندك امتحان مفتوح. الأسئلة والحلول والشرح هيرجعوا بعد ما تسلّمه.', look: 'شوف السؤال القديم وحله', lookHint: 'ده السؤال اللي غلطت فيه، وحله للقراية بس. الإصلاح بيسألك أسئلة غيره.', lookFew: 'ده السؤال اللي غلطت فيه وحله. الفكرة دي أسئلتها قليلة، فممكن السؤال ده يرجع في الآخر.',
  fix: 'صلّحها: تذكير وسؤالين', base: 'ابدأ بـ «{title}»', sure: 'كنت متأكد منها', times: { one: 'غلطت فيها مرة', two: 'غلطت فيها مرتين', few: 'غلطت فيها {count} مرات', many: 'غلطت فيها {count} مرة', other: 'غلطت فيها {count} مرة' }, asked: { one: 'جت في امتحاناتك مرة', two: 'جت في امتحاناتك مرتين', few: 'جت في امتحاناتك {count} مرات', many: 'جت في امتحاناتك {count} مرة', other: 'جت في امتحاناتك {count} مرة' },
  way: 'من الغلط للصح', step: 'سؤال {n}', correct: 'صح', partial: 'ناقصة', incorrect: 'غلط', blank: 'من غير إجابة', lesson: 'في الدرس', practice: 'في التدريب', exam: 'في امتحان', review: 'في المراجعة',
}, {
  hint: 'Every idea you got wrong stays here until you answer it right twice, on two different questions.', start: 'Start a recovery session', all: 'All subjects', ideas: 'Ideas', order: 'First what exams ask about most, then what went wrong most.',
  open: 'Open', healing: 'Mending', fixed: 'Put right', show: 'State', every: 'All', causes: 'What the mistakes look like', none: 'No mistakes here', noneHint: 'When you miss a question, its idea comes here with the cause and the page.', noneState: 'No ideas in this state.',
  left: { zero: 'Put right by two right answers on two questions', one: 'One more right answer, on another question', other: 'Needs {count} right answers on different questions' },
  locked: 'You have an exam open. Questions, solutions and explanations come back once you hand it in.', look: 'See the old question and its solution', lookHint: 'This is the question you missed. Its solution is for reading only: putting it right asks you other questions.', lookFew: 'This is the question you missed, with its solution. There are few questions on this idea, so it may come back at the end.',
  fix: 'Put it right: a reminder and two questions', base: 'Begin with “{title}”', sure: 'You were sure of it', times: { one: 'Missed once', other: 'Missed {count} times' }, asked: { one: 'asked once in your exams', other: 'asked {count} times in your exams' },
  way: 'From wrong to right', step: 'question {n}', correct: 'Right', partial: 'Partly', incorrect: 'Wrong', blank: 'No answer', lesson: 'in the lesson', practice: 'in practice', exam: 'in an exam', review: 'in review',
});
const NEEDED: Record<State, number> = { open: 2, healing: 1, fixed: 0 };
const tone: Record<State, Tone> = { open: 'warning', healing: 'info', fixed: 'success' };
const marks = { correct: CircleCheck, partial: CircleDot, incorrect: CircleX, blank: CircleDashed } as const;

/** Two buds, one for each right answer that puts the idea right. */
const Buds = ({ left }: { left: number }) => (
  <span aria-hidden className="flex gap-1">{[0, 1].map((i) => <span key={i} className={cx('leaf-bud size-4 border-2 transition-colors duration-(--motion-calm)', i < 2 - left ? 'border-primary bg-primary' : 'border-line-strong')} />)}</span>
);

/** What was missed, kept apart from the way to put it right. It is asked for by hand, and says what it is not. */
function Old({ detail: d }: { detail: Detail }) {
  const say = useWords(own);
  const [open, setOpen] = useState(false);
  const id = useId();
  const { question, feedback } = d;
  if (!question || !feedback) return null;
  const picked = question.kind === 'choice' || question.kind === 'multi' || question.kind === 'boolean';
  return (
    <div className="border-t border-line pt-1">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="tap inline-flex items-center gap-1.5 text-small font-semibold">{say('look')}<ChevronDown size={18} aria-hidden className={cx('transition-transform duration-(--time-press) ease-press', open && 'rotate-180')} /></button>
      <Fold id={id} open={open}>{open ? (
        <div className="grid gap-5 pt-1 pb-2">
          <p className="text-small text-muted">{say(d.others >= 2 ? 'lookHint' : 'lookFew')}</p>
          <Stem text={question.stem} level={3} />
          {picked ? <AnswerForm question={question} value={feedback.given as Answer} onChange={() => undefined} locked solution={feedback.solution} /> : null}
          <FeedbackDetails feedback={feedback} kind={question.kind} />
        </div>
      ) : null}</Fold>
    </div>
  );
}

function Inside({ item }: { item: Mistake }) {
  const say = useWords(own);
  const { comma, number, relativeDay } = useI18n();
  const detail = useMistake(item.concept.id);
  if (detail.isPending) return <LoadingBlock lines={3} />;
  if (detail.isError) return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />;
  const d = detail.data;
  const base = d.why.kind === 'missing_base' ? d.why.concept : null;
  return (
    <div className="grid gap-5">
      {item.state === 'fixed' || d.locked ? null : (
        <div className="flex flex-wrap gap-2">
          {base ? <LinkButton to={practiceLink(item.subject.id, [base.id])}>{say('base', { title: base.title })}</LinkButton> : null}
          <LinkButton look={base ? 'quiet' : 'primary'} to={mendLink(item.subject.id, item.concept.id)}>{say('fix')}</LinkButton>
        </div>
      )}
      <Sides sides={d.sides} />
      <div className="grid gap-2">
        <h3 className="text-small font-semibold">{say('way')}</h3>
        <ol aria-label={say('way')} className="grid gap-1.5">
          {d.history.map((s, i) => {
            const Icon = marks[s.verdict];
            return <li key={i} className="flex items-center gap-2 text-small"><Icon size={18} aria-hidden className={s.verdict === 'correct' ? 'text-success-text' : 'text-warning-text'} /><span><strong className="font-semibold">{say(s.verdict)}</strong>{comma}{say(s.context)}{comma}<span className="text-muted">{say('step', { n: number(s.question) })}{comma}{relativeDay(s.at)}</span></span></li>;
          })}
        </ol>
        <p className="flex items-center gap-2 text-small"><Buds left={NEEDED[item.state]} />{say('left', { count: NEEDED[item.state] })}</p>
      </div>
      <Old detail={d} />
    </div>
  );
}

/** One idea in one line: what it is, why it went wrong, and how far it has come. Everything else opens under it. */
function Row({ item, open, first, onToggle }: { item: Mistake; open: boolean; /** Somebody came for this one. */ first: boolean; onToggle: () => void }) {
  const say = useWords(own);
  const why = useWhy();
  const { comma, relativeDay } = useI18n();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [wanted] = useState(first);
  useEffect(() => { if (wanted) { button.current?.scrollIntoView({ block: 'start' }); button.current?.focus({ preventScroll: true }); } }, [wanted]);
  const Icon = item.cause === 'blank' && item.why.kind === 'new_idea' ? blankIcon : whyIcon[item.why.kind];
  return (
    <li>
      <h2 className="text-base font-normal"><button ref={button} type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className="grid min-h-15 w-full grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-x-3 px-4 py-3 text-start transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @3xl/page:px-5">
        <Icon size={20} aria-hidden className="mt-1 text-icon-accent" />
        <span className="grid gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><bdi className="text-lead font-semibold">{item.concept.title}</bdi><Chip tone={tone[item.state]}>{say(item.state)}</Chip></span>
          <span className="text-small">{why(item.why, item.cause)}{item.confidence === 3 && item.state === 'open' && item.why.kind !== 'too_sure' ? `${comma}${say('sure')}` : ''}</span>
          <span className="text-small text-muted"><bdi>{item.subject.title}</bdi>{comma}{say('times', { count: item.times })}{comma}{relativeDay(item.last_at)}{item.asked > 0 ? `${comma}${say('asked', { count: item.asked })}` : ''}</span>
        </span>
        <ChevronDown size={18} aria-hidden className={cx('mt-1.5 text-icon-muted transition-transform duration-(--motion-calm)', open && 'rotate-180')} />
      </button></h2>
      <Fold id={id} open={open}>{open ? <div className="px-4 pt-1 pb-5 @3xl/page:ps-14 @3xl/page:pe-6"><Inside item={item} /></div> : null}</Fold>
    </li>
  );
}

function Causes({ causes }: { causes: Schemas['CauseCount'][] }) {
  const say = useWords(own);
  const { tx, number } = useI18n();
  const most = Math.max(1, ...causes.map((c) => c.count));
  return (
    <Tile className="grid content-start gap-3 p-5 @3xl/page:p-6 @4xl/page:sticky @4xl/page:top-4">
      <TileHead title={say('causes')} />
      <ul className="grid gap-2.5">
        {causes.map((c) => <li key={c.kind} className="grid gap-1 text-small"><span className="flex justify-between gap-3"><span>{tx('mistake', c.kind)}</span><strong className="tabular-nums">{number(c.count)}</strong></span><span aria-hidden className="well block h-2.5 overflow-hidden rounded-full"><span className="measured block h-full rounded-full bg-primary" style={{ width: `${(c.count / most) * 100}%` }} /></span></li>)}
      </ul>
    </Tile>
  );
}

/** What went wrong and why, until it is put right. Built from the answers themselves, so it cannot be edited or lost. */
export function Mistakes() {
  const { t, number } = useI18n();
  const c = useWords(classWords);
  const say = useWords(own);
  const [params, setParams] = useSearchParams();
  // The page of a lesson leads to one idea. After that the notebook is like any other time.
  const [asked] = useState(() => params.get('idea'));
  const [open, setOpen] = useState(asked);
  const subjects = useSubjects();
  const subject = params.get('subject') ?? '';
  const state = STATES.find((s) => s === params.get('state')) ?? null;
  const book = useQuery({ queryKey: [...keys.mistakes, subject, state], queryFn: () => api.get<Schemas['MistakesOut']>('/mistakes', { subject_id: subject || undefined, state: state ?? undefined }), placeholderData: keepPreviousData });
  const put = (key: string, value: string) => { const next = new URLSearchParams(params); next.delete('idea'); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true }); };
  const all = book.data;
  const total = all ? all.open + all.healing + all.fixed : 0;
  const waiting = all ? all.open + all.healing : 0;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="notebook" title={t('mistakes.title')} hint={say('hint')}
        action={waiting > 0 && !all?.locked ? <LinkButton to={recoveryLink(subject)}>{say('start')}</LinkButton> : null} />
      {book.isPending || subjects.isPending ? <LoadingBlock lines={5} /> : book.isError ? <ErrorState error={book.error} onRetry={() => void book.refetch()} /> : total === 0 && !subject ? (
        <Tile className="p-2"><EmptyState drawing={<Sketch name="sieve" show />} title={say('none')} hint={say('noneHint')} action={<LinkButton to="/study">{t('nav.study')}</LinkButton>} /></Tile>
      ) : (
        <div className="grid grid-cols-1 items-start gap-(--gap) @4xl/page:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="grid grid-cols-1 gap-(--gap)">
            {book.data.locked ? <Notice tone="info"><span className="flex items-center gap-2"><Lock size={18} aria-hidden />{say('locked')}</span></Notice> : null}
            <Tile className={cx('overflow-clip transition-opacity duration-(--motion-quick)', book.isPlaceholderData && 'opacity-60')}>
              <header className="grid gap-3 px-4 py-4 @3xl/page:flex @3xl/page:flex-wrap @3xl/page:items-end @3xl/page:justify-between @3xl/page:px-5">
                <div className="flex flex-wrap gap-1" role="group" aria-label={say('show')}>
                  {([null, ...STATES] as const).map((s) => <Button key={s ?? 'all'} look={state === s ? 'primary' : 'plain'} aria-pressed={state === s} className="min-h-11 px-2.5 text-small" onClick={() => { put('state', s ?? ''); setOpen(null); }}>{say(s ?? 'every')}{s && !book.data[s] ? null : ` ${number(s ? book.data[s] : total)}`}</Button>)}
                </div>
                {subjects.data && subjects.data.length > 1 ? <div className="@3xl/page:w-52"><SelectField label={c('subject')} value={subject} onChange={(e) => put('subject', e.target.value)}><option value="">{say('all')}</option>{subjects.data.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField></div> : null}
              </header>
              {book.data.items.length === 0 ? <p className="border-t border-line p-5 text-muted">{say('noneState')}</p> : <ul aria-label={say('ideas')} className="rule border-t border-line">{book.data.items.map((x) => <Row key={x.concept.id} item={x} open={open === x.concept.id} first={open === asked && asked === x.concept.id} onToggle={() => setOpen(open === x.concept.id ? null : x.concept.id)} />)}</ul>}
              {book.data.items.length > 1 ? <p className="border-t border-line px-4 py-3 text-small text-muted @3xl/page:px-5">{say('order')}</p> : null}
            </Tile>
          </div>
          {book.data.causes.length > 0 ? <Causes causes={book.data.causes} /> : null}
        </div>
      )}
    </div>
  );
}
