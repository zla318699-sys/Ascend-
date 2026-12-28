import { useId } from 'react';
import { LookScope, useLook } from '@/ade/theme';
import { THEMES } from '@/ade/rooms';
import type { ColourMode, ThemeId } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Thing } from '@/ui/thing';
import { settingsWords } from './settings-words';

/** Six rooms, each shown in its own colours, with the same object standing in it. */
export function RoomPicker({ value, mode, onChoose }: { value: ThemeId; mode?: ColourMode; onChoose: (id: ThemeId) => void }) {
  const { resolvedMode, locale } = useLook();
  const { t } = useI18n();
  const st = useWords(settingsWords);
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{st('room')}</legend>
      <div className="grid grid-cols-2 gap-3 @2xl/page:grid-cols-3">
        {THEMES.map((room) => (
          <label key={room.id} className="relative block">
            <input type="radio" name={name} value={room.id} checked={room.id === value} onChange={() => onChoose(room.id)} className="peer absolute inset-0 opacity-0" aria-label={t('onboarding.room', { name: room.name[locale], plant: room.plant[locale] })} />
            <LookScope theme={room.id} style="botanical" mode={mode ?? resolvedMode} aria-hidden className="overflow-hidden rounded-tile border border-line text-ink outline-offset-3 outline-focus peer-checked:outline-3 peer-focus-visible:outline-3 peer-focus-visible:outline-dashed">
              <span className="stage block h-32 rounded-none @2xl/page:h-38"><span className="stage-set daylight block [--table-h:34%]" /><Thing name="seed" sizes="9rem" className="absolute inset-x-0 bottom-1 mx-auto w-32 @2xl/page:w-36" /></span>
              <span className="grid bg-raised px-4 pt-2 pb-3"><span className="font-semibold">{room.name[locale]}</span><span className="text-micro text-muted">{room.plant[locale]}</span></span>
            </LookScope>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
