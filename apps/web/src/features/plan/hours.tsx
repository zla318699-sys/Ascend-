import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button, IconButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, useToast } from '@/ui/feedback';
import { InlineSelect } from '@/ui/field';
import { freeTime } from './free-time';

type Slot = Schemas['AvailabilityWindow'];
/** Saturday first in Arabic. The numbers are the server's: Monday is 0. */
const WEEK = { ar: [5, 6, 0, 1, 2, 3, 4], en: [0, 1, 2, 3, 4, 5, 6] };
const toTime = (m: number) => (m >= 1440 ? '23:59' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
const toMinute = (time: string) => { const [h = 0, m = 0] = time.split(':').map(Number); return h * 60 + m === 1439 ? 1440 : h * 60 + m; };

function Editor({ initial, onClose }: { initial: Slot[]; onClose: () => void }) {
  const { t, locale, date } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const [slots, setSlots] = useState(() => initial.map((s, id) => ({ ...s, id })));
  const [nextId, setNextId] = useState(initial.length);
  const save = useMutation({
    mutationFn: async () => { await api.put('/availability', { windows: slots.map(({ id: _, ...s }) => s) }); await api.post('/plan/rebuild'); },
    onSuccess: () => { toast(t('plan.hoursSaved')); void client.invalidateQueries({ queryKey: keys.plan }); void client.invalidateQueries({ queryKey: keys.home }); onClose(); },
  });
  const day = (weekday: number) => date(new Date(2026, 5, 1 + weekday), { weekday: 'long' });
  const edit = (id: number, patch: Partial<Slot>) => setSlots((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const add = (weekday: number) => { setSlots((list) => [...list, { id: nextId, weekday, ...freeTime(list.filter((s) => s.weekday === weekday)), kind: 'free', label: '' }]); setNextId((n) => n + 1); };
  const repeat = (weekday: number) => {
    const own = slots.filter((s) => s.weekday === weekday);
    setSlots(WEEK.en.flatMap((d) => own.map((s, i) => ({ ...s, weekday: d, id: nextId + d * 20 + i }))));
    setNextId((n) => n + 200);
  };
  const time = 'min-h-11 rounded-control border border-field-line bg-field px-2 text-small';
  return (
    <>
      <p className="text-small text-muted">{t('plan.hoursHint')}</p>
      {save.isError ? <ErrorState error={save.error} /> : null}
      <div className="rule">
        {WEEK[locale].map((weekday) => {
          const own = slots.filter((s) => s.weekday === weekday).sort((a, b) => a.start_minute - b.start_minute);
          return (
            <fieldset key={weekday} className="grid gap-2 py-3">
              <legend className="float-start w-full"><span className="flex items-center justify-between"><strong>{day(weekday)}</strong><span className="flex">{own.length > 0 ? <Button look="plain" className="text-small font-normal" onClick={() => repeat(weekday)}>{t('plan.copyAll')}</Button> : null}<IconButton label={`${t('plan.addTime')}: ${day(weekday)}`} onClick={() => add(weekday)}><Plus size={20} aria-hidden /></IconButton></span></span></legend>
              {own.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-2">
                  <label><span className="sr-only">{t('plan.from')}</span><input type="time" step={300} className={time} value={toTime(s.start_minute)} onChange={(e) => edit(s.id, { start_minute: toMinute(e.target.value) })} /></label>
                  <span aria-hidden>{t('plan.to')}</span>
                  <label><span className="sr-only">{t('plan.to')}</span><input type="time" step={300} className={time} value={toTime(s.end_minute)} onChange={(e) => edit(s.id, { end_minute: toMinute(e.target.value) })} /></label>
                  <InlineSelect label={t('plan.label')} value={s.kind} onChange={(e) => edit(s.id, { kind: e.target.value as Slot['kind'] })}><option value="free">{t('plan.free')}</option><option value="busy">{t('plan.busy')}</option></InlineSelect>
                  <IconButton label={t('plan.removeTime')} onClick={() => setSlots((list) => list.filter((x) => x.id !== s.id))}><X size={18} aria-hidden /></IconButton>
                </div>
              ))}
            </fieldset>
          );
        })}
      </div>
      <Button busy={save.isPending} onClick={() => save.mutate()}>{t('common.save')}</Button>
    </>
  );
}

export function Hours({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const hours = useQuery({ queryKey: [...keys.plan, 'hours'], queryFn: () => api.get<Schemas['AvailabilityOut']>('/availability'), staleTime: 0, gcTime: 0 });
  return <Dialog open onClose={onClose} title={t('plan.hours')}>{hours.isPending ? <LoadingBlock lines={4} /> : hours.isError ? <ErrorState error={hours.error} onRetry={() => void hours.refetch()} /> : <Editor initial={hours.data.windows} onClose={onClose} />}</Dialog>;
}
