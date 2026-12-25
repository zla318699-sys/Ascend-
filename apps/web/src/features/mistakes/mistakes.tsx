import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronDown, Lock } from 'lucide-react';
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink, recoveryLink } from '@/features/advice/advice';
import { FeedbackDetails } from '@/features/study/feedback';
import { AnswerForm, Stem, type Answer } from '@/features/study/question';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Chip, EmptyState, ErrorState, LoadingBlock, Notice, type Tone } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { SelectField } from '@/ui/field';
import { Fold } from '@/ui/motion';
import { PageHead } from '@/ui/stage';
import { staysBeside } from '@/ui/stays';
import { Tile, TileHead } from '@/ui/tile';

type Mistake = Schemas['MistakeOut'];
type State = Mistake['state'];

const own = words({
  hint: 'كل فكرة غلطت فيها بتفضل هنا لحد ما تجاوب عليها صح مرتين، وفي سؤالين مختلفين.', start: 'ابدأ جلسة علاج', all: 'كل المواد',
  open: 'مفتوحة', healing: 'بتتصلّح', fixed: 'اتصلّحت', show: 'الحالة', every: 'الكل', causes: 'ليه بتغلط؟', none: 'مفيش أخطاء هنا', noneHint: 'لما تغلط في سؤال، الفكرة بتيجي هنا ومعاها السبب والصفحة.', noneState: 'مفيش أفكار في الحالة دي.',
  left: { zero: 'اتصلّحت', one: 'إجابة صح كمان وتتصلّح', two: 'إجابتين صح في سؤالين وتتصلّح', few: '{count} إجابات صح وتتصلّح', many: '{count} إجابة صح وتتصلّح', other: '{count} إجابة صح وتتصلّح' },
  locked: 'عندك امتحان شغّال. الأسئلة والحلول هترجع بعد ما تسلّمه.', look: 'شوف السؤال والحل', fix: 'صلّحها دلوقتي', sure: 'كنت متأكد منها', times: { one: 'غلطت فيها مرة', two: 'غلطت فيها مرتين', few: 'غلطت فيها {count} مرات', many: 'غلطت فيها {count} مرة', other: 'غلطت فيها {count} مرة' },
}, {
  hint: 'Every idea you got wrong stays here until you answer it right twice, on two different questions.', start: 'Start a recovery session', all: 'All subjects',
  open: 'Open', healing: 'Mending', fixed: 'Put right', show: 'State', every: 'All', causes: 'Why it goes wrong', none: 'No mistakes here', noneHint: 'When you miss a question, its idea comes here with the cause and the page.', noneState: 'No ideas in this state.',
  left: { zero: 'Put right', one: 'One more right answer mends it', other: '{count} right answers on different questions mend it' },
  locked: 'You have an exam running. Questions and solutions come back once you hand it in.', look: 'See the question and its solution', fix: 'Put it right now', sure: 'You were sure of it', times: { one: 'Missed once', other: 'Missed {count} times' },
});
const NEEDED: Record<State, number> = { open: 2, healing: 1, fixed: 0 };
const tone: Record<State, Tone> = { open: 'error', healing: 'due', fixed: 'success' };

/** Two buds, one for each right answer that puts the idea right. */
const Buds = ({ left }: { left: number }) => (
  <span aria-hidden className="flex gap-1">{[0, 1].map((i) => <span key={i} className={cx('leaf-bud size-4 border-2 transition-colors duration-(--motion-calm)', i < 2 - left ? 'border-primary bg-primary' : 'border-line-strong')} />)}</span>
);

function Row({ item }: { item: Mistake }) {
  const say = useWords(own);
  const { comma, tx, relativeDay } = useI18n();
  const [open, setOpen] = useState(false);
  const id = useId();
  const { question, feedback } = item;
  const picked = question?.kind === 'choice' || question?.kind === 'multi' || question?.kind === 'boolean';
  return (
    <li className="grid gap-3 py-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-0.5"><h2 className="font-title text-heading"><bdi>{item.concept.title}</bdi></h2><p className="text-small text-muted"><bdi>{item.subject.title}</bdi>{comma}{say('times', { count: item.times })}{comma}{relativeDay(item.last_at)}</p></div>
        <Chip tone={tone[item.state]}>{say(item.state)}</Chip>
      </header>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-small">
        <span className="flex items-center gap-2"><Buds left={NEEDED[item.state]} />{say('left', { count: NEEDED[item.state] })}</span>
        {item.cause ? <span className="font-semibold">{tx('mistake', item.cause)}</span> : null}
        {item.confidence === 3 && item.state === 'open' ? <span className="text-warning-text">{say('sure')}</span> : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {item.state === 'fixed' ? null : <LinkButton look="quiet" to={practiceLink(item.subject.id, [item.concept.id])}>{say('fix')}</LinkButton>}
        {question && feedback ? <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="tap inline-flex items-center gap-1.5 text-small font-semibold">{say('look')}<ChevronDown size={18} aria-hidden className={cx('transition-transform duration-(--time-press) ease-press', open && 'rotate-180')} /></button> : null}
      </div>
      {question && feedback ? (
        <Fold id={id} open={open}>
          <div className="grid gap-5 pt-1 pb-2">
            <Stem text={question.stem} level={3} />
            {picked ? <AnswerForm question={question} value={feedback.given as Answer} onChange={() => undefined} locked solution={feedback.solution} /> : null}
            <FeedbackDetails feedback={feedback} kind={question.kind} />
          </div>
        </Fold>
      ) : null}
    </li>
  );
}

function Causes({ causes }: { causes: Schemas['CauseCount'][] }) {
  const say = useWords(own);
  const { tx, number } = useI18n();
  const most = Math.max(1, ...causes.map((c) => c.count));
  return (
    <Tile className="grid content-start gap-3 p-5 @3xl/page:p-6">
      <TileHead title={say('causes')} />
      <ul className="grid gap-2.5">
        {causes.map((c) => <li key={c.kind} className="grid gap-1 text-small"><span className="flex justify-between gap-3"><span>{tx('mistake', c.kind)}</span><strong className="tabular-nums">{number(c.count)}</strong></span><span aria-hidden className="well block h-2.5 overflow-hidden rounded-full"><span className="grow-in block h-full rounded-full bg-primary" style={{ width: `${(c.count / most) * 100}%` }} /></span></li>)}
      </ul>
    </Tile>
  );
}

/** What went wrong and why, until it is put right. Built from the answers themselves, so it cannot be edited or lost. */
export function Mistakes() {
  const { t, number } = useI18n();
  const say = useWords(own);
  const [params, setParams] = useSearchParams();
  const subjects = useSubjects();
  const subject = params.get('subject') ?? '';
  const state = (['open', 'healing', 'fixed'] as const).find((s) => s === params.get('state')) ?? null;
  const book = useQuery({ queryKey: [...keys.mistakes, subject, state], queryFn: () => api.get<Schemas['MistakesOut']>('/mistakes', { subject_id: subject || undefined, state: state ?? undefined }), placeholderData: keepPreviousData });
  const put = (key: string, value: string) => { const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); setParams(next, { replace: true }); };
  const all = book.data;
  const total = all ? all.open + all.healing + all.fixed : 0;
  const waiting = all ? all.open + all.healing : 0;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="notebook" word="Mend" title={t('mistakes.title')} hint={say('hint')}
        action={<>{waiting > 0 && !all?.locked ? <LinkButton to={recoveryLink(subject)}>{say('start')}</LinkButton> : null}<LinkButton look="quiet" to="/study">{t('nav.study')}</LinkButton></>} />
      {book.isPending ? <LoadingBlock lines={5} /> : book.isError ? <ErrorState error={book.error} onRetry={() => void book.refetch()} /> : total === 0 ? (
        <Tile className="p-2"><EmptyState drawing={<Sketch name="sieve" show />} title={say('none')} hint={say('noneHint')} action={<LinkButton to="/study">{t('nav.study')}</LinkButton>} /></Tile>
      ) : (
        <div className="bento items-start @4xl/page:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
          <div ref={staysBeside} className="grid gap-(--gap) @4xl/page:beside-4">
            <Tile className="grid gap-4 p-5 @3xl/page:p-6">
              {subjects.data && subjects.data.length > 1 ? <SelectField label={t('classes.subject')} value={subject} onChange={(e) => put('subject', e.target.value)}><option value="">{say('all')}</option>{subjects.data.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField> : null}
              <Segmented label={say('show')} value={state ?? 'all'} onChange={(v) => put('state', v === 'all' ? '' : v)}
                options={[{ value: 'all', label: say('every') }, ...(['open', 'healing', 'fixed'] as const).map((s) => ({ value: s, label: book.data[s] ? `${say(s)} (${number(book.data[s])})` : say(s) }))]} />
            </Tile>
            {book.data.causes.length > 0 ? <Causes causes={book.data.causes} /> : null}
          </div>
          <div className={cx('grid gap-(--gap) transition-opacity duration-(--motion-quick)', book.isPlaceholderData && 'opacity-60')}>
            {book.data.locked ? <Notice tone="info"><span className="flex items-center gap-2"><Lock size={18} aria-hidden />{say('locked')}</span></Notice> : null}
            {book.data.items.length === 0 ? <Tile className="p-6"><p className="text-muted">{say('noneState')}</p></Tile> : <Tile className="px-5 @3xl/page:px-6"><ul className="rule">{book.data.items.map((x) => <Row key={x.concept.id} item={x} />)}</ul></Tile>}
          </div>
        </div>
      )}
    </div>
  );
}
