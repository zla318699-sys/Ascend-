import { Maximize, Minimize, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { IconButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { PageBox } from '@/ui/page-box';
import { staysBelow, staysOnTop } from '@/ui/stays';
import { Backdrop, OfflineBanner } from './backdrop';

const canFill = typeof document !== 'undefined' && document.fullscreenEnabled;

export function FullScreen() {
  const { t } = useI18n();
  const [full, setFull] = useState(false);
  useEffect(() => {
    const read = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', read);
    return () => document.removeEventListener('fullscreenchange', read);
  }, []);
  if (!canFill) return null;
  const Icon = full ? Minimize : Maximize;
  return <IconButton label={t('study.focus')} aria-pressed={full} className="hidden sm:grid" onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)}><Icon size={20} aria-hidden /></IconButton>;
}

/** A page with nothing but the work: no navigation, one way out. */
export function FocusFrame({ onLeave, leaveLabel, progress, end, side, wide, children }: { onLeave: () => void; leaveLabel: string; /** What the bar is for. Without it there is no bar, only the way out. */ progress?: ReactNode; end?: ReactNode; side?: ReactNode; /** Two things stand side by side on this page. */ wide?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Backdrop />
      <OfflineBanner />
      <div className="flex flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <header ref={staysOnTop} data-chrome className={cx(progress ? 'pane' : 'on-glass justify-between', 'ink-room sticky top-2 z-20 mx-2 mt-2 flex items-center gap-[min(0.75rem,3vw)] rounded-full px-2 py-1 sm:top-3 sm:mx-4 sm:mt-3 [&_.tap]:min-w-[clamp(44px,2.75rem,12vw)]')}>
            <IconButton label={leaveLabel} onClick={onLeave}><X size={24} aria-hidden /></IconButton>
            {progress}
            <div className="flex items-center gap-1">{end}<FullScreen /></div>
          </header>
          {/* The narrow page and the wide one are two pages: the wide one takes the place of the other, nothing slides. */}
          <main key={wide ? 'wide' : 'narrow'} id="main" tabIndex={-1} className={cx('mx-auto flex w-full flex-1 flex-col px-3 pt-4 outline-none sm:px-6 sm:pt-7', wide ? 'max-w-6xl' : 'max-w-4xl')}><PageBox className="flex flex-1 flex-col">{children}</PageBox></main>
        </div>
        {side}
      </div>
    </div>
  );
}

/** Actions stay under the thumb on a phone and follow the text on a desktop. At the end of the page they lie after its last words, and not on them. */
export const Actions = ({ children, note }: { children: ReactNode; note?: ReactNode }) => (
  <>
  <div aria-hidden className="min-h-3 grow sm:hidden" />
  <div ref={staysBelow} data-floor className="safe-bottom pane ink-room sticky bottom-3 z-10 mb-3 grid gap-2 rounded-tile px-3 pt-3 sm:static sm:mt-6 sm:mb-0 sm:flex sm:flex-wrap sm:items-center sm:border-0 sm:bg-transparent sm:bg-none sm:px-1 sm:pt-0 sm:pb-12 sm:shadow-none sm:backdrop-blur-none">
    {children}
    {note ? <p className="text-center text-small text-muted sm:basis-full sm:text-start">{note}</p> : null}
  </div>
  </>
);
