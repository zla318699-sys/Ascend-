import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';

/** One of several choices beside each other: as wide as its share, and on a row of its own when there is no room for a word. */
export const PICK = 'min-w-[min(6rem,100%)] flex-1';

/** Captions live next to the simulation they explain. */
export const useSay = () => {
  const { locale } = useI18n();
  return (ar: string, en: string) => (locale === 'ar' ? ar : en);
};
/** An English term, a number or a piece of code inside an Arabic sentence, kept in its own direction. */
export const term = (text: string | number) => `\u2066${text}\u2069`;

export const box = 'grid place-items-center rounded-control border text-center transition-colors duration-(--motion-calm)';

/** One named place that holds one value. */
export const Register = ({ name, children, hot, className }: { name: string; children: ReactNode; hot?: boolean; className?: string }) => (
  <div className={cx(box, 'px-2 py-2', hot ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-line-strong bg-raised', className)}><span className={cx('text-micro', !hot && 'text-muted')}>{name}</span><code className="font-semibold">{children}</code></div>
);

export interface Column { key: string; label?: string }
/** A small table of data, as a database or a switch would hold it. */
export function DataTable({ caption, columns, rows, hot, dim, empty, className }: { caption: ReactNode; columns: Column[]; rows: (string | number | null)[][]; hot?: (row: number, column: number) => boolean; dim?: (row: number) => boolean; empty?: string; className?: string }) {
  return (
    <div className={cx('min-w-0 overflow-x-auto', className)}>
      <table className="w-full text-small">
        <caption className="pb-1 text-start font-semibold">{caption}</caption>
        <thead><tr className="text-muted">{columns.map((c) => <th key={c.key} scope="col" className="px-2 py-1 text-start font-normal"><bdi>{c.label ?? c.key}</bdi></th>)}</tr></thead>
        <tbody>
          {rows.length === 0 ? <tr><td colSpan={columns.length} className="border-t border-line px-2 py-1.5 text-muted">{empty ?? '—'}</td></tr> : rows.map((r, i) => (
            <tr key={i} className={cx('transition-colors duration-(--motion-calm)', dim?.(i) && 'text-muted line-through')}>
              {r.map((v, n) => <td key={n} className={cx('border-t border-line px-2 py-1.5 transition-colors duration-(--motion-calm)', hot?.(i, n) && 'bg-accent-soft text-on-accent-soft')}>{v === null ? <code className={cx(!hot?.(i, n) && 'text-muted')}>NULL</code> : <bdi>{v}</bdi>}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Yes or no at a glance, and in words for whoever cannot see the colour. */
export const Lamp = ({ on, children }: { on: boolean; children: ReactNode }) => (
  <span className={cx('flex items-center gap-2 rounded-control px-3 py-2 text-small transition-colors duration-(--motion-calm)', on ? 'bg-success-soft font-semibold text-success-text' : 'well text-muted')}>
    <span aria-hidden className={cx('size-3 rounded-full border-2 transition-colors duration-(--motion-calm)', on ? 'border-success bg-success' : 'border-line-strong')} />{children}
  </span>
);
