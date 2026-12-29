import { Scissors, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Dispatch, type FocusEvent, type PointerEvent } from 'react';
import { LookScope, useLook } from '@/ade/theme';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { cx } from '@/ui/cx';
import { LINKS, SWITCHES, away, bridgeId, flood, type LinkId, type Port, type SwitchId } from './net';
import { SAY } from './say';
import { LAST, pictureOf, viewOf, type Deed, type Lab } from './state';
import { photograph, REST, shapeOfWindow } from './topic';
import { SIZE, along, draw, from, nearest, planOf, round, socket, type Base, type Shape } from './way';

const baseOf = (name: string) => name.split('-')[0] as Base;

/** The picture that is on the page, and the one it came from. The next one takes its place when it has been read, so nothing flashes. */
function useDrawn(shape: Shape, name: string, night: boolean) {
  const src = photograph(shape, name, night);
  const [drawn, setDrawn] = useState<{ src: string; shape: Shape; base: Base; before?: string }>({ src, shape, base: baseOf(name) });
  useEffect(() => {
    if (drawn.src === src) return;
    let wanted = true;
    const image = new Image();
    image.src = src;
    // One that cannot be fetched is shown all the same: the cables are drawn under it.
    const show = () => { if (wanted) setDrawn((d) => ({ src, shape, base: baseOf(name), ...(d.shape === shape ? { before: d.src } : {}) })); };
    void Promise.resolve(image.decode?.()).then(show, show);
    return () => { wanted = false; };
  }, [src, shape, name, drawn.src]);
  return drawn;
}

/** The other states of the lab are fetched while the first one is being read. A lean device fetches each one when it is needed. */
function useAhead(shape: Shape, night: boolean, off: boolean) {
  useEffect(() => {
    if (off) return;
    const soon = setTimeout(() => {
      for (const root of SWITCHES) for (const state of ['whole', 'open', ...LINKS]) { const image = new Image(); image.fetchPriority = 'low'; image.src = photograph(shape, `${root}-${state}`, night); }
    }, 1800);
    return () => clearTimeout(soon);
  }, [shape, night, off]);
}

/** A tall picture for a tall stage. */
function useShape(ref: { current: HTMLElement | null }): Shape {
  const [shape, setShape] = useState<Shape>(shapeOfWindow);
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(([entry]) => { const { width, height } = entry!.contentRect; if (width > 0) setShape(width > 600 || width > height * 1.25 ? 'wide' : 'tall'); });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref]);
  return shape;
}

const travel = (path: string, more: Record<string, string | number>) => ({ offsetPath: `path("${path}")`, ...more }) as CSSProperties;
/** A message between switches: small, on its corner, and brass. */
const Bpdu = ({ style }: { style: CSSProperties }) => <g className="stp-bpdu" style={style}><rect x={-6.5} y={-6.5} width={13} height={13} rx={1.5} transform="rotate(45)" /></g>;
/** An ordinary frame: a letter in an envelope. */
const Frame = ({ style, className }: { style: CSSProperties; className?: string }) => <g className={cx('stp-frame', className)} style={style}><rect x={-15} y={-10.5} width={30} height={21} rx={3.5} /><path d="M-13-8L0 2.5L13-8" /></g>;

const HOP = 1.15;
/** What is on its way. With stillness asked for, everything stands where it would pass, and each hop has its number. */
function Traffic({ lab, shape, base, still }: { lab: Lab; shape: Shape; base: Base; still: boolean }) {
  const { number } = useI18n();
  const view = viewOf(lab);
  const plan = planOf(shape, base);
  const sent = lab.sent;
  if (!view.root) {
    if (!sent) return null;
    const rings = [false, true].map((back) => round(plan, back));
    return <>{Array.from({ length: Math.min(5, sent.n) }, (_, i) => rings.map((ring, way) => {
      const at = (i * 0.17 + way * 0.04) % 1;
      if (still) { const [x, y] = along(ring, (0.16 + at) % 1); return <Frame key={`${i}-${way}`} style={{ transform: `translate(${x}px, ${y}px)` }} />; }
      return <Frame key={`${i}-${way}`} className="stp-round" style={travel(draw(ring), { animationDelay: `${-at * 5}s` })} />;
    }))}</>;
  }
  return (
    <>
      {lab.stage === 0 ? null : LINKS.map((link) => {
        const way = away(view, link);
        if (!way) return null;
        const line = from(plan, link, way[0]);
        return [0, 1].map((i) => {
          if (still) { const [x, y] = along(line, 0.34 + i * 0.3); return <Bpdu key={`${link}${i}`} style={{ transform: `translate(${x}px, ${y}px)` }} />; }
          return <Bpdu key={`${link}${i}`} style={travel(draw(line), { animationDelay: `${-i * 1.6}s` })} />;
        });
      })}
      {sent ? flood(view, sent.from).map((hop) => {
        const line = from(plan, hop.link, hop.from);
        const key = `${sent.n}-${hop.link}-${hop.from}`;
        if (still) { const [x, y] = along(line, 0.5); return <g key={key} style={{ transform: `translate(${x}px, ${y}px)` }}><Frame style={{}} /><circle cx={17} cy={-13} r={10} className="stp-count" /><text x={17} y={-8.5} textAnchor="middle" fontSize={13} className="stp-count-text">{number(hop.at + 1)}</text></g>; }
        return <Frame key={key} className={hop.kept ? 'stp-hop' : 'stp-hop stp-lost'} style={travel(draw(line), { animationDelay: `${hop.at * HOP}s`, animationDuration: `${HOP}s` })} />;
      }) : null}
    </>
  );
}

const spot = (shape: Shape, [x, y]: readonly number[]): CSSProperties => ({ left: `${((x! / SIZE[shape][0]) * 100).toFixed(2)}%`, top: `${((y! / SIZE[shape][1]) * 100).toFixed(2)}%` });

/** The port that has stopped: a cross on its cable, and the word outside the ring. Where the window ends before the word does, the word stands inside. */
function Stopped({ side, style, hit }: { side: 'before' | 'after'; style: CSSProperties; hit: number | undefined }) {
  const say = useWords(SAY);
  const box = useRef<HTMLSpanElement>(null);
  const [inside, setInside] = useState(false);
  useLayoutEffect(() => {
    const [all, sign, stage] = [box.current!, box.current!.firstElementChild!, box.current!.closest('.stp-stage')!].map((e) => e.getBoundingClientRect());
    const word = all!.width - sign!.width;
    setInside(side === 'before' ? sign!.left - word < stage!.left + 2 : sign!.right + word > stage!.right - 2);
    // It stands elsewhere, or in another language: then it is measured again.
  }, [side, style.left, style.top, say]);
  return <span ref={box} className="stp-stop" data-side={inside ? (side === 'before' ? 'after' : 'before') : side} data-inside={inside || undefined} style={style} data-hit={hit}><span className="stp-sign"><X size={16} strokeWidth={3} aria-hidden /></span><span>{say('stopped')}</span></span>;
}

/** From the middle of a cable outwards. */
const SHARES = [0.5, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68, 0.26, 0.74, 0.2, 0.8, 0.14, 0.86] as const;
/** The word on a cut cable. It stands as near to the middle as it can without lying on another word, whatever the window, the language and the size of the letters. */
function Cut({ line, shape }: { line: [number, number][]; shape: Shape }) {
  const say = useWords(SAY);
  const box = useRef<HTMLSpanElement>(null);
  const [share, setShare] = useState<number>(SHARES[0]);
  useLayoutEffect(() => {
    const look = () => {
      const [me, set] = [box.current!, box.current!.closest('.stp-set')!];
      const [mine, all, seen] = [me, set, set.closest('.stp-stage')!].map((e) => e.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
      const words = [...set.querySelectorAll('.stp-port, .stp-sign, .stp-stop > :last-child, .stp-name > *')].map((e) => e.getBoundingClientRect());
      // The bar of the lesson lies on the top of the scene, and the edge of the sheet on its foot: room.css.
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const [top, foot] = [seen.top + 4 * rem, seen.bottom - 1.25 * rem];
      setShare(SHARES.find((at) => {
        const [x, y] = along(line, at);
        const [left, up] = [all.left + (x / SIZE[shape][0]) * all.width - mine.width / 2, all.top + (y / SIZE[shape][1]) * all.height - mine.height / 2];
        const [right, down] = [left + mine.width, up + mine.height];
        return left > seen.left && right < seen.right && up > top && down < foot && words.every((w) => right + 2 <= w.left || left - 2 >= w.right || down + 1 <= w.top || up - 1 >= w.bottom);
      }) ?? SHARES[0]);
    };
    look();
    // The word of the port that has stopped may turn to its other side in the same moment.
    const again = requestAnimationFrame(look);
    return () => cancelAnimationFrame(again);
  });
  return <span ref={box} className="stp-cut" style={spot(shape, along(line, share))}><Scissors size={15} aria-hidden />{say('cut')}</span>;
}

/** What a port does, beside its socket. The one that has stopped has a sign of its own on its cable. */
function PortSign({ port, lab, shape, base }: { port: Port; lab: Lab; shape: Shape; base: Base }) {
  const say = useWords(SAY);
  const plan = planOf(shape, base);
  const key = socket(port.at, port.link);
  const side = key === '2' ? 'before' : 'after';
  if (port.role === 'blocked') {
    if (lab.stage < LAST) return null;
    const line = from(plan, port.link, port.at);
    return <Stopped key={lab.sent?.n} side={side} style={{ ...spot(shape, along(line, shape === 'wide' ? 0.1 : 0.12)), '--after': `${HOP * 1.9}s` } as CSSProperties} hit={lab.sent?.n} />;
  }
  if (lab.stage === 0 || (port.role === 'designated' && (lab.topic !== 'ports' || lab.stage < LAST))) return null;
  const [x, y] = plan.switches[port.at][key] as [number, number];
  return <span className="stp-port" data-side={side} style={spot(shape, [x, y + (shape === 'wide' ? 26 : 17)])}>{shape === 'wide' ? say(`rolePort.${port.role}`) : port.role === 'root' ? 'RP' : 'DP'}</span>;
}

/** The sheet slides over the scene as the page is read. What the keyboard reaches on the scene brings the scene back. */
const comeBack = (e: FocusEvent) => { if (window.scrollY > 0 && e.target.matches(':focus-visible')) window.scrollTo({ top: 0 }); };

/**
 * The scene of the lab: photographs of the network in each state it can be in, with everything that moves or can be
 * touched laid on top of them. Nothing is decided here. While a question of the lesson is open the lab rests.
 */
export function Scene({ lab, act, resting }: { lab: Lab; act: Dispatch<Deed>; resting: boolean }) {
  const { still, resolvedMode, lean } = useLook();
  const say = useWords(SAY);
  const box = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const [near, setNear] = useState<LinkId | null>(null);
  const night = resolvedMode === 'dark';
  const shape = useShape(box);
  const drawn = useDrawn(shape, resting ? REST : pictureOf(lab), night);
  useAhead(shape, night, lean || resting);
  const view = viewOf(lab);
  const asked = lab.next ?? lab.net;
  const [w, h] = SIZE[drawn.shape];
  const plan = planOf(drawn.shape, drawn.base);
  const hold = !resting && lab.net.on;
  const at = (e: PointerEvent<SVGSVGElement>): LinkId | null => {
    const r = e.currentTarget.getBoundingClientRect();
    // As wide as a thumb, whatever the picture has been scaled to.
    return hold ? nearest(plan, [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h], (24 / r.width) * w) : null;
  };
  const cable = (link: LinkId) => from(plan, link, link.slice(0, 3) as SwitchId);
  const cutting = lab.next && lab.next.cut !== lab.net.cut ? (lab.next.cut ?? null) : lab.net.cut;
  return (
    <div ref={box} className="stp-stage" data-photograph data-resting={resting || undefined} onFocus={comeBack}>
      {/* What is written on the photograph takes its inks from the room that was photographed, and not from a look made of glass. */}
      <LookScope theme="sage-whiskers" style="botanical" className="stp-light"><div className="stp-set" data-shape={drawn.shape} style={{ '--w': w, '--h': h } as CSSProperties}>
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden className="stp-under">{LINKS.map((l) => <path key={l} d={draw(from(plan, l, l.slice(0, 3) as SwitchId))} />)}{SWITCHES.map((s) => { const { left, right, back } = plan.switches[s]; return <rect key={s} x={left[0]} y={back[1]} width={right[0]! - left[0]!} height={left[1]! - back[1]! + 12} rx={8} />; })}</svg>
        {drawn.before ? <img key={drawn.before} src={drawn.before} alt="" draggable={false} className="stp-picture" /> : null}
        <img key={drawn.src} src={drawn.src} alt="" draggable={false} fetchPriority="high" className={cx('stp-picture', drawn.before && 'stp-in')} />
        {resting ? null : (
          <>
            <svg viewBox={`0 0 ${w} ${h}`} className="stp-cables" data-near={near ?? undefined}
              onPointerMove={(e) => { if (e.pointerType === 'mouse') setNear(at(e)); }} onPointerLeave={() => setNear(null)}
              onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
              onPointerUp={(e) => { const began = down.current; down.current = null; const link = began && Math.hypot(e.clientX - began.x, e.clientY - began.y) < 12 ? at(e) : null; if (link) act({ do: 'cut', link }); }}>
              {hold ? LINKS.map((link) => (
                <path key={link} d={draw(from(plan, link, link.slice(0, 3) as SwitchId))} role="button" tabIndex={0} aria-label={say(asked.cut === link ? 'cableCut' : 'cable', { link })} aria-pressed={asked.cut === link} data-near={near === link || undefined}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act({ do: 'cut', link }); } }} />
              )) : null}
            </svg>
            <svg viewBox={`0 0 ${w} ${h}`} aria-hidden className="stp-traffic"><Traffic lab={lab} shape={drawn.shape} base={drawn.base} still={still} /></svg>
            <div aria-hidden>
              {view.root ? view.ports.map((p) => <PortSign key={`${p.at}${p.link}`} port={p} lab={lab} shape={drawn.shape} base={drawn.base} />) : null}
              {cutting ? <Cut key={cutting} line={cable(cutting)} shape={drawn.shape} /> : null}
            </div>
            {SWITCHES.map((id) => {
              const { left, right, back } = plan.switches[id];
              const top = back[1]! - (drawn.shape === 'wide' ? 58 : 2);
              const style = { ...spot(drawn.shape, [left[0]!, top]), width: `${(((right[0]! - left[0]!) / w) * 100).toFixed(2)}%`, height: `${(((left[1]! + 14 - top) / h) * 100).toFixed(2)}%` };
              return (
                <button key={id} type="button" aria-pressed={lab.chosen === id} className="stp-switch" style={style} onClick={() => act({ do: 'choose', id })}>
                  <span className="stp-name"><strong>{id}</strong>{view.root === id ? <span className="stp-root">{say('root')}</span> : null}<code dir="ltr">{bridgeId(asked, id)}</code></span>
                </button>
              );
            })}
          </>
        )}
      </div></LookScope>
    </div>
  );
}
