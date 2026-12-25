import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock } from 'lucide-react';
import { useId, useState } from 'react';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, IconButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { ErrorState, LoadingBlock, Notice, useErrorText, useToast } from '@/ui/feedback';
import { Tile } from '@/ui/tile';
import { blockTitle, brief, noon, type Block, type Place } from './blocks';
import { planWords } from './plan-words';

type Offer = Schemas['RecoveryOut'];
type Saved = Schemas['RecoveredOut'];
const FEW = 4;
/** Where what was missed could go. The page asks for it together with the plan, because it stands above it. */
export const offerQuery = queryOptions({ queryKey: [...keys.plan, 'recovery'], queryFn: () => api.get<Offer>('/plan/recovery') });

/** What the plan asked for and did not get: where each could go, why there, and what that does to the day. Nothing moves before a yes, and a yes can be taken back. */
export function Recovery({ behind, today, onOther, onHours, refresh }: { behind: Block[]; today: string; onOther: (block: Block, place?: Place) => void; onHours: () => void; refresh: () => void }) {
  const i18n = useI18n();
  const { t, date, relativeDay, time, comma } = i18n;
  const say = useWords(planWords);
  const toast = useToast();
  const errorText = useErrorText();
  const client = useQueryClient();
  const id = useId();
  const [away, setAway] = useState(false);
  const [all, setAll] = useState(false);
  const [without, setWithout] = useState<string[]>([]);
  const offer = useQuery(offerQuery);
  const chosen = offer.data?.moves.filter((m) => !without.includes(m.block.id)) ?? [];
  const byDay = new Map<string, Offer['moves']>();
  for (const m of offer.data?.moves ?? []) byDay.set(m.day, [...(byDay.get(m.day) ?? []), m]);
  const undo = async (saved: Saved) => { try { await api.post('/plan/recovery/undo', saved); refresh(); toast(say('back'), 'info'); } catch (error) { toast(errorText(error), 'error'); } };
  const accept = useMutation({
    mutationFn: () => api.post<Saved>('/plan/recovery', { moves: chosen.map((m) => ({ block_id: m.block.id, day: m.day, start_minute: m.start_minute })) }),
    onSuccess: (saved) => { toast(say('moved', { count: saved.made.length }), 'success', { label: say('undo'), act: () => void undo(saved) }); refresh(); },
    // Somebody else, or another device, took one of the places: what is offered is looked for again.
    onError: () => void client.invalidateQueries({ queryKey: offerQuery.queryKey }),
  });
  const was = (b: Block) => say('was', { when: b.day === today ? time(b.start_minute) : relativeDay(noon(b.day)) });
  const title = say('behind', { count: behind.length });
  if (away) return <Notice tone="info" action={<Button look="plain" onClick={() => setAway(false)}>{say('show')}</Button>}>{title}</Notice>;
  return (
    <Tile tone="accent" role="region" aria-labelledby={id} className="grid gap-4 p-5 @3xl/page:p-6">
      <header className="grid gap-1"><h2 id={id} className="font-title text-heading">{title}</h2><p className="text-small">{say('offerHint')}</p></header>
      {accept.isError ? <ErrorState error={accept.error} /> : null}
      {offer.isPending ? <LoadingBlock lines={2} /> : offer.isError ? <ErrorState error={offer.error} onRetry={() => void offer.refetch()} /> : (
        <>
          {[...byDay].map(([day, moves], n) => {
            // The reason and what it does to the day are the same for all that go there, so they are said once.
            const exam = moves.find((m) => m.why === 'before_exam')?.exam;
            const first = moves[0]!;
            const list = all || moves.length <= FEW + 1 ? moves : moves.slice(0, FEW);
            return (
              <div key={day} className={cx('grid gap-1', n > 0 && 'border-t border-current/20 pt-4')}>
                <h3 className="font-semibold">{say('onDay', { count: moves.length, day: date(noon(day)) })}</h3>
                <p className="text-small opacity-85">{exam ? say('whyExam', { exam }) : say('whyFree')}{comma}{say('dayAfter', { planned: brief(first.planned_after, i18n), free: brief(first.free_minutes, i18n) })}.</p>
                <ul className="grid gap-x-8 @4xl/page:grid-cols-2">
                  {list.map((m) => {
                    const name = blockTitle(m.block, i18n);
                    return (
                      <li key={m.block.id} className="flex items-center gap-2">
                        <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 py-1.5">
                          <input type="checkbox" aria-label={say('include', { title: name })} checked={!without.includes(m.block.id)} onChange={(e) => setWithout((x) => (e.target.checked ? x.filter((i) => i !== m.block.id) : [...x, m.block.id]))} className="size-5 shrink-0 accent-current" />
                          <span className="min-w-0"><strong className="block leading-snug"><bdi>{name}</bdi></strong><span className="text-small">{was(m.block)}{comma}{say('to', { when: time(m.start_minute) })}</span></span>
                        </label>
                        <IconButton label={`${say('other')}: ${name}`} className="shrink-0 text-current" onClick={() => onOther(m.block, { day: m.day, start: m.start_minute })}><CalendarClock size={19} aria-hidden /></IconButton>
                      </li>
                    );
                  })}
                </ul>
                {list.length < moves.length ? <Button look="plain" className="-ms-2 w-fit text-small text-current" onClick={() => setAll(true)}>{say('rest', { count: moves.length - list.length })}</Button> : null}
              </div>
            );
          })}
          {offer.data.covered.length > 0 ? <p className="text-small">{say('covered', { count: offer.data.covered.length })}</p> : null}
          {offer.data.left.length > 0 ? (
            <div className="grid gap-1 text-small"><p className="font-semibold">{say(offer.data.left.every((x) => x.reason === 'no_time_before_due') ? 'noPlaceExam' : 'noPlace')}</p>
              <ul className="flex flex-wrap items-center gap-x-4">{offer.data.left.map((x) => <li key={x.block.id}><Button look="plain" className="text-small text-current" onClick={() => onOther(x.block)}><bdi>{blockTitle(x.block, i18n)}</bdi></Button></li>)}</ul>
              <Button look="quiet" className="w-fit" onClick={onHours}>{t('plan.setHours')}</Button></div>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            {offer.data.moves.length > 0 || offer.data.covered.length > 0 ? <Button look="quiet" busy={accept.isPending} disabled={chosen.length === 0 && offer.data.covered.length === 0} onClick={() => accept.mutate()}>{chosen.length > 0 || offer.data.covered.length === 0 ? say('accept', { count: chosen.length }) : say('tidy')}</Button> : null}
            <Button look="plain" className="text-current" onClick={() => setAway(true)}>{say('later')}</Button>
          </div>
        </>
      )}
    </Tile>
  );
}
