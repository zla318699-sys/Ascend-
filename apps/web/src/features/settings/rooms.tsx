import { useId, useState } from 'react';
import { useLook } from '@/ade/theme';
import { THEMES, type ThemeId } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { Plant, type PlantConcept } from '@/plant/plant';

const SAMPLE: PlantConcept[] = [1, 0.95, 0.9, 0.7, 0.88, 0.5, 1, 0.6].map((mastery, i) => ({ id: `r${i}`, title: '', mastery, risk: 0 }));

/** Six rooms, each shown in its own colours by scoping data-theme to the card. */
export function RoomPicker({ onChoose }: { onChoose: (id: ThemeId) => void }) {
  const { theme, resolvedMode, locale } = useLook();
  const { t } = useI18n();
  const name = useId();
  // The choice shows at once; the room itself cross-fades a moment later.
  const [chosen, setChosen] = useState<ThemeId | null>(null);
  const selected = chosen ?? theme;
  return (
    <fieldset>
      <legend className="sr-only">{t('settings.room')}</legend>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {THEMES.map((room) => (
          <label key={room.id} className="relative block" data-theme={room.id} data-mode={resolvedMode}>
            <input type="radio" name={name} value={room.id} checked={room.id === selected} onChange={() => { setChosen(room.id); onChoose(room.id); }} className="peer absolute inset-0 opacity-0"
              aria-label={t('onboarding.room', { name: room.name[locale], plant: room.plant[locale] })} />
            <span className="block overflow-hidden rounded-tile border border-line bg-feature text-ink outline-offset-3 outline-focus peer-checked:outline-3 peer-focus-visible:outline-3 peer-focus-visible:outline-dashed">
              <span aria-hidden className="flex justify-center pt-3"><span className="arch block w-25 bg-window"><Plant kind={room.plant.kind} concepts={SAMPLE} label="" className="block h-auto w-full" /></span></span>
              <span className="grid bg-surface px-3.5 pt-2 pb-2.5"><span className="text-small font-semibold">{room.name[locale]}</span><span className="text-micro text-muted">{room.plant[locale]}</span></span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
