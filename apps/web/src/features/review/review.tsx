import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, OfflineError } from '@/api/client';
import { newId } from '@/api/id';
import { readDevice, writeDevice } from '@/api/offline';
import { keys, refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useOnline } from '@/app/online';
import { SourceLine } from '@/features/study/source';
import { Ladder } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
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
import { dirOf } from '@/ui/direction';

type Queue = Schemas['QueueOut'];
type Card = Schemas['QueueCard'];
type Grade = 1 | 2 | 3 | 4;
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

function CardView({ card, onGrade }: { card: Card; onGrade: (grade: Grade, ms: number) => void }) {
  const { comma, t, percent } = useI18n();
  const online = useOnline();
  const days = useDays();
  const [text, setText] = useState('');
  const [turned, setTurned] = useState(false);
  const [hint, setHint] = useState(false);
  const [started] = useState(() => performance.now());
  const check = useMutation({ mutationFn: () => api.post<Schemas['CheckOut']>(`/cards/${card.id}/check`, { text }) });
  const { mutate: compare } = check;
  const turn = () => { setTurned(true); if (text.trim() && online) compare(); };
  useEffect(() => {
    if (!turned) return;
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return;
      const grade = '1234'.indexOf(e.key.replace(/[١-٤]/, (d) => String('٠١٢٣٤'.indexOf(d)))) + 1;
      if (grade > 0) onGrade(grade as Grade, Math.round(performance.now() - started));
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [turned, onGrade, started]);
  return (
    <article className="grid gap-5">
      <div key={turned ? 'back' : 'front'} className={cx('card-face tile ink-room grid gap-5 px-6 py-7 @2xl/page:px-9 @2xl/page:py-9', turned && 'turned')}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-small text-muted"><bdi>{card.subject}</bdi>{card.kind === 'own' ? <Chip>{t('review.own')}</Chip> : <span>{t('review.recallNow', { value: percent(card.recall) })}</span>}</div>
        <h2 className="text-title">{card.kind === 'own' ? card.front : t('review.explainPrompt', { title: card.front })}</h2>
        {card.hint ? (hint || turned ? <p dir={dirOf(card.hint)} className="well px-4 py-3 text-small">{card.hint}</p> : <Button look="plain" className="w-fit" onClick={() => setHint(true)}>{t('review.hint')}</Button>) : null}
        {turned ? (
          <div className="appear grid gap-4 border-t border-line pt-4">
            {text.trim() ? <div><h3 className="text-small text-muted">{t('study.yourAnswer')}</h3><p dir={dirOf(text)} className="measure whitespace-pre-line">{text}</p></div> : null}
            <div><h3 className="sr-only">{t('study.solution')}</h3><Prose text={card.back} className="text-reading" /></div>
            {check.data?.missing.length ? <Notice tone="due">{t('study.missing')}: <span dir="auto">{check.data.missing.map((m) => m.text).join(comma)}</span></Notice> : null}
            {card.kind === 'concept' ? <SourceLine source={card.sources[0]} /> : null}
          </div>
        ) : <TextArea label={t('review.yourWords')} hint={t('review.yourWordsHint')} rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />}
      </div>
      {turned ? (
        <fieldset className="grid gap-3">
          <legend className="mx-auto mb-3 text-small font-semibold">{t('review.question')}{check.data ? <span className="font-normal text-muted"> {t('review.suggest', { grade: t(`review.${GRADES[check.data.suggested_grade - 1]!.key}`) })}</span> : null}</legend>
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(({ grade, key, look }) => (
              <button key={key} type="button" onClick={() => onGrade(grade, Math.round(performance.now() - started))} className={cx('tap clay grid justify-items-center gap-0.5 rounded-control px-1 py-3.5', look, check.data?.suggested_grade === grade && 'outline-2 outline-offset-2 outline-current')}>
                <span className="font-semibold">{t(`review.${key}`)}</span><span className="text-micro">{days(card.next_days[key])}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : <Button size="large" className="@2xl/page:mx-auto @2xl/page:w-72" onClick={turn}>{t('review.flip')}</Button>}
    </article>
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
  const { comma, t, relativeDay, minutes } = useI18n();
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
  const pieces: Piece[] = [...Array<Piece>(done.size).fill('done'), ...due.map((_, i): Piece => (i === 0 ? 'now' : 'left'))];
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <PageHead thing="cards" word="Recall" title={t('review.title')} hint={<Held known={!queue.isPending} lines={[1, 1]}>{card ? <Turning>{`${t('review.left', { count: due.length })}${comma}${t('review.about', { time: minutes(Math.max(1, Math.round(due.length * 0.75))) })}`}</Turning> : queue.data?.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : t('review.methodHint')}</Held>} action={actions}>{card && pieces.length < 40 ? <Pieces pieces={pieces} label={t('review.left', { count: due.length })} className="mt-1 w-full max-w-md" /> : null}</PageHead>
      {!online ? <Notice tone="warning" live>{t('review.offline')}</Notice> : null}
      {waiting > 0 ? <Notice tone="info" live>{t('review.waiting', { count: waiting })}</Notice> : null}
      {queue.isPending ? <LoadingBlock lines={4} /> : queue.isError ? <ErrorState error={queue.error} onRetry={() => void queue.refetch()} />
        : card ? <div className="mx-auto w-full max-w-3xl"><CardView key={card.id} card={card} onGrade={grade} /></div>
          : <div className="bento items-start @4xl/page:grid-cols-2">
            <Tile className="@container grid content-center p-2"><EmptyState {...(done.size > 0 ? { thing: 'seed' as const } : { drawing: <Sketch name="basket" show /> })} title={t(done.size > 0 ? 'review.doneTitle' : 'review.emptyTitle')} hint={<>{t(done.size > 0 ? 'review.doneHint' : 'review.emptyHint')} {queue.data.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : ''}</>}
              action={later > 0 ? <Button look="quiet" onClick={() => setAhead(true)}>{t('review.extra')}</Button> : done.size > 0 ? <LinkButton to="/">{t('study.toToday')}</LinkButton> : <LinkButton to="/study">{t('nav.study')}</LinkButton>} /></Tile>
            <div className="grid grid-cols-1 gap-(--gap)">
              <Week />
              <Tile className="grid gap-2 p-5 @3xl/page:p-6"><TileHead title={t('home.method')} /><Ladder days={ladder} /><p className="text-small text-muted">{t('review.methodHint')}</p></Tile>
            </div>
          </div>}
      <CardDialog open={writing} onClose={() => setWriting(false)} />
    </div>
  );
}
