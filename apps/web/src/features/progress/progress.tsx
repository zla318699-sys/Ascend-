import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Chip, Meter, type Tone } from '@/ui/feedback';

export type Leaf = Schemas['LeafOut'];
export const levelTone: Record<Leaf['level'], Tone> = { new: 'neutral', weak: 'error', growing: 'due', mastered: 'success' };

export function LeafRow({ leaf }: { leaf: Leaf }) {
  const { t, percent } = useI18n();
  return (
    <li className="grid gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><bdi className="min-w-0 font-semibold">{leaf.title}</bdi><Chip tone={levelTone[leaf.level]}>{t(`insights.level.${leaf.level}`)}</Chip></div>
      <Meter value={leaf.mastery} label={`${leaf.title}: ${percent(leaf.mastery)}`} tone={leaf.level === 'weak' ? 'error' : leaf.level === 'growing' ? 'accent' : 'primary'} />
    </li>
  );
}
