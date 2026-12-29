import type { CSSProperties, ReactNode } from 'react';
import { Sign } from './signs';
import type { State } from './state';
import type { Place } from './way';
import { FRAME, RINGS, pieceOf, type Look } from './world';

const px = (v: number) => `${Math.round(v * 10) / 10}px`;
export const placed = (p: Place, most: number) => ({ '--x': px(p.x), '--y': px(p.y), '--dx': px(p.dx), '--dy': px(p.dy), '--z': p.scale, '--most': px(most) }) as CSSProperties;

const Ring = ({ d, of, fresh }: { d: string; of: 'track' | 'round' | 'third'; fresh?: boolean }) => (
  <g className={`road-ring road-ring-${of}`} data-fresh={fresh || undefined}><path d={d} pathLength={1} /><path d={d} pathLength={1} className="shine" /></g>
);

/** A switch under a mushroom. How much light it has shows what is remembered: all around, a third, two rings, or none. */
export function Body({ look, side, state, fresh }: { look: Look; side: 'l' | 'r'; state: State; fresh: boolean }) {
  return (
    <span aria-hidden className="road-body">
      <span className="road-piece">
        <img src={pieceOf(look, side)} alt="" width={FRAME.w} height={FRAME.h} data-fresh={fresh || undefined} />
        <svg viewBox={`0 0 ${FRAME.w} ${FRAME.h}`}>
          {state === 'here' ? <Ring d={RINGS.outer} of="round" /> : null}
          {state === 'here' || state === 'understood' ? <Ring d={RINGS[side]} of="track" fresh={fresh} /> : null}
          {state === 'fading' || state === 'parked' ? <Ring d={RINGS.third} of="third" /> : null}
        </svg>
      </span>
      <span className="road-hit" />
    </span>
  );
}

/** A name beside its station: the sign, the name, and a word under it for the one that matters now. */
export const Plate = ({ of, name, under, more }: { of: State | 'exam'; name: string; under?: string | undefined; more?: ReactNode }) => (
  <span className="road-plate" data-measure>
    <Sign of={of} />
    <span className="grid min-w-0"><bdi className="road-title">{name}</bdi>{under ? <span className="road-under">{under}</span> : null}{more}</span>
  </span>
);
