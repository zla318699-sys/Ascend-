/*
 * Where everything on the road stands, for a lesson of any length and a window of any size. It is counted in pixels, from
 * the top of the page and from the side at which a line ends: the left in Arabic. In English the style sheet mirrors all of it.
 *
 * The owner approved the places of four stations on a phone of 390 by 844 and on a computer of 1440 by 900. These functions
 * give those again, and for everything else the same road: from the bottom to the top, right and left, to the exam at the
 * horizon. A name never covers a station. Where there is not enough room for that, the page is longer than the window.
 */
import type { End } from './world';

export interface Size { w: number; h: number }
export interface Room {
  /** The world without the navigation beside it, and the window's height. */
  width: number;
  height: number;
  /** Where the title ends, and all that stands under it. */
  title: number;
  head: number;
  /** What floats over the lower end of the window. */
  foot: number;
  /** The names of the stations from the first on, and that of the exam, as they are written. */
  names: Size[];
  exam: Size;
  /** The station at which the learner stands, or -1. */
  current: number;
  /** How large the exam is seen, up to 1. */
  moon: number;
  /** What the exam is drawn as, and whether the ground goes up to the top of the page: world.ts. */
  end: End;
  full?: boolean;
  /** All lessons are finished: the light goes on to the exam. */
  open?: boolean;
  /** On a computer the head and the card stand beside the road: how wide, with the room around them, and where they end. */
  beside?: { width: number; bottom: number };
}
type Side = 'l' | 'r';
export interface Place {
  /** The middle of its stand. */
  x: number;
  y: number;
  side: Side;
  scale: number;
  now: boolean;
  /** What stands there is higher, and its stand wider: where the ground goes up to the top of the page. */
  tall: boolean;
  /** From there to the near edge of its name, and to the middle of it. The name stands at the side that is free. */
  dx: number;
  dy: number;
}
export interface Way {
  height: number;
  stations: Place[];
  moon: Place;
  /** The track with light, as far as where someone stands, and the rest of it. */
  lit: string;
  dark: string;
  /** The same line piece by piece, and how many of them have light: trail.ts lays on it what a road is made of. */
  line: ReturnType<typeof track>;
  litTo: number;
  packets: { x: number; y: number; turn: number }[];
  /** The most that each name may take before it goes on in a second line. */
  most: number[];
  /** The first station stands under the column beside the road. */
  under: boolean;
  /** How large everything is drawn: 1 on a phone of 390. */
  scale: number;
  picture: { name: 'phone' | 'computer'; left: number; top: number; width: number; height: number };
  sky: number;
}
interface Box { left: number; right: number; top: number; bottom: number }

const EDGE = 8;
/** A tablet has the bar of a phone and the picture of a computer. */
const TABLET = 600;
/** What a station covers, from its cap to its stand: half its width, from, to. Then the ring around the one with the learner, and the exam. */
const BODY = [[21, -94, -86], [33, -86, -76], [45, -76, -40], [39, -40, -14], [58, -14, 16], [44, 16, 28], [26, 28, 35]] as const;
const TALL = [[22, -108, -92], [42, -92, -58], [50, -58, -18], [70, -18, 24], [48, 24, 38]] as const;
const RING = [[22, -51, 47], [44, -42, 38], [62, -30, 26], [75, -14, 10]] as const;
const PIECE = 0.88, PIECE_NOW = 1.06;

const within = (least: number, value: number, most: number) => Math.min(most, Math.max(least, value));
const sum = (all: number[]) => all.reduce((a, b) => a + b, 0);
const around = (x: number, y: number, scale: number, parts: readonly (readonly [number, number, number])[]): Box[] =>
  parts.map(([half, top, bottom]) => ({ left: x - half * scale, right: x + half * scale, top: y + top * scale, bottom: y + bottom * scale }));
export const bodyOf = ({ x, y, scale, now, tall }: Place): Box[] => around(x, y, scale, tall ? TALL : now ? [...BODY, ...RING] : BODY);
export const nameOf = ({ x, y, side, dx, dy }: Place, { w, h }: Size): Box => {
  const left = side === 'l' ? x + dx : x - dx - w;
  return { left, right: left + w, top: y + dy - h / 2, bottom: y + dy + h / 2 };
};
/** How far down the station reaches at which the learner stands: its stand, the light round that, and its name. */
export const footOf = (place: Place, name: Size): number => Math.max(nameOf(place, name).bottom, ...bodyOf(place).map((b) => b.bottom), place.tall ? place.y + 56 * place.scale : 0);

/** How far apart two neighbours must stand, so that what belongs to the lower one keeps free of the upper one. */
const apart = (below: { body: Box[]; name: Box }, above: { body: Box[]; name: Box }) => {
  const clear = (a: Box[], b: Box[], by: number) => a.flatMap((p) => b.map((q) => (p.left < q.right && q.left < p.right ? q.bottom - p.top + by : 0)));
  // Its cap is round, so a name may touch the corner of the box around it.
  return Math.max(0, ...clear([below.name], above.body, -3), ...clear(below.body, [above.name], -3), ...clear([below.name], [above.name], EDGE));
};

interface Ground { places: Omit<Place, 'y'>[]; moon: Omit<Place, 'y'>; /** Up to where a name at each station may reach. */ edge: (i: number) => [number, number]; scale: number; under: boolean }
const farOff = ({ moon, full }: Room) => (full ? 0 : (1 - moon) / 0.48);
/** From the side: right and left in turn. The last station always stands across from the exam. */
function across(room: Room, under: boolean): Ground {
  const { width, names, current, beside } = room;
  const n = names.length;
  const free = beside ? width - beside.width : width;
  const wide = Boolean(beside) && free >= TABLET;
  const column = wide ? free : Math.min(free, 560);
  const from = (free - column) / 2;
  const k = column / 390;
  const scale = wide ? 1.235 * within(0.75, Math.min(width / 1208, room.height / 900), 1.25) : within(0.82, k, 1.25);
  const places = names.map((_, i) => {
    const j = n - 1 - i;
    const now = i === current;
    const side: Side = j % 2 ? 'l' : 'r';
    const x = under && i === 0 ? width - 278 * within(0.8, width / 1208, 1.25) : wide ? free * [0.7426, 0.46, 0.792, 0.4][j % 4]! : from + k * (j === 0 && now ? 288 : [268, 118, 294, 98][j % 4]!);
    return { x, side, now, tall: Boolean(room.full), scale: scale * (now ? PIECE_NOW : PIECE), dx: scale * (side === 'l' ? (now ? 82 : wide ? 58 : 68) : now ? 78 : 54), dy: scale * (side === 'l' ? -12 : -26) * (wide ? 0.85 : 1) };
  });
  // One that is still far away is smaller, and stands a little further off. On a ground without a horizon nothing is far.
  const off = farOff(room);
  const [dx, dy, wideX, wideY] = room.end.name, size = room.full ? room.moon : 1;
  const moon = { x: (wide ? free * 0.3094 : from + 96 * k) + 16 * off * scale, side: 'l' as const, now: false, tall: false, scale: scale * room.moon * (wide ? 1.093 : 1), dx: scale * ((wide ? wideX : dx) * size - 16 * off), dy: scale * ((wide ? wideY : dy) * size + 14 * off) };
  return { places, moon, scale, under, edge: (i) => [from + EDGE, (under && i === 0 ? width : from + column) - EDGE] };
}
const widest = ({ places, edge }: Ground, i: number) => { const { x, side, dx } = places[i]!; const [left, right] = edge(i); return Math.floor(side === 'l' ? right - x - dx : x - dx - left); };

/** Upwards: as far apart as in the approved picture where there is room, never closer than their names allow. */
function up(room: Room, ground: Ground): { stations: Place[]; moon: Place; height: number } {
  const { places, scale } = ground;
  const wide = Boolean(room.beside), n = places.length;
  const off = farOff(room), tip = -room.end.parts[0]![1];
  const at = (p: Omit<Place, 'y'>, y: number): Place => ({ ...p, y });
  const items = [...places.map((p, i) => { const s = at(p, 0); return { body: bodyOf(s), name: nameOf(s, room.names[i]!) }; }), { body: around(ground.moon.x, 0, ground.moon.scale, room.end.parts), name: nameOf(at(ground.moon, 0), room.exam) }];
  const least = places.map((_, i) => apart(items[i]!, items[i + 1]!));
  const like = places.map((p, i) => {
    if (wide) { const t = n === 1 ? 0 : (n - 1 - i) / (n - 1); return 101 * (room.height / 900) * (1.66 - 0.3 * t - 0.56 * t * t); }
    return scale * (i === n - 1 ? 100 + 14 * off : p.side === 'r' ? 104 : i === 0 ? 74 : 92);
  });
  const under = scale * (wide ? 104 * Math.max(0.5, room.height / 900 / scale) : room.current === 0 ? 55 : room.full ? 40 : 35);
  // The exam stands clear of the title, and its name of the line under the title.
  const top = Math.max(room.title + 10 + tip * ground.moon.scale + 14 * off * scale, room.head + EDGE - ground.moon.dy + 14 * off * scale + room.exam.h / 2, wide ? 0.3044 * room.height : 0) - 14 * off * scale;
  const free = room.height - room.foot - under - top;
  // Where the steps are short, a name can also reach the station after the next, which stands on the other side of it.
  const next = places.map((_, i) => (i === 0 ? 0 : apart(items[i - 1]!, items[i + 1]!)));
  const gaps = (s: number) => { const all: number[] = []; like.forEach((g, i) => all.push(Math.max(least[i]!, g * s, i === 0 ? 0 : next[i]! - all[i - 1]!))); return all; };
  const most = n < 3 ? 4 / n : n === 3 ? 1.55 : 1.35;
  let s = most;
  if (sum(gaps(most)) > free) { let low = 0, high = most; for (let i = 0; i < 24; i += 1) { s = (low + high) / 2; if (sum(gaps(s)) > free) high = s; else low = s; } }
  const steps = gaps(s);
  const long = sum(steps);
  // More room than the road can use is sky.
  const moon = at(ground.moon, top + Math.max(0, free - long));
  let y = moon.y + long;
  const stations = places.map((p, i) => { const place = at(p, y); y -= steps[i]!; return place; });
  return { stations, moon, height: Math.max(room.height, Math.round(moon.y + long + under + room.foot)) };
}

type Point = readonly [number, number];
const round = (v: number) => Math.round(v * 10) / 10;
/** One smooth line through all of them: each piece leaves a point in the direction of its neighbours. */
function track(points: Point[]) {
  return points.slice(1).map((b, i) => {
    const a = points[i]!, before = points[i - 1] ?? a, after = points[i + 2] ?? b;
    return [a, [a[0] + (b[0] - before[0]) / 6, a[1] + (b[1] - before[1]) / 6], [b[0] - (after[0] - a[0]) / 6, b[1] - (after[1] - a[1]) / 6], b] as const;
  });
}
const draw = (pieces: ReturnType<typeof track>) => (pieces[0] ? `M${pieces[0][0].map(round).join(' ')}${pieces.map((p) => `C${p.slice(1).map((q) => q.map(round).join(' ')).join(' ')}`).join('')}` : '');
const along = (piece: ReturnType<typeof track>[number], t: number) => {
  const mix = (a: Point, b: Point): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const [a, b, c, d] = piece, ab = mix(a, b), bc = mix(b, c), cd = mix(c, d), from = mix(ab, bc), to = mix(bc, cd), [x, y] = mix(from, to);
  return { x: round(x), y: round(y), turn: round((Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI) };
};

export function wayOf(room: Room): Way {
  const { width, beside, current } = room;
  const n = room.names.length;
  let ground = across(room, false);
  // The first station finds room under the column when that ends high enough. This goes by names of two lines, whatever they
  // are, or a name that has just been measured could send it back and forth.
  if (beside && width - beside.width >= TABLET) {
    const other = across(room, true), tried = up({ ...room, names: room.names.map(() => ({ w: 200, h: 66 })) }, other), first = tried.stations[0]!;
    if (tried.height <= room.height + 1 && first.y - 100 * first.scale >= beside.bottom + EDGE) ground = other;
  }
  const { stations, moon, height } = up(room, ground);
  const first = stations[0]!, rise = 5.2;
  const pieces = track([[ground.under ? width + 14 : -14, first.y + 40 * ground.scale], ...stations.map((p): Point => [p.x, p.y - rise * p.scale]), [moon.x + 24 * moon.scale, moon.y + 4 * moon.scale]]);
  const lit = room.open ? n + 1 : current < 0 ? n : current + 1;
  // One that looks out from behind a name or a station is a blot. Each piece carries up to two, where both can be seen whole.
  const covered = [...stations.flatMap(bodyOf), ...stations.map((p, i) => nameOf(p, room.names[i]!)), nameOf(moon, room.exam)];
  const seen = ({ x, y }: { x: number; y: number }) => x > 14 && x < width - 14 && covered.every((b) => x + 13 < b.left || x - 13 > b.right || y + 11 < b.top || y - 11 > b.bottom);
  const packets = pieces.slice(0, lit).flatMap((piece) => {
    const free = [0.5, 0.36, 0.64, 0.43, 0.57, 0.28, 0.72, 0.2, 0.8].map((t) => ({ t, ...along(piece, t) })).filter(seen);
    const pair = free.flatMap((a) => free.filter((b) => b.t - a.t > 0.27).map((b) => [a, b]))[0];
    return (pair ?? free.slice(0, 1)).map(({ x, y, turn }) => ({ x, y, turn }));
  });
  const tall = width < TABLET;
  const name = tall ? 'phone' as const : 'computer' as const;
  let picture: Way['picture'], sky: number;
  if (room.full) {
    // The ground covers the page, and what is read at its top has a veil behind it that ends under the last line.
    const [w, h] = tall ? [390, 844] : [973, 725], k = Math.max(width / w, height / h);
    picture = { name, left: (width - w * k) / 2, top: 0, width: w * k, height: h * k };
    sky = (beside ? Math.min(beside.bottom, 300) : room.head) + 84;
  } else {
    const [w, horizon, deep, ratio] = tall ? [390, 61, 618, 1080 / 1881] : [1208, 100.2, 626, 1946 / 1170], k = Math.max(width / w, (height - moon.y) / deep);
    picture = { name, left: (width - w * k) / 2, top: moon.y - horizon * k, width: w * k, height: (w * k) / ratio };
    sky = picture.top + (tall ? 135 : 126) * k;
  }
  return { height, stations, moon, lit: draw(pieces.slice(0, lit)), dark: draw(pieces.slice(lit)), line: pieces, litTo: lit, packets, most: stations.map((_, i) => widest(ground, i)), under: ground.under, scale: ground.scale, picture, sky };
}
