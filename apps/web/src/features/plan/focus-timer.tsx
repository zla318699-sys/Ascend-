import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import { keepNewest } from '@/api/newest';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { ErrorState, Meter, Skeleton, useToast } from '@/ui/feedback';

type Focus = Schemas['FocusOut'];

function Running({ focus, at, onMove, busy }: { focus: Focus; at: number; onMove: (step: 'pause' | 'resume' | 'finish' | 'cancel') => void; busy: boolean }) {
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
      <p role="timer" className="font-title text-hero tabular-nums">{clock(Math.max(0, left))}</p>
      <Meter value={spent / total} label={t('plan.focusRunning')} tone="accent" />
      {left <= 0 ? <p role="status" className="text-small">{t('plan.focusOver')}</p> : null}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button look={left <= 0 ? 'primary' : 'quiet'} busy={busy} onClick={() => onMove('finish')}>{t('plan.focusFinish')}</Button>
        <Button look="plain" disabled={busy} onClick={() => onMove(running ? 'pause' : 'resume')}>{t(running ? 'plan.focusPause' : 'plan.focusResume')}</Button>
        <Button look="plain" disabled={busy} onClick={() => onMove('cancel')}>{t('plan.focusCancel')}</Button>
      </div>
    </>
  );
}

/** The server measures the time, so closing the page or changing device loses nothing. */
export function FocusTimer() {
  const { t, number, minutes } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const [length, setLength] = useState<'25' | '40' | '50'>('25');
  const focus = useQuery({ queryKey: ['focus'], queryFn: async () => ({ now: await api.get<Focus | null>('/focus/current'), at: performance.now() }), staleTime: 0 });
  const keep = (now: Focus | null) => keepNewest(client, ['focus'], { now, at: performance.now() });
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
    <section className="grid gap-3 rounded-tile border border-line bg-surface p-5">
      <h2 className="text-heading">{t('plan.focus')}</h2>
      {start.isError || move.isError ? <ErrorState error={start.error ?? move.error} /> : null}
      {/* Until the server says whether a timer is running, there is nothing to press: a tap would be lost. */}
      {focus.isPending ? <Skeleton className="h-28" /> : now ? <Running key={`${now.id}-${now.status}`} focus={now} at={focus.data!.at} busy={move.isPending} onMove={(s) => move.mutate(s)} /> : (
        <>
          <Segmented label={t('plan.focusLength')} hideLabel value={length} onChange={setLength} options={(['25', '40', '50'] as const).map((v) => ({ value: v, label: `${number(Number(v))}` }))} />
          <Button look="quiet" className="w-fit" busy={start.isPending} onClick={() => start.mutate()}>{t('plan.focusStart')}</Button>
        </>
      )}
    </section>
  );
}
