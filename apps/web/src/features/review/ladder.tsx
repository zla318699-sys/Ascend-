import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';

/** The path of a review: a seed for each interval, each a little further from the last. */
export function Ladder({ days, className }: { days: number[]; className?: string }) {
  const { number, t } = useI18n();
  const at = (d: number) => Math.log(d + 1) / Math.log((days.at(-1) ?? 60) + 1);
  return (
    <ol className={cx('relative grid h-24', className)} style={{ gridTemplateColumns: '1fr' }}>
      <span aria-hidden className="absolute inset-x-2 bottom-8 h-0.5 rounded-full bg-line-strong" />
      {days.map((d, i) => (
        <li key={d} className="absolute bottom-0 grid w-10 -translate-x-1/2 justify-items-center gap-1 rtl:translate-x-1/2" style={{ insetInlineStart: `calc(0.9rem + ${(at(d) * 100).toFixed(1)}% - ${(at(d) * 1.8).toFixed(2)}rem)` }}>
          <span aria-hidden className="leaf-bud grid place-items-center bg-primary" style={{ width: `${12 + i * 3}px`, height: `${12 + i * 3}px`, marginBottom: `${6 - i}px`, opacity: 0.55 + i * 0.09 }} />
          <span className="text-micro text-muted tabular-nums"><span className="sr-only">{t('home.afterDays')} </span>{number(d)}</span>
        </li>
      ))}
    </ol>
  );
}
