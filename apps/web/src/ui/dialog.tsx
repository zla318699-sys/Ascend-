import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { Button, IconButton } from './button';

/** Native dialog: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const { t } = useI18n();
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);
  return (
    // The backdrop click is a convenience; Escape and the close button do the same.
    // React hands a question's own "close" to the dialog around it as well, so each dialog answers only for itself.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
    <dialog ref={ref} aria-labelledby={id} onClose={(e) => { if (e.target === ref.current) onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="appear m-auto w-[min(34rem,calc(100vw-1.5rem))] max-h-[88dvh] overflow-hidden rounded-tile border border-line bg-overlay p-0 text-ink shadow-high max-sm:mb-3">
      {open ? (
        <div className="flex max-h-[88dvh] flex-col">
          <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-1">
            <h2 id={id} className="pt-1.5 text-heading">{title}</h2>
            <IconButton label={t('common.close')} onClick={onClose}><X size={22} aria-hidden /></IconButton>
          </header>
          <div className="grid gap-4 overflow-y-auto px-5 pt-1 pb-5">{children}</div>
          {footer ? <footer className="flex flex-wrap justify-start gap-2 border-t border-line px-5 py-4">{footer}</footer> : null}
        </div>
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
