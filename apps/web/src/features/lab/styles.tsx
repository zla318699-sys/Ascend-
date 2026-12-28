import { memo, useDeferredValue, useEffect, useId, useState } from 'react';
import { loadStyle, LookScope } from '@/ade/theme';
import { STYLES } from '@/ade/rooms';
import type { StyleId } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { cx } from '@/ui/cx';
import { Skeleton } from '@/ui/feedback';
import { Thing } from '@/ui/thing';
import type { Shown } from './frame';
import { settingsWords } from '@/features/settings/settings-words';

/** The file of the eight styles, fetched when the first of them is about to be shown. */
export function useStyles(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => { let here = true; void loadStyle('glass').then(() => { if (here) setReady(true); }, () => undefined); return () => { here = false; }; }, []);
  return ready;
}

/** One wall, one card, one button and one object: enough to see what a style is made of. */
export const Sample = memo(({ small, ...look }: Shown & { small?: boolean }) => (
  <LookScope {...look} inert aria-hidden className={cx('relative isolate block overflow-hidden bg-page text-ink', small ? 'h-18' : 'h-34')}>
    <span className="backdrop absolute inset-0 -z-10 block"><span className="leaf-shadow block aspect-4/3 w-[150%]" /></span>
    <span className={cx('tile ink-room absolute grid', small ? 'start-1.5 top-2 w-[60%] gap-1 p-2 [--r-tile:0.6rem]' : 'start-3 top-3 w-[56%] gap-2 p-3 [--r-tile:0.9rem]')}>
      <span className={cx('block w-4/5 rounded-full bg-ink opacity-85', small ? 'h-1.5' : 'h-2')} /><span className={cx('block w-1/2 rounded-full bg-muted opacity-60', small ? 'h-1' : 'h-1.5')} />
      <span className={cx('control mt-1 block rounded-full bg-primary', small ? 'h-3 w-7' : 'h-5 w-12')} />
    </span>
    <Thing name="seed" sizes="6rem" className={cx('absolute', small ? '-end-0.5 -bottom-0.5 w-12' : 'end-1 -bottom-1 w-24')} />
  </LookScope>
));
Sample.displayName = 'Sample';

/** Nine ways of making the same things. Each card is drawn by the style itself, not by a picture of it. */
export function StylePicker({ look, onChoose }: { look: Shown; onChoose: (style: StyleId) => void }) {
  const { locale } = useI18n();
  const st = useWords(settingsWords);
  const name = useId();
  const ready = useStyles();
  // The nine samples follow the choice of a room. They do not hold it up.
  const room = { theme: useDeferredValue(look.theme), mode: useDeferredValue(look.mode), hour: useDeferredValue(look.hour) };
  return (
    <fieldset>
      <legend className="sr-only">{st('style')}</legend>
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
