import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useState } from 'react';
import { api } from '@/api/client';
import { useAccount } from '@/app/guard';
import { keepNewest } from '@/api/newest';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { ErrorState, Meter, Skeleton, useToast } from '@/ui/feedback';
import { Dial } from './dial';
import { planWords } from './plan-words';
import { begin, keepBreak, readAlong, readBreak, type Break } from './rest-time';

const Rest = lazy(() => import('./rest').then((m) => ({ default: m.Rest })));

type Focus = Schemas['FocusOut'];

function Running({ focus, at, onMove, busy, big }: { focus: Focus; at: number; onMove: (step: 'pause' | 'resume' | 'finish' | 'cancel') => void; busy: boolean; big: boolean }) {
  const { t, clock } = useI18n();
  const [now, setNow] = useState(() => performance.now());
  const running = focus.status === 'running';
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(performance.now()), 500);
    return () => clearInterval(timer);
  }, [running]);
  const total = focus.planned_minutes * 60;
  const spent = focus.seconds + (running ? Math.max(0, (now - at) / 1000) : 0);
  const left = total - spent;
  return (
    <>
      {big ? <Dial share={Math.min(1, spent / total)}><p role="timer" className="font-title text-[clamp(3rem,15vw,4.6rem)] leading-none tabular-nums">{clock(Math.max(0, left))}</p></Dial> : <>
        <p role="timer" className="font-title text-hero tabular-nums">{clock(Math.max(0, left))}</p>
        <Meter value={spent / total} label={t('plan.focusRunning')} tone="accent" />
      </>}
      {left <= 0 ? <p role="status" className="text-small">{t('plan.focusOver')}</p> : null}
      <div className={cx('flex flex-wrap gap-2 pt-1', big && 'justify-center')}>
        <Button look={left <= 0 ? 'primary' : 'quiet'} busy={busy} onClick={() => onMove('finish')}>{t('plan.focusFinish')}</Button>
        <Button look="plain" disabled={busy} onClick={() => onMove(running ? 'pause' : 'resume')}>{t(running ? 'plan.focusPause' : 'plan.focusResume')}</Button>
        <Button look="plain" disabled={busy} onClick={() => onMove('cancel')}>{t('plan.focusCancel')}</Button>
      </div>
    </>
  );
}

/** The server measures the time, so closing the page or changing device loses nothing. */
export function FocusTimer({ big = false }: { big?: boolean }) {
  const { t, number, minutes } = useI18n();
  const say = useWords(planWords);
  const client = useQueryClient();
  const toast = useToast();
  // The three usual lengths, and the one from the settings, which is where it begins.
  const own = useAccount().user.preferences.block_minutes;
  const lengths = [...new Set([25, 40, 50, own])].sort((a, b) => a - b);
  const [length, setLength] = useState(String(own));
  // After a sitting the clock on its own page offers a break. The device keeps when it ends, so it goes on in a page that was closed.
  const rest = useQuery({ queryKey: ['rest'], queryFn: async () => ({ now: await readBreak(Date.now()), along: await readAlong() }), enabled: big, networkMode: 'always', gcTime: 0 });
  const keepRest = (now: Break | null) => { client.setQueryData<{ now: Break | null; along: boolean }>(['rest'], (old) => ({ along: old?.along ?? true, now })); void keepBreak(now); };
  const focus = useQuery({ queryKey: ['focus'], queryFn: async () => ({ now: await api.get<Focus | null>('/focus/current'), at: performance.now() }), staleTime: 0 });
  // Today says whether the clock runs, so it asks again.
  const keep = (now: Focus | null) => { void client.invalidateQueries({ queryKey: keys.home }); return keepNewest(client, ['focus'], { now, at: performance.now() }); };
  const start = useMutation({ mutationFn: () => api.post<Focus>('/focus', { planned_minutes: Number(length) }), onSuccess: keep });
  const move = useMutation({
    mutationFn: (step: 'pause' | 'resume' | 'finish' | 'cancel') => api.post<Focus>(`/focus/${focus.data!.now!.id}/${step}`),
    onSuccess: (next, step) => {
      const over = step === 'finish' || step === 'cancel';
      void keep(over ? null : next);
      if (step === 'finish' && big) keepRest(begin(Math.max(1, Math.round(next.seconds / 60)), Date.now()));
      if (step === 'finish') { toast(t('plan.focusDone', { time: minutes(Math.max(1, Math.round(next.seconds / 60))) })); void client.invalidateQueries({ queryKey: keys.plan }); void client.invalidateQueries({ queryKey: keys.home }); }
    },
  });
  const now = focus.data?.now;
  if (big && rest.data?.now && !focus.isPending && !now) return <Suspense fallback={null}><Rest rest={rest.data.now} along={rest.data.along} onKeep={keepRest} onDone={() => keepRest(null)} /></Suspense>;
  const choice = (
    <>
      <div className="w-full max-w-xs"><Segmented label={t('plan.focusLength')} hideLabel value={length} onChange={setLength} options={lengths.map((v) => ({ value: String(v), label: number(v) }))} /></div>
      <Button look={big ? 'primary' : 'quiet'} size={big ? 'large' : 'normal'} className="w-fit" busy={start.isPending} onClick={() => start.mutate()}>{t('plan.focusStart')}</Button>
    </>
  );
  return (
    <section className={big ? 'grid justify-items-center gap-6' : 'tile ink-room grid grid-cols-1 gap-3 p-5'}>
      <header className="flex items-center justify-between gap-3 tiny:flex-wrap">{big ? <h1 className="text-title">{t('plan.focus')}</h1> : <><h2 className="text-lead font-semibold">{t('plan.focus')}</h2><LinkButton look="plain" to="/focus">{say('focusOpen')}</LinkButton></>}</header>
      {start.isError || move.isError ? <ErrorState error={start.error ?? move.error} /> : null}
      {/* Until the server says whether a timer is running, there is nothing to press: a tap would be lost. */}
      {focus.isPending || (big && rest.isPending) ? (big ? <><Dial share={0}><Skeleton className="h-14 w-28" /></Dial><Skeleton className="h-11 w-full max-w-xs" /><Skeleton className="h-14 w-40" /></> : <div aria-hidden inert className="breathe rounded-control bg-line"><div className="invisible grid grid-cols-1 gap-3">{choice}</div></div>) : focus.isError && !focus.data ? <ErrorState error={focus.error} onRetry={() => void focus.refetch()} /> : now ? <Running key={`${now.id}-${now.status}`} focus={now} at={focus.data!.at} busy={move.isPending} big={big} onMove={(s) => move.mutate(s)} /> : (
        <>
          {big ? <Dial share={0}><p className="font-title text-[clamp(3rem,15vw,4.6rem)] leading-none tabular-nums">{number(Number(length))}</p></Dial> : null}
          {choice}
        </>
      )}
      {big ? <p className="text-center text-small text-muted">{say('focusKept')}</p> : null}
    </section>
  );
}
