import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, OfflineError } from '@/api/client';
import { newId } from '@/api/id';
import { readDevice, writeDevice } from '@/api/offline';
import { keys, refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useOnline } from '@/app/online';
import { Ladder } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { EmptyState, ErrorState, Held, LoadingBlock, Notice, Skeleton, useErrorText, useToast } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Tile, TileHead } from '@/ui/tile';
import { CardDialog } from './card-dialog';
import { Desk, type Grade } from './desk';
import { dueNow, outbox } from './outbox';

type Queue = Schemas['QueueOut'];
const PACK = 'reviews.pack';

/** Two days of cards stay on the device, so a journey without a connection is not a lost day. */
async function loadQueue(): Promise<Queue> {
  try {
    const queue = await api.get<Queue>('/reviews/queue', { horizon_days: 2, limit: 200 });
    await writeDevice(PACK, queue);
    return queue;
  } catch (error) {
    const kept = error instanceof OfflineError ? await readDevice<Queue>(PACK) : undefined;
    if (kept) return kept;
    throw error;
  }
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
  const { t, relativeDay } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const say = useErrorText();
  const online = useOnline();
  const { ladder = [1, 4, 7, 14, 30, 60] } = useAccount().user.preferences;
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const [ahead, setAhead] = useState(false);
  const [waiting, setWaiting] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [writing, setWriting] = useState(false);
  const queue = useQuery({ queryKey: keys.reviews, queryFn: loadQueue, networkMode: 'always', staleTime: 0 });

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
  const due = ahead ? cards.filter((c) => !done.has(c.id)) : dueNow(cards, done, now);
  const card = due[0];
  const later = cards.filter((c) => !done.has(c.id)).length;

  const grade = (value: Grade, ms: number) => {
    if (!card) return;
    setDone((d) => new Set([...d, card.id]));
    window.scrollTo({ top: 0 });
    outbox.add({ card_id: card.id, client_id: newId(), grade: value, reviewed_at: new Date().toISOString(), response_ms: Math.min(ms, 600_000) })
      .then((r) => { setWaiting(r.waiting); if (r.sent && due.length === 1) refreshProgress(client); }, (error: unknown) => toast(say(error), 'error'));
  };

  const actions = <><LinkButton to="/review/palace" look="quiet">{t('review.palace')}</LinkButton><Button look="plain" onClick={() => setWriting(true)}>{t('review.addCard')}</Button></>;
  const said = <>{!online ? <Notice tone="warning" live>{t('review.offline')}</Notice> : null}{waiting > 0 ? <Notice tone="info" live>{t('review.waiting', { count: waiting })}</Notice> : null}</>;
  const write = <CardDialog open={writing} onClose={() => setWriting(false)} />;
  if (card) return <><Desk card={card} done={done.size} left={due.length} onGrade={grade} actions={actions}>{said}</Desk>{write}</>;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="cards" word="Recall" title={t('review.title')} hint={<Held known={!queue.isPending} lines={[1, 1]}>{queue.data?.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : t('review.methodHint')}</Held>} action={actions} />
      {said}
      {queue.isPending ? <LoadingBlock lines={4} /> : queue.isError ? <ErrorState error={queue.error} onRetry={() => void queue.refetch()} />
        : <div className="bento items-start @4xl/page:grid-cols-2">
            <Tile className="@container grid content-center p-2"><EmptyState {...(done.size > 0 ? { thing: 'seed' as const } : { drawing: <Sketch name="basket" show /> })} title={t(done.size > 0 ? 'review.doneTitle' : 'review.emptyTitle')} hint={<>{t(done.size > 0 ? 'review.doneHint' : 'review.emptyHint')} {queue.data.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : ''}</>}
              action={later > 0 ? <Button look="quiet" onClick={() => setAhead(true)}>{t('review.extra')}</Button> : done.size > 0 ? <LinkButton to="/">{t('study.toToday')}</LinkButton> : <LinkButton to="/study">{t('nav.study')}</LinkButton>} /></Tile>
            <div className="grid grid-cols-1 gap-(--gap)">
              <Week />
              <Tile className="grid gap-2 p-5 @3xl/page:p-6"><TileHead title={t('home.method')} /><Ladder days={ladder} /><p className="text-small text-muted">{t('review.methodHint')}</p></Tile>
            </div>
          </div>}
      {write}
    </div>
  );
}
