import { FlaskConical } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { simsFor } from './registry';
import { Scene } from './scenes';

const own = words({ see: 'شوفها شغّالة: {title}' }, { see: 'See it at work: {title}' });

/** The way to the simulation that shows an idea, if there is one. */
export default function SeeIt({ title }: { title: string }) {
  const say = useWords(own);
  const { locale } = useI18n();
  const sim = simsFor(title)[0];
  if (!sim) return null;
  return <LinkButton look="quiet" icon={<FlaskConical size={18} aria-hidden />} to={`/studio/${sim.id}`}>{say('see', { title: sim.title[locale === 'ar' ? 0 : 1] })}</LinkButton>;
}

/** The simulation itself, for a lesson that has it beside its text. Nothing where no simulation shows the idea. */
export function sceneFor(title: string) {
  const sim = simsFor(title)[0];
  return sim ? <Scene id={sim.id} /> : null;
}
