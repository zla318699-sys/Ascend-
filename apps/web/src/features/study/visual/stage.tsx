import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { IconButton } from '@/ui/button';

/** Next, back and replay belong to the learner. Nothing here moves by itself. */
export function Stage({ title, caption, step, total, onStep, children, extra }: { title: string; caption: ReactNode; step: number; total: number; onStep: (step: number) => void; children: ReactNode; extra?: ReactNode }) {
  const { t, dir, number } = useI18n();
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const Back = dir === 'rtl' ? ChevronRight : ChevronLeft;
  return (
    <figure className="overflow-hidden rounded-tile border border-line bg-surface" aria-label={title}>
      <div className="grid gap-3 p-4 sm:p-5">{children}</div>
      <figcaption className="grid gap-2 border-t border-line px-3 py-2">
        <p aria-live="polite" className="min-h-[3.4em] px-1 pt-1 text-small">{caption}</p>
        <div className="flex items-center justify-between gap-2">
          <IconButton label={t('visual.back')} disabled={step === 0} onClick={() => onStep(step - 1)}><Back size={22} aria-hidden /></IconButton>
          <span className="text-small text-muted">{t('visual.step', { current: number(step + 1), total: number(total) })}</span>
          <div className="flex">
            <IconButton label={t('visual.replay')} disabled={step === 0} onClick={() => onStep(0)}><RotateCcw size={18} aria-hidden /></IconButton>
            <IconButton label={t('visual.next')} disabled={step >= total - 1} onClick={() => onStep(step + 1)}><Next size={22} aria-hidden /></IconButton>
          </div>
        </div>
        {extra}
      </figcaption>
    </figure>
  );
}
