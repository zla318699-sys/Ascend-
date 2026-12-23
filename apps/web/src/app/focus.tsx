import { Maximize, Minimize, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { IconButton } from '@/ui/button';
import { OfflineBanner } from './shell';

const canFill = typeof document !== 'undefined' && document.fullscreenEnabled;

function FullScreen() {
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
export function FocusFrame({ onLeave, leaveLabel, progress, end, side, children }: { onLeave: () => void; leaveLabel: string; progress: ReactNode; end?: ReactNode; side?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <OfflineBanner />
      <div className="flex flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
          <header data-chrome className="sticky top-0 z-20 flex items-center gap-3 bg-page/92 px-3 py-2 backdrop-blur-md sm:px-6">
            <IconButton label={leaveLabel} onClick={onLeave}><X size={24} aria-hidden /></IconButton>
            {progress}
            <div className="flex items-center gap-1">{end}<FullScreen /></div>
          </header>
          <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-4 outline-none sm:px-8 sm:pt-8">{children}</main>
        </div>
        {side}
      </div>
    </div>
  );
}

/** Actions stay under the thumb on a phone and follow the text on a desktop. */
export const Actions = ({ children, note }: { children: ReactNode; note?: ReactNode }) => (
  <div className="safe-bottom sticky bottom-0 z-10 -mx-5 mt-auto grid gap-2.5 bg-linear-to-t from-page from-75% to-transparent px-5 pt-8 sm:static sm:mx-0 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:bg-none sm:px-0 sm:pt-0 sm:pb-12">
    {children}
    {note ? <p className="text-center text-small text-muted sm:basis-full sm:text-start">{note}</p> : null}
  </div>
);
