import { Blocks, BookOpen, CalendarDays, ChartNoAxesColumn, ChevronsLeft, ClipboardCheck, DoorOpen, Ellipsis, Landmark, LibraryBig, MessageCircleQuestionMark, NotebookPen, NotebookText, RotateCcw, Settings, Sun, Users, Waypoints, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router';
import { useLook } from '@/ade/theme';
import type { Me } from '@/api/types';
import { SearchButton } from '@/features/search/host';
import { useI18n, type Key } from '@/i18n';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { Mark } from '@/ui/mark';
import { Glide } from '@/ui/motion';
import { staysBelow } from '@/ui/stays';
import { useAccount } from './guard';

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

/* The rail stands open where a page beside it keeps the room of a desktop, and where a finger cannot ask a picture for its name. */
const ROOMY = '(min-width: 85rem), (min-width: 64rem) and (pointer: coarse)';
const KEPT = 'ascend.rail';
const kept = () => { try { return localStorage.getItem(KEPT); } catch { return null; } };
const roomy = (changed: () => void) => { const media = matchMedia(ROOMY); media.addEventListener('change', changed); return () => media.removeEventListener('change', changed); };
function useRail() {
  const fits = useSyncExternalStore(roomy, () => matchMedia(ROOMY).matches);
  const [asked, setAsked] = useState(kept);
  const turn = (open: boolean) => { const to = open ? 'open' : 'narrow'; setAsked(to); try { localStorage.setItem(KEPT, to); } catch { /* it stays so until the page is left */ } };
  return [asked === null ? fits : asked === 'open', turn] as const;
}

/**
 * The name of a picture in the narrow rail, for whoever points at it or comes to it with the keyboard. It lies above
 * everything, because the rail scrolls and would cut it, and it is part of its link, so the pointer can go over to it.
 */
function useName(narrow: boolean) {
  const name = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const show = useCallback((e: { currentTarget: HTMLElement }) => {
    const it = name.current;
    if (!it || !('showPopover' in it)) return;
    const box = e.currentTarget.getBoundingClientRect();
    it.style.insetBlockStart = `${box.top + box.height / 2}px`;
    it.style.insetInlineStart = `${document.dir === 'rtl' ? document.documentElement.clientWidth - box.left : box.right}px`;
    it.showPopover();
    setShown(true);
  }, []);
  const hide = useCallback(() => { if (name.current?.matches(':popover-open')) name.current.hidePopover(); setShown(false); }, []);
  useEffect(() => {
    if (!shown) return;
    const press = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); };
    addEventListener('keydown', press);
    return () => removeEventListener('keydown', press);
  }, [shown, hide]);
  return { name, on: narrow ? { onPointerEnter: show, onPointerLeave: hide, onFocus: show, onBlur: hide, onClick: hide } : {} };
}

function RailLink({ place: p, open, narrow }: { place: Place; open: boolean; narrow: boolean }) {
  const { t } = useI18n();
  const { still } = useLook();
  const { name, on } = useName(narrow);
  return (
    <Link to={p.to} viewTransition={!still} aria-current={open ? 'page' : undefined} aria-label={narrow ? t(p.key) : undefined} {...on}
      className={cx('group relative isolate flex min-h-11 items-center rounded-control no-underline transition-colors duration-(--motion-quick) [@media(min-height:50.01rem)_and_(max-height:60rem)_and_(pointer:fine)]:min-h-9 [@media(max-height:50rem)_and_(pointer:fine)]:min-h-8', narrow ? 'justify-center' : 'gap-3 px-3', open ? 'font-semibold text-on-primary-soft' : 'text-muted hover:text-ink')}>
      {open ? <Glide group="rail" className="rounded-control bg-primary-soft" /> : <span aria-hidden className="absolute inset-0 -z-10 rounded-control bg-sunken opacity-0 transition-opacity duration-(--motion-quick) group-hover:opacity-100" />}
      <p.icon size={20} strokeWidth={open ? 2.1 : 1.8} aria-hidden className="shrink-0" />
      {narrow ? <span ref={name} popover="manual" className="rail-name">{t(p.key)}</span> : <span>{t(p.key)}</span>}
    </Link>
  );
}

/** Wide screens: a pane of glass that floats beside the page, open with the names of everything, or narrow with their pictures. */
export function Rail() {
  const { comma, t } = useI18n();
  const groups = useGroups();
  const here = openPlace(useLocation().pathname);
  const [open, turn] = useRail();
  const id = useId();
  return (
    <nav aria-label={t('nav.main')} data-chrome className={cx('pane ink-room sticky top-4 z-30 my-4 ms-4 hidden h-[calc(100dvh-2rem)] shrink-0 flex-col gap-3 overflow-y-auto rounded-panel py-3 text-small [scrollbar-width:none] [view-transition-name:rail] lg:flex', open ? 'w-56 px-2.5' : 'w-16 px-2')}>
      <div className={cx('flex items-center', open ? 'justify-between ps-2' : 'flex-col gap-1')}>
        <Link to="/" className="flex min-h-11 items-center gap-2 no-underline" aria-label={`ASCEND${comma}${t('nav.today')}`}><Mark className="w-9" />{open ? <span className="font-title tracking-wide text-muted">ASCEND</span> : null}</Link>
        <button type="button" aria-expanded={open} aria-label={t(open ? 'nav.narrow' : 'nav.open')} title={t(open ? 'nav.narrow' : 'nav.open')} onClick={() => turn(!open)} className="tap grid place-items-center rounded-control text-icon transition-colors duration-(--motion-quick) hover:bg-sunken"><ChevronsLeft size={18} aria-hidden className={cx('transition-transform duration-(--motion-base) ltr:-scale-x-100', open && 'rotate-180')} /></button>
      </div>
      {open ? <SearchButton wide className="shrink-0 py-2 text-small" /> : <SearchButton className="mx-auto shrink-0 text-muted hover:bg-sunken hover:text-ink" />}
      {groups.map((g, i) => (
        <div key={g.name ?? 'rest'} className={cx(!g.name && 'mt-auto', i > 0 && 'border-t border-line pt-3')}>
          {g.name ? <p id={`${id}-${i}`} className={cx(open ? 'px-3 pb-1 text-micro text-muted' : 'sr-only')}>{t(g.name)}</p> : null}
          <ul {...(g.name ? { 'aria-labelledby': `${id}-${i}` } : { 'aria-label': t('nav.rest') })}>{g.places.map((p) => <li key={p.to}><RailLink place={p} open={p.to === here} narrow={!open} /></li>)}</ul>
        </div>
      ))}
    </nav>
  );
}

/** The five ways of a phone share its width whatever the size of the letters: names grow as far as a fifth of the window lets them. */
const DOCKED = 'tap group relative isolate grid min-w-0 flex-1 grid-cols-1 justify-items-center gap-1 text-[length:min(var(--type-micro),4.1vw)] leading-(--line-micro) no-underline transition-colors duration-(--motion-quick)';
const Sign = ({ icon: Icon, open }: { icon: LucideIcon; open: boolean }) => (
  <span className="relative isolate grid h-8 w-13 max-w-full place-items-center rounded-full">
    {open ? <Glide group="dock" className="rounded-full bg-primary shadow-[var(--control-shadow)]" /> : null}
    <Icon size={20} strokeWidth={1.8} aria-hidden className={cx('transition-colors duration-(--motion-base)', open && 'text-on-primary')} />
  </span>
);

/** Phones: a glass bar above the thumb, and an index of all that does not fit in it. */
export function Dock() {
  const { t } = useI18n();
  const { still } = useLook();
  const [tabs, ...rest] = useGroups();
  const here = openPlace(useLocation().pathname);
  const [index, setIndex] = useState(false);
  const id = useId();
  const more = here !== undefined && !tabs?.places.some((p) => p.to === here);
  const ink = (open: boolean) => (open ? 'font-semibold text-ink' : 'text-muted');
  return (
    <>
      <nav ref={staysBelow} aria-label={t('nav.main')} data-chrome data-dock data-floor className="pane ink-room fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex rounded-[1.75rem] px-1.5 pt-2 pb-1.5 [view-transition-name:dock] lg:hidden">
        {tabs?.places.map((p) => <Link key={p.to} to={p.to} viewTransition={!still} aria-current={p.to === here ? 'page' : undefined} className={cx(DOCKED, ink(p.to === here))}><Sign icon={p.icon} open={p.to === here} />{t(p.key)}</Link>)}
        <button type="button" aria-haspopup="dialog" aria-expanded={index} data-here={more ? '' : undefined} onClick={() => setIndex(true)} className={cx(DOCKED, ink(more))}><Sign icon={Ellipsis} open={more} />{t('nav.more')}</button>
      </nav>
      <Dialog open={index} onClose={() => setIndex(false)} title={t('nav.more')}>
        <span onClickCapture={() => setIndex(false)} role="presentation"><SearchButton wide /></span>
        {rest.map((g, i) => (
          <div key={g.name ?? 'rest'} className="grid gap-1.5">
            {g.name ? <p id={`${id}-${i}`} className="text-small text-muted">{t(g.name)}</p> : null}
            <ul className="grid grid-cols-2 gap-2" {...(g.name ? { 'aria-labelledby': `${id}-${i}` } : { 'aria-label': t('nav.rest') })}>
              {g.places.map((p) => <li key={p.to}><Link to={p.to} aria-current={p.to === here ? 'page' : undefined} onClick={() => setIndex(false)} className={cx('clay ink-room flex min-h-12 items-center gap-3 rounded-control px-3.5 py-2 no-underline', p.to === here && 'font-semibold')}><p.icon size={20} strokeWidth={1.8} aria-hidden className="shrink-0 text-icon-accent" />{t(p.key)}</Link></li>)}
            </ul>
          </div>
        ))}
      </Dialog>
    </>
  );
}
