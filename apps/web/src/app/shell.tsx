import { BookOpen, CalendarDays, ChartNoAxesColumn, ClipboardCheck, Ellipsis, Landmark, LibraryBig, MessageCircleQuestionMark, RotateCcw, Settings, Sun, Users, WifiOff, type LucideIcon } from 'lucide-react';
import { Suspense, useState } from 'react';
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useI18n, type Key } from '@/i18n';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { LoadingBlock } from '@/ui/feedback';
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
  { to: '/insights', key: 'nav.insights', icon: ChartNoAxesColumn, needs: 'learn' },
  { to: '/classes', key: 'nav.teach', icon: Users, needs: 'learn' },
  { to: '/institute', key: 'nav.institute', icon: Landmark, needs: 'members.manage' },
];

const usePlaces = () => {
  const { permissions } = useAccount();
  return PLACES.filter((p) => !p.needs || permissions.includes(p.needs));
};

function Spine({ places }: { places: Place[] }) {
  const { t } = useI18n();
  const item = ({ isActive }: { isActive: boolean }) =>
    cx('tap flex items-center gap-3 rounded-control px-3.5 no-underline transition-colors duration-(--motion-quick)', isActive ? 'bg-nav-active font-semibold text-nav-active-text' : 'text-nav-text hover:bg-[color-mix(in_oklab,var(--nav-active-bg)_45%,transparent)]');
  return (
    <nav aria-label={t('nav.main')} data-chrome className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 overflow-y-auto border-e border-nav-line bg-nav px-4 py-7 lg:flex">
      <NavLink to="/" className="mb-6 px-3.5 font-title text-heading text-nav-text no-underline" aria-label={`ASCEND، ${t('nav.today')}`}>ASCEND</NavLink>
      {places.map((p) => <NavLink key={p.to} to={p.to} end={p.to === '/'} className={item}><p.icon size={20} strokeWidth={1.75} aria-hidden />{t(p.key)}</NavLink>)}
      <NavLink to="/settings" className={({ isActive }) => cx(item({ isActive }), 'mt-auto')}><Settings size={20} strokeWidth={1.75} aria-hidden />{t('nav.settings')}</NavLink>
    </nav>
  );
}

function TabBar({ places }: { places: Place[] }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const tabs = places.filter((p) => p.tab);
  const rest = [...places.filter((p) => !p.tab), { to: '/settings', key: 'nav.settings', icon: Settings } as Place];
  const style = (active: boolean) => cx('tap grid min-w-15 flex-1 justify-items-center gap-0.5 pt-2 pb-1 text-micro no-underline', active ? 'font-semibold text-primary-text' : 'text-muted');
  return (
    <>
      <nav aria-label={t('nav.main')} data-chrome className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-glass px-2 backdrop-blur-xl lg:hidden">
        {tabs.map((p) => <NavLink key={p.to} to={p.to} end={p.to === '/'} className={({ isActive }) => style(isActive)}><p.icon size={22} strokeWidth={1.75} aria-hidden />{t(p.key)}</NavLink>)}
        <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className={style(rest.some((p) => pathname.startsWith(p.to)))}><Ellipsis size={22} strokeWidth={1.75} aria-hidden />{t('nav.more')}</button>
      </nav>
      <Dialog open={open} onClose={() => setOpen(false)} title={t('nav.more')}>
        <ul className="rule">
          {rest.map((p) => <li key={p.to}><NavLink to={p.to} onClick={() => setOpen(false)} className="tap flex items-center gap-3 py-2 no-underline"><p.icon size={22} strokeWidth={1.75} aria-hidden className="text-icon" />{t(p.key)}</NavLink></li>)}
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

/** A new section arrives with one short movement. The first page of a visit is simply there, and moving inside a section keeps it still. */
function Page() {
  const { pathname, key } = useLocation();
  return <div key={pathname.split('/')[1]} className={key === 'default' ? undefined : 'arrive'}><Suspense fallback={<LoadingBlock />}><Outlet /></Suspense></div>;
}

export function Shell() {
  const { t } = useI18n();
  const places = usePlaces();
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only-focusable fixed start-3 top-3 z-50 rounded-control bg-overlay px-4 py-3 shadow-high">{t('app.skip')}</a>
      <Spine places={places} />
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-28 outline-none sm:px-8 lg:px-12 lg:pt-10 lg:pb-16">
          <Page />
        </main>
      </div>
      <TabBar places={places} />
      <UpdatePrompt />
      <ScrollRestoration />
    </div>
  );
}
