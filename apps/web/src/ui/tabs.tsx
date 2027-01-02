import { useEffect, useId, useRef, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router';
import { cx } from './cx';
import { Glide } from './motion';

/** Pages beside each other. Not with the fields, which a lesson brings, and a lesson has none of these. */
export function Tabs({ label, items }: { label: string; items: { to: string; label: ReactNode; end?: boolean }[] }) {
  const group = useId();
  const row = useRef<HTMLElement>(null);
  const { pathname, search } = useLocation();
  // The open one is brought into view, also when the page is opened at its address.
  useEffect(() => { const nav = row.current; const open = nav?.querySelector<HTMLElement>('[aria-current="page"]'); if (nav && open) nav.scrollTo({ left: open.offsetLeft - (nav.clientWidth - open.offsetWidth) / 2 }); }, [pathname, search]);
  return (
    <nav ref={row} aria-label={label} className="runs pane ink-room relative flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end ?? false} replace preventScrollReset
          className={({ isActive }) => cx('tap relative isolate grid shrink-0 place-items-center rounded-full px-4 text-small no-underline transition-colors duration-(--motion-quick) sm:px-5 sm:text-body', isActive ? 'font-semibold text-on-primary' : 'text-muted hover:text-ink')}>
          {({ isActive }) => <>{isActive ? <Glide group={group} className="rounded-full bg-primary shadow-[var(--control-shadow)]" /> : null}{i.label}</>}
        </NavLink>
      ))}
    </nav>
  );
}
