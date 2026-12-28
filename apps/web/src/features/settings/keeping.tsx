import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { usePreferences } from '@/api/session';
import type { Preferences } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { ErrorState } from '@/ui/feedback';
import { staysBelow } from '@/ui/stays';

type Patch = Partial<Preferences>;
const own = words({ kept: 'اتحفظ.', keeping: 'بيتحفظ', undo: 'رجّع آخر تغيير', undone: 'رجع زي ما كان.' }, { kept: 'Saved.', keeping: 'Saving', undo: 'Take back the last change', undone: 'It is as it was.' });

/** Settings that are kept as soon as they are chosen: what was changed last, what stood there before, and how the keeping went. */
export function useKeeping(after?: () => void) {
  const { change, save } = usePreferences();
  const now = useAccount().user.preferences;
  const [last, setLast] = useState<{ patch: Patch; before: Patch | null } | null>(null);
  const set = (patch: Patch) => { setLast({ patch, before: Object.fromEntries((Object.keys(patch) as (keyof Preferences)[]).map((k) => [k, now[k]])) }); change(patch); after?.(); };
  const undo = () => { if (!last?.before) return; change(last.before); setLast({ patch: last.before, before: null }); after?.(); };
  return { set, bar: last ? <Kept save={save} canUndo={last.before !== null} onUndo={undo} onAgain={() => change(last.patch)} /> : null };
}

/** Nothing is said until something changes. Then it is said near the thumb, with the way back, or with the way to try again. */
function Kept({ save, canUndo, onUndo, onAgain }: { save: ReturnType<typeof usePreferences>['save']; canUndo: boolean; onUndo: () => void; onAgain: () => void }) {
  const say = useWords(own);
  if (save.isError) return <div ref={staysBelow} className="sticky bottom-24 z-10 lg:bottom-4"><ErrorState error={save.error} onRetry={onAgain} /></div>;
  return (
    <div ref={staysBelow} className="pane ink-room sticky bottom-24 z-10 flex min-h-14 items-center justify-between gap-3 rounded-tile px-4 py-1.5 lg:bottom-4 lg:justify-self-center">
      <p role="status" className="text-small">{say(save.isPending ? 'keeping' : canUndo ? 'kept' : 'undone')}</p>
      {canUndo ? <Button look="plain" className="text-small" icon={<Undo2 size={18} aria-hidden className="rtl:-scale-x-100" />} onClick={onUndo}>{say('undo')}</Button> : null}
    </div>
  );
}
