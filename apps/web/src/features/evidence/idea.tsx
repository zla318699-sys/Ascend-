import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';
import { Fold } from '@/ui/motion';
import { Evidence } from './evidence';
import { levelIcon, levelInk, type Leaf } from '@/features/progress/progress';

export const pressable = 'transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4';

/** One idea: its level in words, its number only where there is one, and behind it what the number rests on. */
export function Idea({ leaf: l, open, onToggle, onGo, opens = true, deep, onMap }: { leaf: Leaf; open: boolean; onToggle: () => void; onGo: (concept: string) => void; opens?: boolean; deep?: boolean; onMap?: boolean }) {
  const { comma, t, percent } = useI18n();
  const id = useId();
  const Icon = levelIcon[l.level];
  const inside = (
    <>
      <Icon size={19} aria-hidden className={cx('tiny:hidden', levelInk[l.level])} />
      <span className="min-w-0 tiny:col-span-full"><bdi className="font-semibold">{l.title}</bdi></span>
      <span className="text-small text-muted">{t(`insights.level.${l.level}`)}{l.answers > 0 ? `${comma}${percent(l.mastery)}` : ''}</span>
    </>
  );
  const grid = cx('grid min-h-13 w-full items-center gap-x-3 py-2 pe-4 text-start @3xl/page:pe-5', deep ? 'ps-8 @3xl/page:ps-12' : 'ps-4 @3xl/page:ps-5');
  if (!opens) return <li className={cx(grid, 'grid-cols-[auto_minmax(0,1fr)_auto] tiny:grid-cols-1')}>{inside}</li>;
  return (
    <li data-concept={l.concept_id} className="scroll-mt-4">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className={cx(grid, pressable, 'grid-cols-[auto_minmax(0,1fr)_auto_auto] tiny:grid-cols-[minmax(0,1fr)_auto]')}>{inside}<ChevronDown size={18} aria-hidden className={cx('text-icon-muted transition-transform duration-(--motion-calm)', open && 'rotate-180')} /></button>
      <Fold id={id} open={open}><div role="group" aria-label={l.title} className={cx('pe-4 pt-1 pb-5 @3xl/page:pe-5', deep ? 'ps-8 @3xl/page:ps-12' : 'ps-4 @3xl/page:ps-5')}>{open ? <Evidence concept={l.concept_id} onGo={onGo} onMap={onMap ?? false} /> : null}</div></Fold>
    </li>
  );
}
