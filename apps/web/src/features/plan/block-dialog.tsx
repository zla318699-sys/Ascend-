import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { ErrorState, useErrorText, useToast } from '@/ui/feedback';
import { TextField } from '@/ui/field';
import { blockTitle, isFree, placesFor, whenOf, type Block, type Day, type Place } from './blocks';
import { planWords } from './plan-words';

type Patch = Schemas['BlockPatch'];
const toMinutes = (time: string) => { const [h = 0, m = 0] = time.split(':').map(Number); return h * 60 + m; };
const toTime = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

/** One block of the plan: another time for it, or an end to it. Whatever is pressed here can be taken back from the note that says so. */
export function BlockDialog({ block, place, days, refresh, onClose }: { block: Block; place?: Place; days: Day[]; refresh: () => void; onClose: () => void }) {
  const i18n = useI18n();
  const { t } = i18n;
  const say = useWords(planWords);
  const toast = useToast();
  const errorText = useErrorText();
  const [day, setDay] = useState(place?.day ?? block.day);
  const [time, setTime] = useState(toTime(place?.start ?? block.start_minute));
  const places = placesFor(block.minutes, days);
  const here = { day, start: toMinutes(time) };
  const url = `/plan/blocks/${block.id}`;
  /** Says what was done, and holds the way back. */
  const done = (text: string, back: () => Promise<unknown>) => {
    toast(text, 'success', { label: say('undo'), act: () => void back().then(() => { refresh(); toast(say('back'), 'info'); }, (error: unknown) => toast(errorText(error), 'error')) });
    refresh();
    onClose();
  };
  const was: Patch = { day: block.day, start_minute: block.start_minute, locked: block.locked, status: block.status === 'missed' ? 'planned' : block.status };
  const change = useMutation({
    mutationFn: (patch: Patch) => api.patch<Block>(url, patch),
    onSuccess: (_, patch) => done(patch.day ? say('movedTo', { when: whenOf(patch.day, patch.start_minute!, i18n) }) : say(patch.status === 'done' ? 'finished' : 'skipped'), () => api.patch(url, was)),
  });
  const remove = useMutation({
    mutationFn: () => api.delete<void>(url),
    onSuccess: () => done(say('removed'), async () => {
      const { kind, subject_id, lesson_id, start_minute, minutes } = block;
      const again = await api.post<Block>('/plan/blocks', { kind, subject_id, lesson_id, day: block.day, start_minute, minutes });
      if (!block.locked) await api.patch(`/plan/blocks/${again.id}`, { locked: false });
    }),
  });
  return (
    <Dialog open onClose={onClose} title={blockTitle(block, i18n)}>
      {change.isError || remove.isError ? <ErrorState error={change.error ?? remove.error} /> : null}
      {places.length > 0 ? (
        <fieldset className="grid gap-2"><legend className="mb-2 text-small font-semibold">{say('fits')}</legend>
          <div className="flex flex-wrap gap-2">
            {places.map((p) => {
              const on = p.day === day && p.start === here.start;
              return <button key={`${p.day}-${p.start}`} type="button" aria-pressed={on} onClick={() => { setDay(p.day); setTime(toTime(p.start)); }} className={cx('tap rounded-control border px-3 py-1.5 text-small transition-colors duration-(--motion-quick)', on ? 'border-primary bg-primary font-semibold text-on-primary' : 'border-field-line hover:bg-sunken')}>{whenOf(p.day, p.start, i18n)}</button>;
            })}
          </div></fieldset>
      ) : null}
      <form className="grid grid-cols-2 items-end gap-3" onSubmit={(e) => { e.preventDefault(); change.mutate({ day, start_minute: here.start }); }}>
        <TextField label={t('plan.newDay')} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        <TextField label={t('plan.newTime')} type="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} />
        <p role="status" className="col-span-2 text-small text-muted empty:hidden">{isFree(here, block.minutes, days, block) === false ? say('outsideHours') : null}</p>
        <Button type="submit" className="col-span-2" busy={change.isPending}>{t('plan.move')}</Button>
      </form>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {block.status === 'done' ? null : <Button look="plain" onClick={() => change.mutate({ status: 'done' })}>{t('plan.markDone')}</Button>}
        {block.status === 'planned' ? <Button look="plain" onClick={() => change.mutate({ status: 'skipped' })}>{t('plan.skip')}</Button> : null}
        <Button look="plain" busy={remove.isPending} onClick={() => remove.mutate()}>{t('plan.removeBlock')}</Button>
      </div>
    </Dialog>
  );
}
