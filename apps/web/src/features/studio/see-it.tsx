import { FlaskConical } from 'lucide-react';
import { Suspense, useState } from 'react';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { Skeleton } from '@/ui/feedback';
import { simsFor } from './registry';
import { SCENES } from './scenes';

const own = words({ see: 'شوفها شغّالة: {title}', hide: 'اقفل المحاكاة' }, { see: 'See it at work: {title}', hide: 'Close the simulation' });

/** The simulation that shows an idea, if there is one: a link beside a map, or opened in place inside a lesson. */
export default function SeeIt({ title, inline }: { title: string; inline?: boolean }) {
  const say = useWords(own);
  const { locale } = useI18n();
  const sim = simsFor(title)[0];
  const [open, setOpen] = useState(false);
  if (!sim) return null;
  const Scene = SCENES[sim.id]!;
  const label = say('see', { title: sim.title[locale === 'ar' ? 0 : 1] });
  const icon = <FlaskConical size={18} aria-hidden />;
  if (!inline) return <LinkButton look="quiet" icon={icon} to={`/studio/${sim.id}`}>{label}</LinkButton>;
  return open ? <div className="appear grid gap-2"><Suspense fallback={<Skeleton className="h-80 rounded-tile" />}><Scene /></Suspense><Button look="plain" className="w-fit" onClick={() => setOpen(false)}>{say('hide')}</Button></div>
    : <Button look="quiet" className="w-fit" icon={icon} onClick={() => setOpen(true)}>{label}</Button>;
}
