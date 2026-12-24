import { memo, useDeferredValue, useEffect, useId, useState } from 'react';
import { loadStyle, LookScope } from '@/ade/theme';
import { STYLES, type StyleId } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { Skeleton } from '@/ui/feedback';
import { Thing } from '@/ui/thing';
import type { Shown } from './frame';

/** The file of the eight styles, fetched when the first of them is about to be shown. */
export function useStyles(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => { let here = true; void loadStyle('glass').then(() => { if (here) setReady(true); }, () => undefined); return () => { here = false; }; }, []);
  return ready;
}

/** One wall, one card, one button and one object: enough to see what a style is made of. */
const Sample = memo((look: Shown) => (
  <LookScope {...look} inert aria-hidden className="relative isolate block h-34 overflow-hidden bg-page text-ink">
    <span className="backdrop absolute inset-0 -z-10 block"><span className="leaf-shadow block aspect-4/3 w-[150%]" /></span>
    <span className="tile ink-room absolute start-3 top-3 grid w-[56%] gap-2 p-3 [--r-tile:0.9rem]">
      <span className="block h-2 w-4/5 rounded-full bg-ink opacity-85" /><span className="block h-1.5 w-1/2 rounded-full bg-muted opacity-60" />
      <span className="control mt-1 block h-5 w-12 rounded-full bg-primary" />
    </span>
    <Thing name="seed" sizes="6rem" className="absolute end-1 -bottom-1 w-24" />
  </LookScope>
));
Sample.displayName = 'Sample';

/** Nine ways of making the same things. Each card is drawn by the style itself, not by a picture of it. */
export function StylePicker({ look, onChoose }: { look: Shown; onChoose: (style: StyleId) => void }) {
  const { t, locale } = useI18n();
  const name = useId();
  const ready = useStyles();
  // The nine samples follow the choice of a room. They do not hold it up.
  const room = { theme: useDeferredValue(look.theme), mode: useDeferredValue(look.mode), hour: useDeferredValue(look.hour) };
  return (
    <fieldset>
      <legend className="sr-only">{t('settings.style')}</legend>
      <div className="grid grid-cols-2 gap-3 @3xl/page:grid-cols-3">
        {STYLES.map((s) => (
          <label key={s.id} className="relative block">
            <input type="radio" name={name} value={s.id} checked={s.id === look.style} onChange={() => onChoose(s.id)} aria-label={`${s.name[locale]}. ${s.idea[locale]}`} className="peer absolute inset-0 opacity-0" />
            <span className="grid h-full content-start overflow-hidden rounded-tile border border-line bg-raised outline-offset-3 outline-focus peer-checked:outline-3 peer-focus-visible:outline-3 peer-focus-visible:outline-dashed">
              {ready ? <Sample {...room} style={s.id} /> : <Skeleton className="h-34" />}
              <span aria-hidden className="grid gap-0.5 px-4 pt-2.5 pb-3"><span className="font-semibold">{s.name[locale]}</span><span className="text-micro text-muted">{s.idea[locale]}</span></span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
