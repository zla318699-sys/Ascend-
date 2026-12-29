import { Suspense, type ReactNode } from 'react';
import { Outlet, ScrollRestoration, useLocation, type Location } from 'react-router';
import { PaletteHost } from '@/features/search/host';
import { useI18n } from '@/i18n';
import { PageBox } from '@/ui/page-box';
import { LoadingBlock } from '@/ui/feedback';
import { Backdrop, OfflineBanner } from './backdrop';
import { UpdatePrompt } from './update-host';
import { Dock, Rail } from './ways';

const canHandOver = typeof document !== 'undefined' && 'startViewTransition' in document;
/** Browsers that can hand one page over to the next do so. In the others a new section arrives with one short movement. */
function Page() {
  const { pathname, key } = useLocation();
  return <div key={pathname.split('/')[1]} className={key === 'default' || canHandOver ? undefined : 'arrive'}><Suspense fallback={<LoadingBlock />}><Outlet /></Suspense></div>;
}

/** Where a page was left. The first page of every visit has the same key, so it goes by its address, or it would begin where another one was. */
const placeOf = ({ key, pathname }: Location) => (key === 'default' ? pathname : key);

/** A page that has no world of its own stands on the room's paper, between its margins, in the box that its width is measured by. */
const PAGE = 'mx-auto w-full max-w-(--page-max) flex-1 px-(--pad) pt-3 pb-32 outline-none [--pad:0.75rem] sm:[--pad:var(--gutter)] lg:pt-4 lg:pb-10 lg:[--pad:1.25rem]';
export const Inside = ({ children }: { children: ReactNode }) => <><Backdrop /><div className={PAGE}><PageBox>{children}</PageBox></div></>;

interface FrameProps {
  /** The ways through the app, beside a wide page and under a narrow one. */
  rail: ReactNode;
  dock: ReactNode;
  /** Pages that are a world from edge to edge (features/road), and which world it is. */
  worlds?: Record<string, string>;
  /** What comes after the page. */
  after?: ReactNode;
}
/** What stands around every page, whichever ways lead through the app. */
export function Frame({ rail, dock, worlds, after }: FrameProps) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const world = worlds?.[pathname];
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only-focusable fixed start-3 top-3 z-50 rounded-control bg-overlay px-4 py-3 shadow-high">{t('app.skip')}</a>
      {world ? null : <Backdrop />}
      {rail}
      <div className="flex min-w-0 flex-1 flex-col">
        {world ? <div data-world={world}><OfflineBanner /></div> : <OfflineBanner />}
        <main id="main" tabIndex={-1} className={world ? 'flex flex-1 flex-col outline-none' : PAGE}>
          {world ? <Suspense fallback={null}><Outlet /></Suspense> : <PageBox><Page /></PageBox>}{after}
        </main>
      </div>
      {dock}
      <PaletteHost />
      <UpdatePrompt />
      <ScrollRestoration getKey={placeOf} />
    </div>
  );
}

export const Shell = () => <Frame rail={<Rail />} dock={<Dock />} />;
