import { X } from 'lucide-react';
import { memo, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { Button, IconButton } from './button';
import { cx } from './cx';

/** While a sheet leaves, what it holds stays as it was: the page behind it has already moved on. */
const Kept = memo(function Kept({ children }: { leaving: boolean; children: ReactNode }) { return children; }, (_, next) => next.leaving);
/** A little longer than --motion-base, which is what the way back takes: src/styles/moves.css. */
const GONE = 200;

/** Native dialog: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, title, children, footer, side, lead, className }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; /** Stands at the end of a wide window, as tall as it, so what it was opened from stays in sight. */ side?: boolean; /** A sign before the title. */ lead?: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const { t } = useI18n();
  const [here, setHere] = useState(open);
  if (open && !here) setHere(true);
  useEffect(() => {
    if (open || !here) return;
    const gone = setTimeout(() => setHere(false), GONE);
    return () => clearTimeout(gone);
  }, [open, here]);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);
  return (
    // One that leaves can still be seen for a moment. It cannot be pressed or read any more, also when the next one is already open.
    // The backdrop click is a convenience; Escape and the close button do the same.
    // React hands a question's own "close" to the dialog around it as well, so each dialog answers only for itself.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
    <dialog ref={ref} inert={!open} aria-hidden={!open || undefined} aria-labelledby={id} onClose={(e) => { if (e.target === ref.current) onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      data-side={side || undefined}
      className={cx('sheet ink-room m-auto max-h-[88dvh] w-[min(34rem,calc(100vw-1.5rem))] overflow-hidden rounded-panel border border-line bg-overlay p-0 shadow-high max-sm:mb-3', side && 'lg:my-3 lg:me-3 lg:h-[calc(100dvh-1.5rem)] lg:max-h-none lg:w-[min(42rem,46vw)]', className)}>
      {here ? (
        <Kept leaving={!open}><div className={cx('flex max-h-[88dvh] flex-col', side && 'lg:h-full lg:max-h-none')}>
          <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-1">
            {lead ? <div className="flex min-w-0 items-center gap-3">{lead}<h2 id={id} className="text-heading">{title}</h2></div> : <h2 id={id} className="pt-1.5 text-heading">{title}</h2>}
            <IconButton label={t('common.close')} onClick={onClose}><X size={22} aria-hidden /></IconButton>
          </header>
          <div className={cx('grid gap-4 overflow-y-auto px-5 pt-1 pb-5', side && 'grid-cols-1 content-start lg:flex-1')}>{children}</div>
          {footer ? <footer className="flex flex-wrap justify-start gap-2 border-t border-line px-5 py-4">{footer}</footer> : null}
        </div></Kept>
      ) : null}
    </dialog>
  );
}

export function Confirm({ open, onClose, onConfirm, title, body, action, busy }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: ReactNode; action: string; busy?: boolean }) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onClose={onClose} title={title} footer={<><Button look="danger" busy={busy ?? false} onClick={onConfirm}>{action}</Button><Button look="quiet" onClick={onClose}>{t('common.cancel')}</Button></>}>
      <p>{body}</p>
    </Dialog>
  );
}
