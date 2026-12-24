import { Check } from 'lucide-react';
import { useState } from 'react';
import { useLook } from '@/ade/theme';

/** A number, or a few words, that changed where it stands: the old one leaves upwards and the new one follows it. */
export function Turning({ children }: { children: string }) {
  const [is, setIs] = useState({ now: children, before: '' });
  if (is.now !== children) setIs({ now: children, before: is.now });
  return <span className="turning">{is.before ? <span key={`${is.before} `} aria-hidden>{is.before}</span> : null}<span key={children}>{children}</span></span>;
}

/** The mark of a right answer: it turns in, and is then drawn. The words beside it say the same. */
export const RightMark = () => <span aria-hidden className="check-in size-9 shrink-0 place-items-center rounded-full bg-accent text-on-accent"><Check size={22} strokeWidth={2.75} /></span>;

/** As long as the row takes to close: .row-out in src/styles/moves.css. */
const CLOSES = 240;
/** A row that was taken away closes before its list is asked again, so what was under it comes up instead of jumping. */
export function useLeaving(after: (id: string) => void) {
  const { still } = useLook();
  const [gone, setGone] = useState<string>();
  const leave = (id: string) => { if (still) { after(id); return; } setGone(id); setTimeout(() => after(id), CLOSES); };
  return [(id: string) => (gone === id ? 'row-out' : undefined), leave] as const;
}
