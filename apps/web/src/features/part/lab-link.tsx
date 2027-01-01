import { Icon } from '@/features/road/signs';
import { simsFor } from '@/features/studio/registry';
import { useWords } from '@/i18n/words';
import { LinkButton } from '@/ui/button';
import { partWords } from './part-words';

/** The way to the lab that shows this idea, where there is one. The page does not wait for the list of all labs, so this is a file of its own. */
export default function LabLink({ idea }: { idea: string }) {
  const say = useWords(partWords);
  const sim = simsFor(idea)[0];
  return sim ? <LinkButton look="quiet" className="part-tool" to={`/studio/${sim.id}`} icon={<Icon name="flask" size={19} width={2.2} />}>{say('tryLab')}</LinkButton> : null;
}
