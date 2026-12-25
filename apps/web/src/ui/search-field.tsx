import { Search, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cx } from './cx';

/** Narrows the list under it while someone types. Escape empties it. */
export function SearchField({ label, value, onChange, className }: { label: string; value: string; onChange: (value: string) => void; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cx('relative', className)}>
      <Search size={18} aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-icon-muted" />
      <input type="text" inputMode="search" enterKeyHint="search" autoComplete="off" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape' && value) { e.preventDefault(); onChange(''); } }} className="field min-h-11 w-full rounded-control ps-10.5 pe-11 text-body text-ink" />
      {value ? <button type="button" aria-label={t('common.clear')} title={t('common.clear')} onClick={() => onChange('')} className="tap absolute inset-y-0 end-0 grid place-items-center text-icon-muted hover:text-icon"><X size={18} aria-hidden /></button> : null}
    </div>
  );
}
