import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Activity, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { IconButton } from './button';
import { cx } from './cx';
import { Glide } from './motion';

export interface Pane { id: string; label: string; body: ReactNode }
interface Props {
  /** What all of it is, for whoever listens. */
  label: string;
  /** The name of the first pane, where the panes take turns. */
  first: string;
  main: ReactNode;
  beside: Pane[];
  /** The one to begin with where only one can be seen, if it is not the text. */
  start?: string | undefined;
  /** Asks for one of them from outside. Another number is another time of asking. */
  show?: { id: string; n: number } | undefined;
  /** What the two buttons say that put the second column away and bring it back. */
  words: { close: string; open: (label: string) => string };
}

const KEPT = 'ascend.beside';
const wasClosed = () => { try { return localStorage.getItem(KEPT) === 'closed'; } catch { return false; } };
/** Two columns need this much, in pixels, or neither is a column to read. */
const ROOM = 896;

/**
 * A text and what belongs to it. Where there is room the text has one more thing beside it, which can be put away.
 * Where there is none they take turns, one press apart. What was opened once keeps its state while it is not seen, and
 * what was never opened has cost nothing.
 */
export function Panes({ label, first, main, beside, start, show, words }: Props) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [roomy, setRoomy] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(min-width: 64rem)').matches);
  const [closed, setClosed] = useState(wasClosed);
  const [at, setAt] = useState(start ?? 'main');
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set(start ? [start] : []));
  useEffect(() => {
    if (!frame.current) return;
    const watch = new ResizeObserver(([e]) => setRoomy(e!.contentRect.width >= ROOM));
    watch.observe(frame.current);
    return () => watch.disconnect();
  }, []);
  const two = roomy && beside.length > 0;
  const second = beside.find((p) => p.id === at) ?? beside[0];
  const now = two ? second!.id : beside.some((p) => p.id === at) ? at : 'main';
  const put = (away: boolean) => { setClosed(away); try { if (away) localStorage.setItem(KEPT, 'closed'); else localStorage.removeItem(KEPT); } catch { /* for this visit only */ } };
  const choose = (to: string) => { setAt(to); setOpened((x) => new Set([...x, to])); };
  const [heard, setHeard] = useState(show?.n);
  if (show && show.n !== heard) { setHeard(show.n); choose(show.id); setClosed(false); }
  const tabs = two ? beside : [{ id: 'main', label: first, body: main }, ...beside];
  const walk = (e: KeyboardEvent<HTMLButtonElement>) => {
    const to = { ArrowRight: document.dir === 'rtl' ? -1 : 1, ArrowLeft: document.dir === 'rtl' ? 1 : -1, Home: -99, End: 99 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = tabs.findIndex((x) => x.id === now);
    const next = Math.abs(to) === 99 ? (to > 0 ? tabs.length - 1 : 0) : (i + to + tabs.length) % tabs.length;
    choose(tabs[next]!.id);
    frame.current?.querySelector<HTMLElement>(`#${CSS.escape(`${id}-tab-${tabs[next]!.id}`)}`)?.focus();
  };
  const row = tabs.length > 1 ? (
    <div role="tablist" aria-label={label} className="well flex w-fit max-w-full gap-1 p-1 tiny:flex-wrap">
      {tabs.map((x) => (
        <button key={x.id} id={`${id}-tab-${x.id}`} type="button" role="tab" aria-selected={x.id === now} aria-controls={`${id}-${x.id}`} tabIndex={x.id === now ? 0 : -1} onKeyDown={walk} onClick={() => choose(x.id)}
          className={cx('tap relative isolate rounded-[calc(var(--r-control)-3px)] px-5 text-small tiny:px-3 transition-colors duration-(--motion-quick)', x.id === now ? 'font-semibold text-ink' : 'text-muted hover:text-ink')}>
          {x.id === now ? <Glide group={id} className="clay rounded-[calc(var(--r-control)-3px)]" /> : null}{x.label}
        </button>
      ))}
    </div>
  ) : null;
  const panel = (x: string, name?: string) => (tabs.length > 1 && (x !== 'main' || !two) ? { role: 'tabpanel' as const, id: `${id}-${x}`, 'aria-labelledby': `${id}-tab-${x}` } : name ? { 'aria-label': name, role: 'group' as const } : {});
  return (
    <div ref={frame} className={cx('grid gap-x-(--gap) gap-y-3', two && !closed ? 'grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start' : 'grid-cols-1')}>
      {two ? null : row}
      <div {...panel('main')} hidden={now === 'main' || two ? undefined : true} className="grid min-w-0 gap-3">
        {main}
        {two && closed ? <button type="button" onClick={() => put(false)} className="clay tap ink-room inline-flex w-fit items-center gap-2 rounded-control px-5 text-small font-semibold"><PanelLeftOpen size={18} aria-hidden className="ltr:-scale-x-100" />{words.open(second!.label)}</button> : null}
      </div>
      {beside.length > 0 ? (
        <div hidden={two ? closed || undefined : now === 'main' || undefined} className="grid min-w-0 gap-3">
          {two ? <div className="flex items-center justify-between gap-3">{row ?? <h2 className="px-1 text-small font-semibold text-muted">{second!.label}</h2>}<IconButton label={words.close} onClick={() => put(true)}><PanelLeftClose size={18} aria-hidden className="ltr:-scale-x-100" /></IconButton></div> : null}
          {beside.map((x) => (x.id === now || opened.has(x.id) ? <div key={x.id} {...panel(x.id, x.label)} hidden={x.id === now ? undefined : true} className="min-w-0"><Activity mode={x.id === now && !(two && closed) ? 'visible' : 'hidden'}>{x.body}</Activity></div> : null))}
        </div>
      ) : null}
    </div>
  );
}
