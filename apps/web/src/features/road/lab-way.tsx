import { simsFor } from '@/features/studio/registry';
import { useWords } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { roadWords } from './road-words';
import { Icon } from './signs';

/** The lab that shows this idea, where there is one. The list of all labs is not needed to draw the road, so it comes right after it. */
export default function LabWay({ idea }: { idea: string }) {
  const say = useWords(roadWords);
  const sim = simsFor(idea)[0];
  return sim ? <LinkButton className="road-quiet" to={`/studio/${sim.id}`} icon={<Icon name="flask" size={21} width={2.2} />}>{say('lab')}</LinkButton> : null;
}
