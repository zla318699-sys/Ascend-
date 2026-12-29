import { Blocks, BookOpen, CalendarDays, ChartNoAxesColumn, ClipboardCheck, DoorOpen, Ellipsis, Landmark, LibraryBig, MessageCircleQuestionMark, NotebookPen, NotebookText, RotateCcw, Settings, Sun, Users, Waypoints, type LucideIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useLook } from '@/ade/theme';
import type { Me } from '@/api/types';
import { SearchButton } from '@/features/search/host';
import { NoticeBell } from '@/features/today/notices';
import { useI18n, type Key } from '@/i18n';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { Mark } from '@/ui/mark';
import { Glide } from '@/ui/motion';
import { staysBelow } from '@/ui/stays';
import { useWide } from '@/ui/use-wide';
import { useAccount } from './guard';
import { useWriting } from './writing';

interface Place { to: string; key: Key; icon: LucideIcon; needs?: string; when?: (me: Me) => boolean }
interface Group { name?: Key; places: Place[] }

/** Someone with a class: who teaches, who works in an institute, and who has joined one. */
const inClass = (me: Me) => me.permissions.includes('classes.manage') || me.organization.kind !== 'personal' || me.memberships.length > 1;
/** The places, in the order of a study day. The first group is also the phone's bar. */
const GROUPS: Group[] = [
  { name: 'nav.mine', places: [
    { to: '/', key: 'nav.today', icon: Sun }, { to: '/study', key: 'nav.study', icon: BookOpen, needs: 'learn' },
    { to: '/library', key: 'nav.library', icon: LibraryBig, needs: 'library.read' }, { to: '/review', key: 'nav.review', icon: RotateCcw, needs: 'learn' },
  ] },
  { name: 'nav.plans', places: [
    { to: '/plan', key: 'nav.plan', icon: CalendarDays, needs: 'learn' }, { to: '/exams', key: 'nav.exams', icon: ClipboardCheck, needs: 'learn' },
    { to: '/insights', key: 'nav.insights', icon: ChartNoAxesColumn, needs: 'learn' }, { to: '/mistakes', key: 'nav.mistakes', icon: NotebookText, needs: 'learn' },
  ] },
  { name: 'nav.studio', places: [
    { to: '/studio', key: 'nav.simulations', icon: Blocks, needs: 'learn' }, { to: '/map', key: 'nav.map', icon: Waypoints, needs: 'library.read' },
    { to: '/review/palace', key: 'nav.palace', icon: DoorOpen, needs: 'learn' }, { to: '/notes', key: 'nav.notes', icon: NotebookPen, needs: 'learn' },
  ] },
  { places: [
    { to: '/ask', key: 'nav.ask', icon: MessageCircleQuestionMark, needs: 'learn' }, { to: '/classes', key: 'nav.teach', icon: Users, needs: 'learn', when: inClass },
    { to: '/institute', key: 'nav.institute', icon: Landmark, needs: 'members.manage' }, { to: '/settings', key: 'nav.settings', icon: Settings },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.places);

/** The place that is open: of all whose address the page's begins with, the one that says the most. The map stands inside its subject. */
const openPlace = (path: string) => (/^\/library\/[^/]+\/map$/.test(path) ? '/map' : ALL.filter((p) => path === p.to || (p.to !== '/' && path.startsWith(`${p.to}/`))).sort((a, b) => b.to.length - a.to.length)[0]?.to);

function useGroups() {
  const me = useAccount();
  return GROUPS.map((g) => ({ ...g, places: g.places.filter((p) => (!p.needs || me.permissions.includes(p.needs)) && (p.when?.(me) ?? true)) })).filter((g) => g.places.length > 0);
}

/** All that does not stand in the navigation itself, by its groups, with the search above it. */
function Index({ open, onClose, groups, here }: { open: boolean; onClose: () => void; groups: Group[]; here: string | undefined }) {
  const { t } = useI18n();
  const id = useId();
  return (
    <Dialog open={open} onClose={onClose} title={t('nav.more')}>
      <span onClickCapture={onClose} role="presentation"><SearchButton wide /></span>
      {groups.map((g, i) => (
        <div key={g.name ?? 'rest'} className="grid gap-1.5">
          {g.name ? <p id={`${id}-${i}`} className="text-small text-muted">{t(g.name)}</p> : null}
          <ul className="grid grid-cols-2 gap-2" {...(g.name ? { 'aria-labelledby': `${id}-${i}` } : { 'aria-label': t('nav.rest') })}>
            {g.places.map((p) => <li key={p.to}><Link to={p.to} aria-current={p.to === here ? 'page' : undefined} onClick={onClose} className={cx('clay ink-room flex min-h-12 items-center gap-3 rounded-control px-3.5 py-2 no-underline', p.to === here && 'font-semibold')}><p.icon size={20} strokeWidth={1.8} aria-hidden className="shrink-0 text-icon-accent" />{t(p.key)}</Link></li>)}
          </ul>
        </div>
      ))}
    </Dialog>
  );
}

/** The places of the rail, in the order of a study day. Whoever teaches, or has a class, finds it there as well. The rest stands behind "more". */
const RAIL = ['/', '/study', '/review', '/library', '/plan', '/exams', '/insights', '/classes', '/institute'];
/* A style whose buttons are pills would make a disc of a place. */
const ROUND = 'rounded-[min(var(--r-control),1.25rem)]';
const PLACE = 'group relative isolate grid size-full content-center justify-items-center gap-1 px-1 text-center text-small leading-tight no-underline transition-colors duration-(--motion-quick)';
/** A picture with its name under it, always. The one that is open is filled, and its name is heavier, so it is not told by its colour alone. */
const Face = ({ icon: Icon, name, open }: { icon: LucideIcon; name: string; open: boolean }) => (
  <>
    {open ? <Glide group="rail" className={cx(ROUND, 'bg-primary shadow-[var(--control-shadow)]')} /> : <span aria-hidden className={cx(ROUND, 'absolute inset-0 -z-10 bg-sunken opacity-0 transition-opacity duration-(--motion-quick) group-hover:opacity-100')} />}
    <Icon size={22} strokeWidth={open ? 2.1 : 1.8} aria-hidden />
    <span>{name}</span>
  </>
);

/** Wide screens: a pane that floats beside the page. Its places stand closer in a low window, so that all of them are in sight. In letters twice as large it can be moved. */
export function Rail() {
  const { comma, t } = useI18n();
  const { still } = useLook();
  const groups = useGroups();
  const here = openPlace(useLocation().pathname);
  // On a phone the rail is only out of sight, and what opens a window of its own must not be there twice.
  const wide = useWide();
  const [index, setIndex] = useState(false);
  const all = groups.flatMap((g) => g.places);
  const places = RAIL.flatMap((to) => all.find((p) => p.to === to) ?? []);
  const rest = groups.map((g) => ({ ...g, places: g.places.filter((p) => !RAIL.includes(p.to)) })).filter((g) => g.places.length > 0);
  const more = here !== undefined && !places.some((p) => p.to === here);
  return (
    <nav aria-label={t('nav.main')} data-chrome data-clear className="pane ink-room sticky top-4 z-30 my-4 ms-4 hidden h-[calc(100dvh-2rem)] w-26 shrink-0 flex-col gap-2 overflow-y-auto rounded-panel px-2 py-3 [scrollbar-width:none] [view-transition-name:rail] lg:flex">
      <Link to="/" className="tap grid shrink-0 place-items-center no-underline" aria-label={`ASCEND${comma}${t('nav.today')}`}><Mark className="w-9" /></Link>
      <ul className="flex flex-auto flex-col" style={{ minHeight: `${(places.length + 1) * 3}rem` }}>
        {places.map((p) => <li key={p.to} className="min-h-12 flex-[0_1_5.125rem]"><Link to={p.to} viewTransition={!still} aria-current={p.to === here ? 'page' : undefined} className={cx(PLACE, ROUND, p.to === here && 'font-semibold text-on-primary')}><Face icon={p.icon} name={t(p.key)} open={p.to === here} /></Link></li>)}
        <li className="min-h-12 flex-[0_1_5.125rem]"><button type="button" aria-haspopup="dialog" aria-expanded={index} data-here={more ? '' : undefined} onClick={() => setIndex(true)} className={cx(PLACE, ROUND, more && 'font-semibold text-on-primary')}><Face icon={Ellipsis} name={t('nav.more')} open={more} /></button></li>
      </ul>
      <div className="flex shrink-0 flex-col items-center justify-center gap-1 [@media(max-height:52rem)]:flex-row [&>button]:text-ink">{wide ? <NoticeBell /> : null}<SearchButton className="hover:bg-sunken" /></div>
      {wide ? <Index open={index} onClose={() => setIndex(false)} groups={rest} here={here} /> : null}
    </nav>
  );
}

/** The five ways of a phone share its width whatever the size of the letters: names grow as far as a fifth of the window lets them. */
const DOCKED = 'tap group relative isolate grid min-w-0 flex-1 grid-cols-1 justify-items-center gap-1 text-[length:min(var(--type-micro),max(4.1vw,15px))] leading-(--line-micro) no-underline transition-colors duration-(--motion-quick)';
const Sign = ({ icon: Icon, open }: { icon: LucideIcon; open: boolean }) => (
  <span className="relative isolate grid h-8 w-13 max-w-full place-items-center rounded-full">
    {open ? <Glide group="dock" className="rounded-full bg-primary shadow-[var(--control-shadow)]" /> : null}
    <Icon size={20} strokeWidth={1.8} aria-hidden className={cx('transition-colors duration-(--motion-base)', open && 'text-on-primary')} />
  </span>
);

/** Phones: a glass bar above the thumb, and an index of all that does not fit in it. */
export function Dock() {
  useWriting();
  const { t } = useI18n();
  const { still } = useLook();
  const [tabs, ...rest] = useGroups();
  const here = openPlace(useLocation().pathname);
  const [index, setIndex] = useState(false);
  const more = here !== undefined && !tabs?.places.some((p) => p.to === here);
  return (
    <>
      <nav ref={staysBelow} aria-label={t('nav.main')} data-chrome data-clear data-dock data-floor className="pane ink-room fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex rounded-[1.75rem] px-[min(0.375rem,1.5vw)] pt-2 pb-1.5 [view-transition-name:dock] lg:hidden">
        {tabs?.places.map((p) => <Link key={p.to} to={p.to} viewTransition={!still} aria-current={p.to === here ? 'page' : undefined} className={cx(DOCKED, p.to === here && 'font-semibold')}><Sign icon={p.icon} open={p.to === here} />{t(p.key)}</Link>)}
        <button type="button" aria-haspopup="dialog" aria-expanded={index} data-here={more ? '' : undefined} onClick={() => setIndex(true)} className={cx(DOCKED, more && 'font-semibold')}><Sign icon={Ellipsis} open={more} />{t('nav.more')}</button>
      </nav>
      <Index open={index} onClose={() => setIndex(false)} groups={rest} here={here} />
    </>
  );
}
