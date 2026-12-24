import { Search } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';
import { openPalette, PALETTE } from './open';

const Palette = lazy(() => import('./palette'));
/** A key goes to whoever is typing. A field in a window that has just closed is nobody: some browsers leave the focus there for a moment. */
const typing = (target: EventTarget | null) => target instanceof HTMLElement && !target.closest('dialog:not([open])') && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/** Listens for Ctrl or Command with K, and for a slash where nobody is typing. Its code comes with the first use. */
export function PaletteHost() {
  const [open, setOpen] = useState<{ query: string; n: number } | null>(null);
  useEffect(() => {
    const show = (query: string) => setOpen((old) => ({ query, n: (old?.n ?? 0) + 1 }));
    const asked = (e: Event) => show((e as CustomEvent<string>).detail);
    const press = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyK') { e.preventDefault(); show(''); }
      else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target) && !document.querySelector('dialog[open]')) { e.preventDefault(); show(''); }
    };
    window.addEventListener(PALETTE, asked);
    window.addEventListener('keydown', press);
    return () => { window.removeEventListener(PALETTE, asked); window.removeEventListener('keydown', press); };
  }, []);
  return open ? <Suspense fallback={null}><Palette key={open.n} query={open.query} onClose={() => setOpen(null)} /></Suspense> : null;
}

export function SearchButton({ className, wide }: { className?: string; wide?: boolean }) {
  const { t } = useI18n();
  return (
    <button type="button" onClick={() => openPalette()} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" aria-label={t('nav.search')} title={t('nav.search')} className={cx('tap', wide ? 'well flex w-full items-center gap-3 px-4 py-3 text-muted' : 'grid place-items-center rounded-control', className)}>
      <Search size={wide ? 20 : 22} strokeWidth={1.8} aria-hidden />{wide ? t('nav.search') : null}
    </button>
  );
}
