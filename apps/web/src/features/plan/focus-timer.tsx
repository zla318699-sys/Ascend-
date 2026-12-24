import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { ErrorState, Meter, Skeleton, useToast } from '@/ui/feedback';
import { planWords } from './week-board';

type Focus = Schemas['FocusOut'];

/** Sixty marks around the clock. They go out one by one, so time that has passed can be seen without reading it. */
function Dial({ share, children }: { share: number; children: ReactNode }) {
  return (
    <div className="relative grid aspect-square w-[min(21rem,78vw)] place-items-center">
      <svg viewBox="-60 -60 120 120" aria-hidden className="absolute inset-0 size-full">
        {Array.from({ length: 60 }, (_, i) => <rect key={i} x={-1} y={-57} width={2} height={i % 5 === 0 ? 9 : 6} rx={1} transform={`rotate(${i * 6})`} fill={i / 60 < share ? 'var(--border-strong)' : i % 5 === 0 ? 'var(--accent)' : 'var(--primary)'} className="transition-[fill] duration-(--motion-calm)" />)}
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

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
  const [length, setLength] = useState<'25' | '40' | '50'>('25');
  const focus = useQuery({ queryKey: ['focus'], queryFn: async () => ({ now: await api.get<Focus | null>('/focus/current'), at: performance.now() }), staleTime: 0 });
  // Today says whether the clock runs, so it asks again.
  const keep = (now: Focus | null) => { void client.invalidateQueries({ queryKey: keys.home }); return keepNewest(client, ['focus'], { now, at: performance.now() }); };
  const start = useMutation({ mutationFn: () => api.post<Focus>('/focus', { planned_minutes: Number(length) }), onSuccess: keep });
  const move = useMutation({
    mutationFn: (step: 'pause' | 'resume' | 'finish' | 'cancel') => api.post<Focus>(`/focus/${focus.data!.now!.id}/${step}`),
    onSuccess: (next, step) => {
      const over = step === 'finish' || step === 'cancel';
      void keep(over ? null : next);
      if (step === 'finish') { toast(t('plan.focusDone', { time: minutes(Math.max(1, Math.round(next.seconds / 60))) })); void client.invalidateQueries({ queryKey: keys.plan }); void client.invalidateQueries({ queryKey: keys.home }); }
    },
  });
  const now = focus.data?.now;
  return (
    <section className={big ? 'grid justify-items-center gap-6' : 'tile ink-room grid gap-3 p-5'}>
      <header className="flex items-center justify-between gap-3">{big ? <h1 className="text-title">{t('plan.focus')}</h1> : <><h2 className="text-lead font-semibold">{t('plan.focus')}</h2><LinkButton look="plain" to="/focus">{say('focusOpen')}</LinkButton></>}</header>
      {start.isError || move.isError ? <ErrorState error={start.error ?? move.error} /> : null}
      {/* Until the server says whether a timer is running, there is nothing to press: a tap would be lost. */}
      {focus.isPending ? (big ? <><Dial share={0}><Skeleton className="h-14 w-28" /></Dial><Skeleton className="h-11 w-full max-w-xs" /><Skeleton className="h-14 w-40" /></> : <Skeleton className="h-28" />) : now ? <Running key={`${now.id}-${now.status}`} focus={now} at={focus.data!.at} busy={move.isPending} big={big} onMove={(s) => move.mutate(s)} /> : (
        <>
          {big ? <Dial share={0}><p className="font-title text-[clamp(3rem,15vw,4.6rem)] leading-none tabular-nums">{number(Number(length))}</p></Dial> : null}
          <div className="w-full max-w-xs"><Segmented label={t('plan.focusLength')} hideLabel value={length} onChange={setLength} options={(['25', '40', '50'] as const).map((v) => ({ value: v, label: `${number(Number(v))}` }))} /></div>
          <Button look={big ? 'primary' : 'quiet'} size={big ? 'large' : 'normal'} className="w-fit" busy={start.isPending} onClick={() => start.mutate()}>{t('plan.focusStart')}</Button>
        </>
      )}
    </section>
  );
}
