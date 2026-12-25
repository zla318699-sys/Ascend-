import { Check, CircleAlert, CloudOff, PenLine } from 'lucide-react';
import { useOnline } from '@/app/online';
import { useWords } from '@/i18n/words';
import type { KeptNote } from '@/store/shelf';
import { cx } from '@/ui/cx';
import type { Carrying } from './live';
import { noteWords } from './words';

/** Where the words of a note are now: being kept, on this device, in the account, or refused. */
export function Kept({ note, carrying, writing }: { note: KeptNote | undefined; carrying: Carrying; /** The last keys are not on the device yet. */ writing: boolean }) {
  const say = useWords(noteWords);
  const online = useOnline();
  if (!note && !writing) return <span className="flex-1" />;
  const [key, Icon] = writing || !note ? ['writing', PenLine] as const : note.state === 'refused' ? ['refused', CircleAlert] as const : note.state === 'sent' ? ['sent', Check] as const : !online || carrying === 'offline' ? ['offline', CloudOff] as const : carrying === 'failed' ? ['failed', CloudOff] as const : ['waiting', Check] as const;
  // Its room does not depend on its words, or every pause in writing would move the page.
  return <p role="status" className={cx('flex min-w-0 flex-1 basis-32 items-center gap-1.5 text-small leading-snug', key === 'refused' ? 'text-error-text' : 'text-muted')}><Icon size={16} aria-hidden className="shrink-0" /><span>{say(key)}</span></p>;
}
