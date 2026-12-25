import { BookOpen, CalendarDays, ChartNoAxesColumn, ClipboardCheck, Ellipsis, Landmark, LibraryBig, MessageCircleQuestionMark, NotebookPen, RotateCcw, Settings, Sun, Users, WifiOff, type LucideIcon } from 'lucide-react';
import { Suspense, useState } from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation, type Location } from 'react-router';
import { useLook } from '@/ade/theme';
import { PaletteHost, SearchButton } from '@/features/search/host';
import { useI18n, type Key } from '@/i18n';
import { cx } from '@/ui/cx';
import { PageBox } from '@/ui/page-box';
import { Dialog } from '@/ui/dialog';
import { LoadingBlock } from '@/ui/feedback';
import { Mark } from '@/ui/mark';
import { Glide } from '@/ui/motion';
import { staysBelow } from '@/ui/stays';
import { useAccount } from './guard';
import { useOnline } from './online';
import { UpdatePrompt } from './update';

interface Place { to: string; key: Key; icon: LucideIcon; needs?: string; tab?: boolean }
/** Order is the order of a study day. `tab` places also sit in the phone's bar. */
export const PLACES: Place[] = [
  { to: '/', key: 'nav.today', icon: Sun, tab: true },
  { to: '/study', key: 'nav.study', icon: BookOpen, tab: true, needs: 'learn' },
  { to: '/library', key: 'nav.library', icon: LibraryBig, tab: true, needs: 'library.read' },
  { to: '/review', key: 'nav.review', icon: RotateCcw, tab: true, needs: 'learn' },
  { to: '/exams', key: 'nav.exams', icon: ClipboardCheck, needs: 'learn' },
  { to: '/plan', key: 'nav.plan', icon: CalendarDays, needs: 'learn' },
  { to: '/ask', key: 'nav.ask', icon: MessageCircleQuestionMark, needs: 'learn' },
  { to: '/notes', key: 'nav.notes', icon: NotebookPen, needs: 'learn' },
  { to: '/insights', key: 'nav.insights', icon: ChartNoAxesColumn, needs: 'learn' },
  { to: '/classes', key: 'nav.teach', icon: Users, needs: 'learn' },
  { to: '/institute', key: 'nav.institute', icon: Landmark, needs: 'members.manage' },
];
const SETTINGS: Place = { to: '/settings', key: 'nav.settings', icon: Settings };

const usePlaces = () => {
  const { permissions } = useAccount();
  return PLACES.filter((p) => !p.needs || permissions.includes(p.needs));
};
const inside = (pathname: string, to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to));

/** The five ways of a phone share its width whatever the size of the letters: names grow as far as a fifth of the window lets them. */
const DOCKED = 'min-w-0 flex-1 text-[length:min(var(--type-micro),4.1vw)] leading-(--line-micro)';

/** One place in the navigation. The mark behind the open one glides to the next. */
function PlaceLink({ place: p, group, className }: { place: Place; group: string; className?: string }) {
  const { t } = useI18n();
  const { still } = useLook();
  const { pathname } = useLocation();
  const here = inside(pathname, p.to);
  return (
    <NavLink to={p.to} end={p.to === '/'} viewTransition={!still}
      className={cx('tap group relative isolate grid grid-cols-1 justify-items-center gap-1 rounded-control [@media(max-height:60rem)]:lg:min-h-0 [@media(max-height:60rem)]:lg:gap-0 no-underline transition-colors duration-(--motion-quick)', here ? 'font-semibold text-ink' : 'text-muted hover:text-ink', className)}>
      <span className="relative isolate grid h-8 w-13 max-w-full place-items-center rounded-full [@media(max-height:60rem)]:lg:h-7">
        {here ? <Glide group={group} className="rounded-full bg-primary shadow-[var(--control-shadow)]" /> : <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-primary-soft opacity-0 transition-opacity duration-(--motion-quick) group-hover:opacity-100" />}
        <p.icon size={20} strokeWidth={1.8} aria-hidden className={cx('transition-colors duration-(--motion-base)', here && 'text-on-primary')} />
      </span>
      {t(p.key)}
    </NavLink>
  );
}

/** Wide screens: a pane of glass that floats beside the page. */
function Rail({ places }: { places: Place[] }) {
  const { comma, t } = useI18n();
  return (
    <nav aria-label={t('nav.main')} data-chrome className="pane ink-room sticky top-4 z-30 my-4 ms-4 hidden h-[calc(100dvh-2rem)] w-24 shrink-0 flex-col items-stretch gap-1 overflow-y-auto rounded-panel px-1.5 py-4 [scrollbar-width:none] [view-transition-name:rail] lg:flex">
      <NavLink to="/" className="mb-2 grid justify-items-center gap-0.5 no-underline" aria-label={`ASCEND${comma}${t('nav.today')}`}><Mark className="w-9" /><span className="font-title text-micro tracking-wide text-muted">ASCEND</span></NavLink>
      <SearchButton className="mx-auto mb-1 h-10 w-13 rounded-full text-muted hover:bg-sunken hover:text-ink" />
      {places.map((p) => <PlaceLink key={p.to} place={p} group="rail" className="text-micro py-1 [@media(max-height:60rem)]:py-0.5" />)}
      <PlaceLink place={SETTINGS} group="rail" className="mt-auto py-1" />
    </nav>
  );
}

/** Phones: a glass bar above the thumb. What does not fit is one tap away. */
function Dock({ places }: { places: Place[] }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const tabs = places.filter((p) => p.tab);
  const rest = [...places.filter((p) => !p.tab), SETTINGS];
  const more = rest.some((p) => inside(pathname, p.to));
  return (
    <>
      <nav ref={staysBelow} aria-label={t('nav.main')} data-chrome className="pane ink-room fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex rounded-[1.75rem] px-1.5 pt-2 pb-1.5 [view-transition-name:dock] lg:hidden">
        {tabs.map((p) => <PlaceLink key={p.to} place={p} group="dock" className={DOCKED} />)}
        <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className={cx('tap relative isolate grid grid-cols-1 justify-items-center gap-1', DOCKED, more ? 'font-semibold text-ink' : 'text-muted')}>
          <span className="relative isolate grid h-8 w-13 max-w-full place-items-center rounded-full">{more ? <Glide group="dock" className="rounded-full bg-primary shadow-[var(--control-shadow)]" /> : null}<Ellipsis size={20} strokeWidth={1.8} aria-hidden className={cx(more && 'text-on-primary')} /></span>
          {t('nav.more')}
        </button>
      </nav>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('nav.more')}>
        <span onClickCapture={() => setOpen(false)} role="presentation"><SearchButton wide /></span>
        <ul className="grid grid-cols-3 gap-2">
          {rest.map((p) => (
            <li key={p.to}><NavLink to={p.to} onClick={() => setOpen(false)} className={({ isActive }) => cx('clay ink-room grid h-full justify-items-center gap-2 rounded-control px-2 py-4 text-center text-small no-underline', isActive && 'font-semibold')}><p.icon size={24} strokeWidth={1.7} aria-hidden className="text-icon-accent" />{t(p.key)}</NavLink></li>
          ))}
        </ul>
      </Dialog>
    </>
  );
}

export function OfflineBanner() {
  const online = useOnline();
  const { t } = useI18n();
  return online ? null : <p role="status" className="flex items-center justify-center gap-2 bg-warning-soft px-4 py-2 text-small text-warning-text"><WifiOff size={18} aria-hidden />{t('common.offline')}</p>;
}

/** What lies behind every page. It is one layer, painted once: nothing in it moves. */
export const Backdrop = () => (
  <div aria-hidden className="backdrop fixed inset-0 -z-10"><div className="leaf-shadow aspect-4/3 w-[min(70rem,130vw)]" /></div>
);


const canHandOver = typeof document !== 'undefined' && 'startViewTransition' in document;
/** Browsers that can hand one page over to the next do so. In the others a new section arrives with one short movement. */
function Page() {
  const { pathname, key } = useLocation();
  return <div key={pathname.split('/')[1]} className={key === 'default' || canHandOver ? undefined : 'arrive'}><Suspense fallback={<LoadingBlock />}><Outlet /></Suspense></div>;
}

/** Where a page was left. The first page of every visit has the same key, so it goes by its address, or it would begin where another one was. */
const placeOf = ({ key, pathname }: Location) => (key === 'default' ? pathname : key);

export function Shell() {
  const { t } = useI18n();
  const places = usePlaces();
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only-focusable fixed start-3 top-3 z-50 rounded-control bg-overlay px-4 py-3 shadow-high">{t('app.skip')}</a>
      <Backdrop />
      <Rail places={places} />
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-(--page-max) flex-1 px-(--pad) pt-3 pb-32 outline-none [--pad:0.75rem] sm:[--pad:var(--gutter)] lg:pt-4 lg:pb-10 lg:[--pad:1.25rem]">
          <PageBox><Page /></PageBox>
        </main>
      </div>
      <Dock places={places} />
      <PaletteHost />
      <UpdatePrompt />
      <ScrollRestoration getKey={placeOf} />
    </div>
  );
}
