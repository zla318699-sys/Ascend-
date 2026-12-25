import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';

const at = (ratio: number) => `${Math.round(ratio * 1000) / 10}%`;

/** A result that is not certain is never one number: the band is where it probably lies, the mark is its middle. */
export function RangeBar({ low, high, mean, className, thin }: { low: number; high: number; mean: number; className?: string; thin?: boolean }) {
  const { comma, t, percent } = useI18n();
  return (
    <div className={className}>
      <div role="img" aria-label={`${t('insights.range', { low: percent(low), high: percent(high) })}${comma}${t('insights.middle', { value: percent(mean) })}`} className={cx('relative rounded-full bg-[color-mix(in_oklab,currentColor_18%,transparent)]', thin ? 'h-2' : 'h-3.5')}>
        <span className="measured absolute inset-y-0 rounded-full bg-[var(--range,var(--primary))]" style={{ insetInlineStart: at(low), width: at(Math.max(0.03, high - low)) }} />
        <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-current rtl:translate-x-1/2" style={{ insetInlineStart: at(mean) }} />
      </div>
      {thin ? null : <p aria-hidden className="mt-1.5 flex justify-between text-micro opacity-80"><span>{percent(0)}</span><span>{percent(0.5)}</span><span>{percent(1)}</span></p>}
    </div>
  );
}
