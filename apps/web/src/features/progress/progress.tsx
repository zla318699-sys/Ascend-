import { CircleAlert, CircleCheck, CircleDashed, TrendingUp, type LucideIcon } from 'lucide-react';
import type { Schemas } from '@/api/types';
import { cx } from '@/ui/cx';
import type { Tone } from '@/ui/feedback';

export type Leaf = Schemas['LeafOut'];
export type Level = Leaf['level'];
/** From what is known best to what is not known yet, which is how a row of them reads. */
export const LEVELS: readonly Level[] = ['mastered', 'growing', 'weak', 'new'];
/** What needs work is not an error and is not painted as one: amber is for what deserves a look, red for what went wrong. */
export const levelTone: Record<Level, Tone> = { new: 'neutral', weak: 'warning', growing: 'info', mastered: 'success' };
/** A level is never told by its colour alone. */
export const levelIcon: Record<Level, LucideIcon> = { new: CircleDashed, weak: CircleAlert, growing: TrendingUp, mastered: CircleCheck };
const paint: Record<Level, string> = { new: 'bg-line-strong/60', weak: 'bg-accent', growing: 'bg-primary/45', mastered: 'bg-primary' };
export const levelInk: Record<Level, string> = { new: 'text-icon-muted', weak: 'text-warning-text', growing: 'text-info-text', mastered: 'text-success-text' };

export const countLevels = (leaves: Leaf[]): Record<Level, number> => {
  const found: Record<Level, number> = { new: 0, weak: 0, growing: 0, mastered: 0 };
  for (const l of leaves) found[l.level] += 1;
  return found;
};

/** How many ideas are where, in one bar. The words beside it carry the numbers. */
export function LevelBar({ leaves, className }: { leaves: Leaf[]; className?: string }) {
  const count = countLevels(leaves);
  return (
    <span aria-hidden className={cx('flex gap-0.5 overflow-hidden rounded-full', className ?? 'h-2.5')}>
      {LEVELS.filter((level) => count[level] > 0).map((level) => <span key={level} className={cx('measured h-full min-w-1.5', paint[level])} style={{ flexGrow: count[level], flexBasis: 0 }} />)}
    </span>
  );
}

