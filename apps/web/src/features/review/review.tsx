import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, OfflineError } from '@/api/client';
import { newId } from '@/api/id';
import { readDevice, writeDevice } from '@/api/offline';
import { keys, refreshProgress } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useOnline } from '@/app/online';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Chip, EmptyState, ErrorState, LoadingBlock, Notice, useErrorText, useToast } from '@/ui/feedback';
import { TextArea } from '@/ui/field';
import { PageTitle, Prose, Section } from '@/ui/text';
import { CardDialog } from './card-dialog';
import { dueNow, outbox } from './outbox';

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
  const { t, percent } = useI18n();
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
    <article className="grid gap-6">
      <div className="grid gap-4 rounded-panel border border-line bg-surface px-6 py-7 shadow-soft sm:px-9">
        <div className="flex flex-wrap items-center justify-between gap-2 text-small text-muted"><bdi>{card.subject}</bdi>{card.kind === 'own' ? <Chip>{t('review.own')}</Chip> : <span>{t('review.recallNow', { value: percent(card.recall) })}</span>}</div>
        <h2 className="text-title">{card.kind === 'own' ? card.front : t('review.explainPrompt', { title: card.front })}</h2>
        {card.hint ? (hint || turned ? <p dir="auto" className="rounded-control bg-sunken px-4 py-3 text-small">{card.hint}</p> : <Button look="plain" className="w-fit" onClick={() => setHint(true)}>{t('review.hint')}</Button>) : null}
        {turned ? (
          <div className="appear grid gap-4 border-t border-line pt-4">
            {text.trim() ? <div><h3 className="text-small text-muted">{t('study.yourAnswer')}</h3><p dir="auto" className="measure whitespace-pre-line">{text}</p></div> : null}
            <div><h3 className="sr-only">{t('study.solution')}</h3><Prose text={card.back} className="text-lead" /></div>
            {check.data?.missing.length ? <Notice tone="due">{t('study.missing')}: <span dir="auto">{check.data.missing.map((m) => m.text).join('، ')}</span></Notice> : null}
            {card.kind === 'concept' ? <SourceLine source={card.sources[0]} /> : null}
          </div>
        ) : <TextArea label={t('review.yourWords')} hint={t('review.yourWordsHint')} rows={3} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} />}
      </div>
      {turned ? (
        <fieldset className="grid gap-3">
          <legend className="mx-auto mb-3 text-small font-semibold">{t('review.question')}{check.data ? <span className="font-normal text-muted"> {t('review.suggest', { grade: t(`review.${GRADES[check.data.suggested_grade - 1]!.key}`) })}</span> : null}</legend>
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(({ grade, key, look }) => (
              <button key={key} type="button" onClick={() => onGrade(grade, Math.round(performance.now() - started))} className={cx('tap grid justify-items-center gap-0.5 rounded-control px-1 py-3 transition-[filter] duration-(--motion-quick) hover:brightness-97', look, check.data?.suggested_grade === grade && 'outline-2 outline-current')}>
                <span className="font-semibold">{t(`review.${key}`)}</span><span className="text-micro">{days(card.next_days[key])}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : <Button className="sm:w-fit" onClick={turn}>{t('review.flip')}</Button>}
    </article>
  );
}

function Week() {
  const { t, date, percent, number } = useI18n();
  const summary = useQuery({ queryKey: [...keys.reviews, 'summary'], queryFn: () => api.get<Schemas['ReviewSummary']>('/reviews/summary') });
  if (!summary.data || summary.data.cards === 0) return null;
  const { week, retention, factor } = summary.data;
  return (
    <Section title={t('review.week')} hint={retention ? `${t('review.retention', { value: percent(retention.rate) })}.${factor !== 1 ? ` ${t('review.factor', { value: number(factor, { maximumFractionDigits: 2 }) })}.` : ''}` : undefined}>
      <ul className="grid grid-cols-7 gap-1.5 text-center">
        {week.map((d) => <li key={d.day} className={cx('grid gap-0.5 rounded-control px-1 py-2.5', d.count > 0 ? 'bg-primary-soft text-on-primary-soft' : 'bg-sunken text-muted')}><span className="text-micro">{date(`${d.day}T12:00`, { weekday: 'short' })}</span><strong>{number(d.count)}</strong></li>)}
      </ul>
    </Section>
  );
}

export function Review() {
  const { t, relativeDay, minutes } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const say = useErrorText();
  const online = useOnline();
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

  const actions = <div className="flex flex-wrap gap-1"><Button look="plain" onClick={() => setWriting(true)}>{t('review.addCard')}</Button><LinkButton to="/review/palace" look="plain">{t('review.palace')}</LinkButton></div>;
  return (
    <div className="mx-auto grid max-w-3xl gap-7">
      <PageTitle title={t('review.title')} hint={card ? `${t('review.left', { count: due.length })}، ${t('review.about', { time: minutes(Math.max(1, Math.round(due.length * 0.75))) })}` : undefined} action={actions} />
      {!online ? <Notice tone="warning" live>{t('review.offline')}</Notice> : null}
      {waiting > 0 ? <Notice tone="info" live>{t('review.waiting', { count: waiting })}</Notice> : null}
      {queue.isPending ? <LoadingBlock lines={4} /> : queue.isError ? <ErrorState error={queue.error} onRetry={() => void queue.refetch()} />
        : card ? <CardView key={card.id} card={card} onGrade={grade} />
          : <>
            <EmptyState title={t(done.size > 0 ? 'review.doneTitle' : 'review.emptyTitle')} hint={<>{t(done.size > 0 ? 'review.doneHint' : 'review.emptyHint')} {queue.data.next_due_at ? t('review.nextAt', { when: relativeDay(queue.data.next_due_at) }) : ''}</>}
              action={later > 0 ? <Button look="quiet" onClick={() => setAhead(true)}>{t('review.extra')}</Button> : done.size > 0 ? <LinkButton to="/">{t('study.toToday')}</LinkButton> : <LinkButton to="/study">{t('nav.study')}</LinkButton>} />
            <Week />
          </>}
      <CardDialog open={writing} onClose={() => setWriting(false)} />
    </div>
  );
}
