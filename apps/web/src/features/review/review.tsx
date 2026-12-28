import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { api } from '@/api/client';
import { newId } from '@/api/id';
import { keys, refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useOnline } from '@/app/online';
import { practiceLink } from '@/features/advice/advice';
import { SourceLine } from '@/features/study/source';
import { Ladder } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Chip, EmptyState, ErrorState, Held, LoadingBlock, Notice, Skeleton, useErrorText, useToast } from '@/ui/feedback';
import { Turning } from '@/ui/moves';
import { Sketch } from '@/ui/sketch';
import { TextArea } from '@/ui/field';
import { Pieces, type Piece } from '@/ui/progress';
import { PageHead } from '@/ui/stage';
import { Prose, Section } from '@/ui/text';
import { Tile, TileHead } from '@/ui/tile';
import { CardDialog } from './card-dialog';
import { dueNow, outbox } from './outbox';
import { loadQueue, packForTheRoad, turnCard, type How, type QueueCard as Card } from './turn';
import { dirOf } from '@/ui/direction';

type Grade = 1 | 2 | 3 | 4;

const own = words({
  at: 'السؤال {n} من {total}', explain: 'اشرح «{title}» بكلامك', write: 'اكتب اللي فاكره', writeHint: 'المحاولة نفسها بتثبّت، حتى لو الكلام ناقص.', said: 'قلتها في سري، ورّيني', compare: 'قارن إجابتي',
  first: 'أول مراجعة ليها', seen: 'راجعتها {times}، وآخرها {when}', back: 'الإجابة', right: 'اللي قلته صح', again: 'نفس الفكرة بكلام تاني', tomorrow: 'تمام، رجّعهالي بكرة',
  result: 'افتكرت {right} من {total}.', fell: 'اللي وقع منك النهارده', other: { one: 'جرّب أسئلة تانية عليه', two: 'جرّب أسئلة تانية عليهم', few: 'جرّب أسئلة تانية عليهم', many: 'جرّب أسئلة تانية عليهم', other: 'جرّب أسئلة تانية عليهم' }, otherHint: 'أسئلة مختلفة على نفس الفكرة، عشان تفتكر الفكرة نفسها مش شكل السؤال.',
}, {
  at: 'Question {n} of {total}', explain: 'Explain “{title}” in your own words', write: 'Write what you remember', writeHint: 'Trying is what makes it last, even when it is incomplete.', said: 'I said it to myself, show me', compare: 'Compare my answer',
  first: 'Its first review', seen: 'Reviewed {times}, last {when}', back: 'The answer', right: 'What you got right', again: 'The same idea in other words', tomorrow: 'Got it, bring it back tomorrow',
  result: 'You remembered {right} of {total}.', fell: 'What fell out today', other: { one: 'Try other questions on it', other: 'Try other questions on them' }, otherHint: 'Different questions on the same idea, so that you remember the idea and not the look of a question.',
});

const GRADES = [
  { grade: 1, key: 'again', look: 'bg-error-soft text-error-text' },
  { grade: 2, key: 'hard', look: 'bg-warning-soft text-warning-text' },
  { grade: 3, key: 'good', look: 'bg-primary-soft text-on-primary-soft' },
  { grade: 4, key: 'easy', look: 'bg-success-soft text-success-text' },
] as const;

function useDays() {
  const { t, number } = useI18n();
  return (days: number) => (days < 1.5 ? t('review.tomorrow') : number(Math.round(days), { style: 'unit', unit: 'day', unitDisplay: 'long' }));
}

/**
 * One question. The answer is not in the page and has not left the server until the learner has written something, has
 * said it to themselves, or admits that it is gone. How well it went is asked only after that.
 */
function CardView({ card, onGrade }: { card: Card; onGrade: (grade: Grade, ms: number) => void }) {
  const { comma, t, relativeDay } = useI18n();
  const say = useWords(own);
  const days = useDays();
  const [text, setText] = useState('');
  const [hint, setHint] = useState(false);
  const [started] = useState(() => performance.now());
  const answer = useRef<HTMLHeadingElement>(null);
  const turn = useMutation({ mutationFn: (how: How) => turnCard(card.id, how, how === 'wrote' ? text : ''), networkMode: 'always' });
  const { data: back, variables: how } = turn;
  const turned = back !== undefined;
  const forgot = how === 'forgot';
  const grade = (value: Grade) => onGrade(value, Math.round(performance.now() - started));
  useEffect(() => { if (turned) answer.current?.focus({ preventScroll: true }); }, [turned]);
  const press = useEffectEvent((e: KeyboardEvent) => {
    if (!turned || forgot || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const value = '1234'.indexOf(e.key.replace(/[١-٤]/, (d) => String('٠١٢٣٤'.indexOf(d)))) + 1;
    if (value > 0) grade(value as Grade);
  });
  useEffect(() => { const key = (e: KeyboardEvent) => press(e); window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, []);
  const [source] = card.sources;
  return (
    <article className="grid gap-4">
      <div key={turned ? 'back' : 'front'} className={cx('card-face tile ink-room grid gap-4 p-5 @2xl/page:gap-5 @2xl/page:p-8', turned && 'turned')}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-small text-muted">
          <span><bdi>{card.subject}</bdi>{source?.document_id && source.title ? <>{comma}<bdi>{source.title}</bdi></> : null}</span>
          {card.kind === 'own' ? <Chip>{t('review.own')}</Chip> : <span>{card.reviews > 0 && card.last_reviewed_at ? say('seen', { times: t('common.times', { count: card.reviews }), when: relativeDay(card.last_reviewed_at) }) : say('first')}</span>}
        </div>
        <h2 className="text-title" dir={card.kind === 'own' ? dirOf(card.front) : undefined}>{card.kind === 'own' ? card.front : say('explain', { title: card.front })}</h2>
        {card.hint ? (hint || turned ? <p dir={dirOf(card.hint)} className="well px-4 py-3 text-small">{card.hint}</p> : <Button look="plain" className="-mx-3 w-fit" onClick={() => setHint(true)}>{t('review.hint')}</Button>) : null}
        {turned ? (
          <div className="appear grid gap-4 border-t border-line pt-4">
            {how === 'wrote' ? <div><h3 className="text-small text-muted">{t('study.yourAnswer')}</h3><p dir={dirOf(text)} className="measure whitespace-pre-line">{text}</p></div> : null}
            <div><h3 ref={answer} tabIndex={-1} className="text-small text-muted outline-none">{say('back')}</h3><Prose text={back.back} className="text-reading" /></div>
            {back.check?.matched.length ? <Notice tone="success">{say('right')}: <span dir="auto">{back.check.matched.map((m) => m.text).join(comma)}</span></Notice> : null}
            {back.check?.missing.length ? <Notice tone="due">{t('study.missing')}: <span dir="auto">{back.check.missing.map((m) => m.text).join(comma)}</span></Notice> : null}
            {back.again ? <div className="well px-4 py-3"><h3 className="text-small font-semibold">{say('again')}</h3><p dir={dirOf(back.again)} className="measure whitespace-pre-line">{back.again}</p></div> : null}
            {card.kind === 'concept' ? <SourceLine source={back.sources[0]} /> : null}
          </div>
        ) : <TextArea label={say('write')} hint={say('writeHint')} rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />}
        {turn.isError ? <ErrorState error={turn.error} /> : null}
      </div>
      {!turned ? (
        <div className="flex flex-wrap gap-2.5 @2xl/page:justify-center">
          <Button size="large" className="flex-1 @2xl/page:max-w-80" busy={turn.isPending && !forgot} onClick={() => turn.mutate(text.trim() ? 'wrote' : 'said')}>{say(text.trim() ? 'compare' : 'said')}</Button>
          <Button size="large" look="quiet" className="px-6" busy={turn.isPending && forgot} onClick={() => turn.mutate('forgot')}>{t('study.dontKnow')}</Button>
        </div>
      ) : forgot ? <Button size="large" className="@2xl/page:mx-auto @2xl/page:w-80" onClick={() => grade(1)}>{say('tomorrow')}</Button> : (
        <fieldset className="grid gap-3">
          <legend className="mx-auto mb-3 text-small font-semibold">{t('review.question')}{back.check ? <span className="font-normal text-muted"> {t('review.suggest', { grade: t(`review.${GRADES[back.check.suggested_grade - 1]!.key}`) })}</span> : null}</legend>
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(({ grade: value, key, look }) => (
              <button key={key} type="button" onClick={() => grade(value)} className={cx('tap clay grid justify-items-center gap-0.5 rounded-control px-1 py-3.5', look, back.check?.suggested_grade === value && 'outline-2 outline-offset-2 outline-current')}>
                <span className="font-semibold">{t(`review.${key}`)}</span><span className="text-micro">{days(card.next_days[key])}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </article>
  );
}

/** What fell out of memory in this sitting, and a way to meet the same ideas in questions that look different. */
function Fell({ cards }: { cards: Card[] }) {
  const { comma } = useI18n();
  const say = useWords(own);
  const ideas = cards.filter((c) => c.concept_id);
  if (cards.length === 0) return null;
  return (
    <Tile className="grid gap-3 p-5 @3xl/page:p-6">
      <TileHead title={say('fell')} />
      <p>{cards.map((c, i) => <span key={c.id}>{i > 0 ? comma : null}<bdi className="font-semibold">{c.front}</bdi></span>)}</p>
      {ideas.length > 0 ? <><p className="measure text-small text-muted">{say('otherHint')}</p><LinkButton className="w-fit" to={practiceLink(null, ideas.map((c) => c.concept_id!))}>{say('other', { count: ideas.length })}</LinkButton></> : null}
    </Tile>
  );
}

function Week() {
  const { t, date, percent, number } = useI18n();
  const summary = useQuery({ queryKey: [...keys.reviews, 'summary'], queryFn: () => api.get<Schemas['ReviewSummary']>('/reviews/summary') });
  if (summary.isLoading) return <Skeleton className="h-56 rounded-tile @3xl/page:h-52" />;
  if (!summary.data || summary.data.cards === 0) return null;
  const { week, retention, factor } = summary.data;
  return (
    <Tile className="p-5 @3xl/page:p-6"><Section title={t('review.week')} hint={retention ? `${t('review.retention', { value: percent(retention.rate) })}.${factor !== 1 ? ` ${t('review.factor', { value: number(factor, { maximumFractionDigits: 2 }) })}.` : ''}` : undefined}>
      <ul className="grid grid-cols-7 gap-1.5 text-center">
        {week.map((d) => <li key={d.day} className={cx('grid gap-0.5 rounded-control px-1 py-2.5', d.count > 0 ? 'bg-primary-soft text-on-primary-soft' : 'well text-muted')}><span className="text-micro"><span aria-hidden className="@2xl/page:hidden">{date(`${d.day}T12:00`, { weekday: 'narrow' })}</span><span className="@max-2xl/page:sr-only">{date(`${d.day}T12:00`, { weekday: 'short' })}</span></span><strong>{number(d.count)}</strong></li>)}
      </ul>
    </Section></Tile>
  );
}

export function Review() {
  const { comma, t, number, relativeDay, minutes } = useI18n();
  const words = useWords(own);
  const client = useQueryClient();
  const toast = useToast();
  const say = useErrorText();
  const online = useOnline();
  const { ladder = [1, 4, 7, 14, 30, 60] } = useAccount().user.preferences;
  const [done, setDone] = useState<ReadonlyMap<string, { card: Card; grade: Grade }>>(new Map());
  const [ahead, setAhead] = useState(false);
  const [waiting, setWaiting] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [writing, setWriting] = useState(false);
  const queue = useQuery({ queryKey: keys.reviews, queryFn: loadQueue, networkMode: 'always', staleTime: 0 });
  const here = queue.data !== undefined;

  // Two days of cards stay on the device, so a journey without a connection is not a lost day.
  useEffect(() => { if (online && here) void packForTheRoad(); }, [online, here]);
  useEffect(() => {
    if (!online) return;
    let retry: ReturnType<typeof setTimeout> | undefined;
    void outbox.waiting().then(async (n) => {
      if (n === 0) return;
      const result = await outbox.flush();
      setWaiting(result.waiting);
      if (!result.sent) retry = setTimeout(() => setAttempt((n) => n + 1), 15_000);
      if (result.sent) { toast(t('review.synced')); refreshProgress(client); }
    }).catch((error: unknown) => toast(say(error), 'error'));
    return () => clearTimeout(retry);
  }, [online, attempt, client, toast, t, say]);

  const now = new Date();
  const cards = queue.data?.cards ?? [];
  const over = new Set(done.keys());
  const due = ahead ? cards.filter((c) => !done.has(c.id)) : dueNow(cards, over, now);
  const card = due[0];
  const later = cards.filter((c) => !done.has(c.id)).length;
  const total = done.size + due.length;
  const marks = [...done.values()];

  const grade = (value: Grade, ms: number) => {
    if (!card) return;
    setDone((d) => new Map(d).set(card.id, { card, grade: value }));
    window.scrollTo({ top: 0 });
    outbox.add({ card_id: card.id, client_id: newId(), grade: value, reviewed_at: new Date().toISOString(), response_ms: Math.min(ms, 600_000) })
      .then((r) => { setWaiting(r.waiting); if (r.sent && due.length === 1) refreshProgress(client); }, (error: unknown) => toast(say(error), 'error'));
  };

  const pieces: Piece[] = [...marks.map((m): Piece => (m.grade === 1 ? 'parked' : 'done')), ...due.map((_, i): Piece => (i === 0 ? 'now' : 'left'))];
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="cards" title={t('review.title')} action={<IconButton label={t('review.addCard')} onClick={() => setWriting(true)}><Plus size={22} aria-hidden /></IconButton>}
        hint={<Held known={!queue.isPending} lines={[1, 1]}>{card ? <Turning>{`${words('at', { n: number(done.size + 1), total: number(total) })}${comma}${t('review.about', { time: minutes(Math.max(1, Math.round(due.length * 0.75))) })}`}</Turning> : queue.data?.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : t('review.methodHint')}</Held>}>
        {card && pieces.length < 40 ? <Pieces pieces={pieces} label={t('review.left', { count: due.length })} className="mx-auto mt-3 w-full max-w-3xl" /> : null}
      </PageHead>
      {!online ? <Notice tone="warning" live>{t('review.offline')}</Notice> : null}
      {waiting > 0 ? <Notice tone="info" live>{t('review.waiting', { count: waiting })}</Notice> : null}
      {queue.isPending ? <LoadingBlock lines={4} /> : queue.isError ? <ErrorState error={queue.error} onRetry={() => void queue.refetch()} />
        : card ? <div className="mx-auto w-full max-w-3xl"><CardView key={card.id} card={card} onGrade={grade} /></div>
          : <div className="bento items-start @4xl/page:grid-cols-2">
            <div className="grid grid-cols-1 gap-(--gap)">
              <Tile className="@container grid content-center p-2"><EmptyState {...(done.size > 0 ? { thing: 'seed' as const } : { drawing: <Sketch name="basket" show /> })} title={t(done.size > 0 ? 'review.doneTitle' : 'review.emptyTitle')} hint={<>{done.size > 0 ? words('result', { right: number(marks.filter((m) => m.grade > 1).length), total: number(done.size) }) : null} {t(done.size > 0 ? 'review.doneHint' : 'review.emptyHint')} {queue.data.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : ''}</>}
                action={later > 0 ? <Button look="quiet" onClick={() => setAhead(true)}>{t('review.extra')}</Button> : done.size > 0 ? <LinkButton look="quiet" to="/">{t('study.toToday')}</LinkButton> : <LinkButton to="/study">{t('nav.study')}</LinkButton>} /></Tile>
              <Fell cards={marks.filter((m) => m.grade === 1).map((m) => m.card)} />
            </div>
            <div className="grid grid-cols-1 gap-(--gap)">
              <Week />
              <Tile className="grid gap-2 p-5 @3xl/page:p-6"><TileHead title={t('home.method')} /><Ladder days={ladder} /><p className="text-small text-muted">{t('review.methodHint')}</p></Tile>
            </div>
          </div>}
      <CardDialog open={writing} onClose={() => setWriting(false)} />
    </div>
  );
}
