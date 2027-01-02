import type { CSSProperties, ReactNode } from 'react';
import { Sign } from './signs';
import type { State } from './state';
import type { Place } from './way';
import { pieceOf, type Look, type World } from './world';

const px = (v: number) => `${Math.round(v * 10) / 10}px`;
export const placed = (p: Place, most: number) => ({ '--x': px(p.x), '--y': px(p.y), '--dx': px(p.dx), '--dy': px(p.dy), '--z': p.scale, '--most': px(most) }) as CSSProperties;

const Ring = ({ d, of, fresh }: { d: string; of: 'track' | 'round' | 'third' | 'part'; fresh?: boolean }) => (
  <g className={`road-ring road-ring-${of}`} data-fresh={fresh || undefined}><path d={d} pathLength={1} className="edge" /><path d={d} pathLength={1} /><path d={d} pathLength={1} className="shine" /></g>
);

/** What stands on a stand. How much light it has shows what is remembered: all around, a third, or none. The light of the one to stand at is pale. */
export function Body({ world, look, side, state, fresh }: { world: World; look: Look; side: 'l' | 'r'; state: State; fresh: boolean }) {
  const { frame: { w, h, x, y }, rings } = world;
  const fades = state === 'fading' || state === 'parked';
  const light = (
    <svg viewBox={`0 0 ${w} ${h}`}>
      <g transform={side === 'r' && !rings.r ? `matrix(-1 0 0 1 ${w} 0)` : undefined}>
        {state === 'here' ? <Ring d={rings.outer ?? rings.l} of="round" fresh={fresh && !rings.outer} /> : null}
        {(state === 'here' && rings.outer) || state === 'understood' ? <Ring d={rings[side] ?? rings.l} of="track" fresh={fresh} /> : null}
        {fades ? <Ring d={rings.third ?? rings.l} of={rings.third ? 'third' : 'part'} /> : null}
      </g>
    </svg>
  );
  return (
    <span aria-hidden className="road-body" style={{ '--fw': w, '--fh': h, '--fx': x, '--fy': y } as CSSProperties}>
      <span className="road-piece">
        {/* Where the whole line is known, what stands there hides the far side of it by itself. */}
        {world.full ? light : null}
        <img src={pieceOf(world, look, side)} alt="" width={w} height={h} data-fresh={fresh || undefined} data-fades={(world.full && fades) || undefined} />
        {world.full ? null : light}
      </span>
      <span className="road-hit" />
    </span>
  );
}

/** A name beside its station: the sign, the name, and a word under it for the one that matters now. */
export const Plate = ({ of, name, under, more }: { of: State | 'exam' | 'goal'; name: string; under?: string | undefined; more?: ReactNode }) => (
  <span className="road-plate" data-measure>
    <Sign of={of} />
    <span className="grid min-w-0"><bdi className="road-title">{name}</bdi>{under ? <span className="road-under">{under}</span> : null}{more}</span>
  </span>
);
