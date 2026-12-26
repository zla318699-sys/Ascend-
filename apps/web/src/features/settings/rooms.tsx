import { useId } from 'react';
import { LookScope, useLook } from '@/ade/theme';
import { THEMES, type ColourMode, type ThemeId } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { Thing } from '@/ui/thing';
import { PALETTE_SWATCHES } from './palette-swatches';

/** Original rooms and owner-selected palettes. New palettes show their exact swatches without loading new images. */
export function RoomPicker({ value, mode, onChoose }: { value: ThemeId; mode?: ColourMode; onChoose: (id: ThemeId) => void }) {
  const { resolvedMode, locale } = useLook();
  const { t } = useI18n();
  const name = useId();
  return (
    <fieldset>
      <legend className="sr-only">{t('settings.room')}</legend>
      <div className="grid grid-cols-2 gap-3 @2xl/page:grid-cols-3">
        {THEMES.map((room) => (
          <label key={room.id} className="relative block">
            <input type="radio" name={name} value={room.id} checked={room.id === value} onChange={() => onChoose(room.id)} className="peer absolute inset-0 opacity-0" aria-label={t('onboarding.room', { name: room.name[locale], plant: room.plant[locale] })} />
            <LookScope theme={room.id} style="botanical" mode={mode ?? resolvedMode} aria-hidden className="overflow-hidden rounded-tile border border-line text-ink outline-offset-3 outline-focus peer-checked:outline-3 peer-focus-visible:outline-3 peer-focus-visible:outline-dashed">
              {room.assetRoom ? <span className="flex h-32 @2xl/page:h-38" aria-hidden>{(PALETTE_SWATCHES[room.id] ?? []).map((hex, i) => <span key={i} className="flex-1" style={{ backgroundColor: hex }} />)}</span> : <span className="stage block h-32 rounded-none @2xl/page:h-38"><span className="stage-set daylight block [--table-h:34%]" /><Thing name="seed" sizes="9rem" className="absolute inset-x-0 bottom-1 mx-auto w-32 @2xl/page:w-36" /></span>}
              <span className="grid bg-raised px-4 pt-2 pb-3"><span className="font-semibold">{room.name[locale]}</span><span className="text-micro text-muted">{room.plant[locale]}</span></span>
            </LookScope>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
