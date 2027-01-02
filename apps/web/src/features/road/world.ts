import { media } from '@/ui/media';
import type { Station } from './state';

/** The places that are drawn (art/worlds). The first is the night of Switching, and it stands for every subject that has none of its own. */
export type WorldId = 'switching' | 'market' | 'canopy' | 'harbour' | 'space' | 'robots' | 'hive';
/** Which place belongs to which subject of ASCEND, by the short name that the subject has for good. */
const OF: Record<string, WorldId> = { kab: 'market', linux: 'canopy', 'advanced-databases': 'harbour', wan: 'space', 'applied-labs': 'robots', 'office-apps': 'hive' };
export const worldOf = (starter: string | null | undefined): WorldId => OF[starter ?? ''] ?? 'switching';
export const isWorld = (id: string | null): id is WorldId => id === 'switching' || Object.values<string | null>(OF).includes(id);

type Side = 'l' | 'r';
export type Look = 'pink' | 'cyan' | 'gold' | 'mint' | 'done' | 'dim' | 'here' | 'off';
/** A piece is drawn in a frame of these points, with the middle of its stand at x and y. */
interface Frame { w: number; h: number; x: number; y: number }
/** The exam at the end: its frame, and what it covers up to there, from its foot: half its width, from, to. */
export interface End extends Frame { parts: readonly (readonly [number, number, number])[]; /** From there to its name, on a phone and on a computer. */ name: readonly [dx: number, dy: number, wideX: number, wideY: number]; /** How large it is seen with no lesson left, with one, and with more. */ near: readonly [number, number, number] }
export interface World {
  id: WorldId;
  file: (name: string) => string;
  frame: Frame;
  end: End;
  /** The light round a stand on the left. On the right it is the same one turned round, where it is not drawn apart. */
  rings: { l: string; r?: string; outer?: string; third?: string };
  /** What lies beside a station and lights up with it. */
  around: readonly string[];
  /** Its ground goes up to the top of the page. Without this there is a horizon, and a sky over it that the app draws. */
  full: boolean;
}

const at = (id: WorldId) => (name: string) => media(`/worlds/${id}/${name}.${id === 'switching' ? 'webp' : 'avif'}`);
const box = (x: number, y: number, u: number, v: number, a: number, b: number) => `M${x + a} ${v}H${u - a}A${a} ${b} 0 0 0 ${u} ${v - b}V${y + b}A${a} ${b} 0 0 0 ${u - a} ${y}H${x + a}A${a} ${b} 0 0 0 ${x} ${y + b}V${v - b}A${a} ${b} 0 0 0 ${x + a} ${v}Z`;
/** The line of each stand as art/worlds/ready.py prints it: it begins at the front, so a third of it is the front. */
const STANDS: Record<Exclude<WorldId, 'switching'>, string> = {
  market: box(28.8, 112.5, 179.2, 189.2, 14.3, 9.2),
  canopy: 'M28.2 173L37.2 181.8L42.3 185.5L53.7 191.3L67.1 194.9L82.4 196L99.7 194.7L119.3 190.7L141.4 183.7L153.7 178.7L168.4 170.7L170.5 158.4L170 149L166.7 133.4L161 120.7L153 110.7L137.1 100.3L124.1 96.4L109.3 94.6L93 94.7L75.2 96.5L46.5 101.7L15.5 109.7L3.5 114.3L6.2 130.7L11.3 144.3L20.6 162.5Z',
  harbour: box(27, 104.8, 181, 187.4, 24.5, 15.7),
  space: 'M42.4 174.1A78.8 59.6 8.1 0 0 165.6 109.9A78.8 59.6 8.1 0 0 42.4 174.1Z',
  robots: box(25.4, 103.4, 182.6, 191.5, 19.2, 12.3),
  hive: 'M29.5 173L104 200.7L178.5 173V117.8L104 90.1L29.5 117.8Z',
};

const MOON: End = { w: 140, h: 160, x: 70, y: 122, parts: [[20, -109, -100], [38, -100, -88], [53, -88, -24], [50, -24, 18], [32, 18, 31]], name: [70, -36, 81, -60], near: [1, 0.74, 0.52] };
const GOAL: End = { w: 220, h: 196, x: 110, y: 150, parts: [[40, -128, -104], [66, -104, -60], [84, -60, 26], [56, 26, 40]], name: [92, -52, 100, -70], near: [1, 0.86, 0.76] };

const night = at('switching');
const switching: World = {
  id: 'switching', file: night, full: false, frame: { w: 176, h: 190, x: 88, y: 126 }, end: MOON, around: [night('around-a'), night('around-b')],
  // The light on the track, only where the station does not stand before it.
  rings: { l: 'M50.8 95.9A50 32.14 0 1 0 121.8 93.7', r: 'M53.9 93.9A50 32.14 0 1 0 125.4 96.1', outer: 'M49.9 85.2A71 45.64 0 1 0 126.1 85.2', third: 'M57.2 142.7A50 32.14 0 0 0 119.5 142.4' },
};
export const worldNamed = (id: WorldId): World => (id === 'switching' ? switching : { id, file: at(id), full: true, frame: { w: 208, h: 216, x: 104, y: 150 }, end: GOAL, around: [], rings: { l: STANDS[id] } });

/** One that is understood has the colours of its place. By night they take turns on each side, and elsewhere each side has its own. */
export function lookOf({ id }: Pick<World, 'id'>, { state }: Station, side: Side, j: number): Look {
  if (state === 'here') return 'here';
  if (state === 'not-yet') return 'off';
  if (state !== 'understood') return 'dim';
  if (id !== 'switching') return 'done';
  return side === 'l' ? (j % 2 ? 'gold' : 'pink') : j % 2 ? 'mint' : 'cyan';
}
/** Where one that fades has no picture of its own, it is the one that was understood, with less colour: road.css. */
export const pieceOf = ({ id, file }: Pick<World, 'id' | 'file'>, look: Look, side: Side) => file(`${look === 'dim' && id !== 'switching' ? 'done' : look}-${side}`);
