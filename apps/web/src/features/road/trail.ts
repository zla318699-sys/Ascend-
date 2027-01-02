import type { Way } from './way';
import type { WorldId } from './world';

/*
 * What the road of each place is made of: stones, planks, cells, a branch, a signal, a cable of four wires. It runs along
 * the line that way.ts has laid, whatever that is, and everything on it lies flat on the ground as the camera sees it.
 */
type Point = readonly [number, number];
export type Layer = [as: string, d: string];
/** How much shorter the ground is seen from above than from the side: art/worlds looks down at 40 degrees. */
const FLAT = 0.643;
/** Points of the drawing to a unit of what is laid. */
const UNIT = 50;
interface Foot { x: number; y: number; /** On the ground, in radians. */ turn: number; lit: boolean }

const round = (v: number) => Math.round(v * 10) / 10;
const path = (points: Point[], end = '') => (points.length ? `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}${end}` : '');

/** Places along the line, each as far from the one before on the ground. */
export function steps({ line, litTo, scale }: Pick<Way, 'line' | 'litTo' | 'scale'>, gap: number): Foot[] {
  const found: Foot[] = [];
  let since = gap * 0.5;
  line.forEach(([a, b, c, d], i) => {
    let [x, y] = a;
    for (let j = 1; j <= 48; j += 1) {
      const t = j / 48, s = 1 - t;
      const u = s * s * s * a[0] + 3 * s * s * t * b[0] + 3 * s * t * t * c[0] + t * t * t * d[0], v = s * s * s * a[1] + 3 * s * s * t * b[1] + 3 * s * t * t * c[1] + t * t * t * d[1];
      const dx = u - x, dy = (v - y) / FLAT, far = Math.hypot(dx, dy) / (UNIT * scale);
      since += far;
      for (; since >= gap; since -= gap) { const back = (since - gap) / far; found.push({ x: u - (u - x) * back, y: v - (v - y) * back, turn: Math.atan2(dy, dx), lit: i < litTo }); }
      [x, y] = [u, v];
    }
  });
  return found;
}

/** A flat shape on the ground at a place of the road, turned with it or not. */
const laid = ({ x, y, turn }: Foot, shape: Point[], scale: number, turned = true): string => {
  const [c, s] = turned ? [Math.cos(turn), Math.sin(turn)] : [1, 0], k = UNIT * scale;
  return path(shape.map(([p, q]) => [x + (p * c - q * s) * k, y + (p * s + q * c) * k * FLAT]), 'Z');
};
const slab = (along: number, across: number, cut: number): Point[] => [[along, across - cut], [along - cut, across], [cut - along, across], [-along, across - cut], [-along, cut - across], [cut - along, -across], [along - cut, -across], [along, cut - across]];
const cell = (r: number): Point[] => Array.from({ length: 6 }, (_, i) => [r * Math.cos(Math.PI * (i / 3 + 1 / 6)), r * Math.sin(Math.PI * (i / 3 + 1 / 6))]);
const LEAF: Point[] = [[0, 0], [0.16, 0.2], [0.42, 0.26], [0.7, 0.16], [0.95, 0], [0.7, -0.16], [0.42, -0.26], [0.16, -0.2]];

/** What lies apart, one after the other: how far, its shape, a mark in its middle, and whether it turns with the road. */
const LAID: Partial<Record<WorldId, { gap: number; shape: Point[]; mark?: Point[]; turned: boolean }>> = {
  market: { gap: 0.66, shape: slab(0.2, 0.44, 0.1), turned: true },
  harbour: { gap: 0.35, shape: slab(0.105, 0.44, 0.02), turned: true },
  hive: { gap: 0.74, shape: cell(0.34), mark: cell(0.2), turned: false },
};

/** Beneath everything first. `-on` is the part that the learner has gone. */
export function trailOf(id: WorldId, way: Way): Layer[] {
  const { lit, dark, scale, stations, moon } = way;
  const of = LAID[id];
  if (of) {
    // None lies under a station: the edge of it would look out.
    const clear = ({ x, y }: Foot) => stations.every((s) => Math.hypot(x - s.x, (y - s.y) / FLAT) > 74 * s.scale) && Math.hypot(x - moon.x, (y - moon.y) / FLAT) > 92 * moon.scale;
    const feet = steps(way, of.gap).filter(clear);
    return ([['', false], ['-on', true]] as const).flatMap(([on, is]): Layer[] => {
      const here = feet.filter((f) => f.lit === is), all = here.map((f) => laid(f, of.shape, scale, of.turned)).join('');
      return all ? [[`side${on}`, all], [`top${on}`, all], ...(of.mark ? [[`mark${on}`, here.map((f) => laid(f, of.mark!, scale, false)).join('')] as Layer] : [])] : [];
    });
  }
  const whole = [dark, lit].filter(Boolean), as = (name: string) => whole.map((d): Layer => [name, d]);
  if (id === 'canopy') {
    const leaves = steps(way, 1.15).map((f, i) => { const side = i % 2 ? 1 : -1; return laid({ ...f, turn: f.turn + side * 1.1 }, LEAF, scale * 1.15); });
    return [...as('twig-shadow'), ['leaf', leaves.filter((_, i) => i % 3).join('')], ['leaf-pale', leaves.filter((_, i) => i % 3 === 0).join('')], ...as('twig'), ...as('twig-lit'), ...(lit ? [['lamps', lit] as Layer] : [])];
  }
  if (id === 'robots') {
    // Four wires beside each other, each with its own colour as far as somebody has come.
    const feet = steps(way, 0.16);
    const wire = (j: number, on: boolean) => path(feet.filter((f, i) => f.lit === on || (!on && feet[i + 1]?.lit === false)).map(({ x, y, turn }) => [x - Math.sin(turn) * (j - 1.5) * 0.14 * UNIT * scale, y + Math.cos(turn) * (j - 1.5) * 0.14 * UNIT * scale * FLAT]));
    return [...as('flat'), ...[0, 1, 2, 3].flatMap((j): Layer[] => [[`wire-${j % 2}`, wire(j, false)], [`wire-${j}-on`, wire(j, true)]]).filter(([, d]) => d)];
  }
  return id === 'space' ? [...(dark ? [['signal', dark] as Layer] : []), ...(lit ? [['signal-glow', lit] as Layer, ['signal-on', lit] as Layer] : [])] : [];
}
