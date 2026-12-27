/** Places on the pictures. They come from the scene itself (places.ts, written by art/scenes), so what moves on a cable is on the cable. */
import { LINKS, ends, type LinkId, type SwitchId } from './net';
import { PLACES } from './places';

export type Shape = 'wide' | 'tall';
export type Base = SwitchId | 'none';
type Spot = [number, number];
interface Body { back: number[]; top: number[]; left: number[]; right: number[]; foot: number[]; '2': number[]; '5': number[] }
export interface Plan { links: Record<LinkId, number[]>; switches: Record<SwitchId, Body> }

export const SIZE: Record<Shape, Spot> = { wide: [1440, 900], tall: [390, 600] };
export const planOf = (shape: Shape, base: Base): Plan => PLACES[shape][base];
/** Which of the eight sockets of a switch holds a cable. */
export const socket = (at: SwitchId, link: LinkId): '2' | '5' => (link === 'SW1-SW2' ? (at === 'SW1' ? '5' : '2') : link === 'SW1-SW3' ? (at === 'SW1' ? '2' : '5') : at === 'SW2' ? '5' : '2');

export const spots = (flat: number[]): Spot[] => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2]!, flat[i * 2 + 1]!]);
/** A cable from one of its ends to the other, whichever way it was drawn. */
export const from = (plan: Plan, link: LinkId, at: SwitchId): Spot[] => (ends(link)[0] === at ? spots(plan.links[link]) : spots(plan.links[link]).reverse());
export const draw = (line: Spot[]) => `M${line.map(([x, y]) => `${x} ${y}`).join('L')}`;

const far = ([ax, ay]: Spot, [bx, by]: Spot) => Math.hypot(bx - ax, by - ay);
/** The spot that lies this share of the way along. */
export function along(line: Spot[], share: number): Spot {
  const steps = line.slice(1).map((p, i) => far(line[i]!, p));
  let left = share * steps.reduce((a, b) => a + b, 0);
  for (const [i, step] of steps.entries()) {
    if (left <= step) { const t = step > 0 ? left / step : 0; const [a, b] = [line[i]!, line[i + 1]!]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    left -= step;
  }
  return line.at(-1)!;
}

const toSegment = ([x, y]: Spot, [ax, ay]: Spot, [bx, by]: Spot) => {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
/** The cable that a finger meant: the nearest one, if any is near enough. Two of them lie side by side, so none may cover another. */
export function nearest(plan: Plan, at: Spot, reach: number): LinkId | null {
  const all = LINKS.map((link) => { const line = spots(plan.links[link]); return { link, away: Math.min(...line.slice(1).map((p, i) => toSegment(at, line[i]!, p))) }; });
  const best = all.reduce((a, b) => (b.away < a.away ? b : a));
  return best.away <= reach ? best.link : null;
}

/** Once round the ring, through all three switches. What goes round goes this way or the other. */
export const round = (plan: Plan, back: boolean): Spot[] => {
  const ring = [...from(plan, 'SW1-SW2', 'SW1'), ...from(plan, 'SW2-SW3', 'SW2'), ...from(plan, 'SW1-SW3', 'SW3')];
  return back ? ring.reverse() : ring;
};
