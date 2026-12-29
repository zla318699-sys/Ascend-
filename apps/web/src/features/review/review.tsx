import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { newId } from '@/api/id';
import { keys, refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useOnline } from '@/app/online';
import { practiceLink } from '@/features/practice/links';
import { Ladder } from '@/features/review/ladder';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { EmptyState, ErrorState, Held, LoadingBlock, Notice, Skeleton, useErrorText, useToast } from '@/ui/feedback';
import { Turning } from '@/ui/moves';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Tile, TileHead } from '@/ui/tile';
import { CardDialog } from './card-dialog';
import { Desk, type Grade } from './desk';
import { dueNow, ideaFirst, outbox } from './outbox';
import { loadQueue, packForTheRoad, type Queue, type QueueCard as Card } from './turn';

const own = words({
  at: 'السؤال {n} من {total}',
  result: 'افتكرت {right} من {total}.', fell: 'اللي وقع منك النهارده', other: { one: 'جرّب أسئلة تانية عليه', two: 'جرّب أسئلة تانية عليهم', few: 'جرّب أسئلة تانية عليهم', many: 'جرّب أسئلة تانية عليهم', other: 'جرّب أسئلة تانية عليهم' }, otherHint: 'أسئلة مختلفة على نفس الفكرة، عشان تفتكر الفكرة نفسها مش شكل السؤال.',
}, {
  at: 'Question {n} of {total}',
  result: 'You remembered {right} of {total}.', fell: 'What fell out today', other: { one: 'Try other questions on it', other: 'Try other questions on them' }, otherHint: 'Different questions on the same idea, so that you remember the idea and not the look of a question.',
});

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
  const [params] = useSearchParams();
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
    let retry: ReturnType<typeof setTimeout> | undefined;
    void outbox.waiting().then(async (n) => {
      // What was left here on an earlier visit is said as well.
      if (!online) { setWaiting(n); return; }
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
  const due = ideaFirst(ahead ? cards.filter((c) => !done.has(c.id)) : dueNow(cards, over, now), params.get('idea'));
  const card = due[0];
  const later = cards.filter((c) => !done.has(c.id)).length;
  const total = done.size + due.length;
  const marks = [...done.values()];

  const grade = (value: Grade, ms: number) => {
    if (!card) return;
    setDone((d) => new Map(d).set(card.id, { card, grade: value }));
    // Whatever else shows what waits counts it out at once.
    client.setQueryData<Queue>(keys.reviews, (q) => q && { ...q, cards: q.cards.filter((c) => c.id !== card.id) });
    window.scrollTo({ top: 0 });
    outbox.add({ card_id: card.id, client_id: newId(), grade: value, reviewed_at: new Date().toISOString(), response_ms: Math.min(ms, 600_000) })
      .then((r) => { setWaiting(r.waiting); if (r.sent && due.length === 1) refreshProgress(client); }, (error: unknown) => toast(say(error), 'error'));
  };

  // Where a card lies, what waits for the network goes on in the same line. The strip at the top of the page has said the rest, and the room belongs to the card.
  const waits = <span role="status">{waiting > 0 ? `${comma}${t('review.waiting', { count: waiting })}` : null}</span>;
  const head = (
    <PageHead thing="cards" title={t('review.title')} action={<IconButton label={t('review.addCard')} onClick={() => setWriting(true)}><Plus size={22} aria-hidden /></IconButton>}
      hint={<Held known={!queue.isPending} lines={[1, 1]}>{card ? <><Turning>{`${words('at', { n: number(done.size + 1), total: number(total) })}${comma}${t('review.about', { time: minutes(Math.max(1, Math.round(due.length * 0.75))) })}`}</Turning>{waits}</> : queue.data?.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : t('review.methodHint')}</Held>} />
  );
  const said = <>{!online ? <Notice tone="warning" live>{t('review.offline')}</Notice> : null}{waiting > 0 ? <Notice tone="info" live>{t('review.waiting', { count: waiting })}</Notice> : null}</>;
  const write = <CardDialog open={writing} onClose={() => setWriting(false)} />;
  // A question lies on its sheet, on a table of its own. What comes before and after it is a page like the others.
  if (card) return <><Desk card={card} left={due.length} onGrade={grade}>{head}</Desk>{write}</>;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      {head}
      {said}
      {queue.isPending ? <LoadingBlock lines={4} /> : queue.isError ? <ErrorState error={queue.error} onRetry={() => void queue.refetch()} />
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
      {write}
    </div>
  );
}
