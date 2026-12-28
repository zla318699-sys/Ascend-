import { ChevronDown, Trash2, Undo2 } from 'lucide-react';
import { useEffect } from 'react';
import { newId } from '@/api/id';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { useLive } from '@/store/shelf';
import { IconButton } from '@/ui/button';
import { useShelf } from './live';
import { dropOld, KEPT_DAYS, restoreNote } from './sync';
import { noteWords } from './words';

/** The notes that were deleted on this device, for as long as they can be brought back. */
export function Bin({ onBack }: { onBack: (id: string) => void }) {
  const say = useWords(noteWords);
  const { number, relativeDay } = useI18n();
  const shelf = useShelf();
  useEffect(() => { void dropOld(shelf); }, [shelf]);
  const gone = useLive(() => shelf.bin.orderBy('gone_at').reverse().toArray(), [shelf]);
  if (!gone || gone.length === 0) return null;
  return (
    <details className="group/bin border-t border-line pt-2">
      <summary className="tap flex cursor-pointer list-none items-center justify-between gap-2 px-2 text-small font-semibold [&::-webkit-details-marker]:hidden"><span>{say('bin')} ({number(gone.length)})</span><ChevronDown size={16} aria-hidden className="transition-transform duration-(--motion-calm) group-open/bin:rotate-180" /></summary>
      <p className="px-2 pb-1 text-small text-muted">{say('binHint', { days: number(KEPT_DAYS) })}</p>
      <ul className="rule">{gone.map((n) => { const title = n.title || n.body.split('\n').find(Boolean)?.slice(0, 40) || say('untitled'); return (
        <li key={n.id} className="flex items-center gap-1 ps-2"><span className="min-w-0 flex-1 py-1.5"><bdi className="block truncate">{title}</bdi><span className="text-micro text-muted">{say('goneAt', { when: relativeDay(n.gone_at) })}</span></span>
          <IconButton label={say('restoreOne', { title })} onClick={() => void restoreNote(shelf, n.id, newId).then((id) => { if (id) onBack(id); })}><Undo2 size={18} aria-hidden /></IconButton>
          <IconButton label={say('dropOne', { title })} onClick={() => void shelf.bin.delete(n.id)}><Trash2 size={17} aria-hidden /></IconButton></li>
      ); })}</ul>
    </details>
  );
}
