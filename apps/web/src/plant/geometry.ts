/**
 * One layout engine for the mastery plant. The SVG version, the 3D version and
 * the Figma illustrations all read the same numbers, so they always agree.
 *
 * Units: a 400 x 480 window. The rim of the vessel is at y = 372.
 */
export type PlantKind = 'jasmine' | 'sage' | 'cotton' | 'wheat' | 'coffee' | 'eucalyptus';
export const PLANT_KINDS: PlantKind[] = ['jasmine', 'sage', 'cotton', 'wheat', 'coffee', 'eucalyptus'];

export interface PlantUnit {
  id: string;
  /** 0..1, how well the concept is known. */
  mastery: number;
  /** 0..1, how likely it is to be forgotten now. */
  risk: number;
}
export type Point = [number, number];
export interface Leaf {
  id: string;
  stem: number;
  t: number;
  x: number;
  y: number;
  /** Radians. 0 points right, -PI/2 points up. */
  angle: number;
  side: 1 | -1;
  length: number;
  width: number;
  /** -1 (behind) .. 1 (in front). */
  depth: number;
  mastery: number;
  risk: number;
  bud: boolean;
  bloom: boolean;
}
export interface Stem {
  points: Point[];
  width: number;
}
export interface PlantLayout {
  kind: PlantKind;
  stems: Stem[];
  blades: Leaf[];
  leaves: Leaf[];
}

export const RIM = 372;
export const MASTERED = 0.85;

type Curve = [Point, Point, Point, Point];
interface Species {
  curves: Curve[];
  /** Where on the main stem leaves may sit; side stems start higher so the base stays open. */
  range: [number, number];
  arrangement: 'alternate' | 'opposite' | 'ear';
  /** Angle between leaf and stem, radians. */
  spread: number;
  length: number;
  ratio: number;
  stemWidth: number;
  blades?: { stem: number; t: number; side: 1 | -1; length: number; spread: number }[];
}

const SPECIES: Record<PlantKind, Species> = {
  jasmine: {
    curves: [
      [[202, 372], [188, 280], [142, 208], [186, 126]],
      [[199, 360], [226, 280], [286, 236], [292, 158]],
      [[196, 356], [160, 306], [104, 274], [92, 204]],
    ],
    range: [0.3, 1], arrangement: 'alternate', spread: 0.95, length: 60, ratio: 0.46, stemWidth: 3,
  },
  sage: {
    curves: [
      [[200, 372], [196, 276], [208, 182], [198, 84]],
      [[204, 364], [230, 294], [270, 240], [284, 158]],
      [[196, 364], [168, 300], [132, 252], [118, 176]],
    ],
    range: [0.3, 1], arrangement: 'opposite', spread: 0.82, length: 82, ratio: 0.36, stemWidth: 4,
  },
  cotton: {
    curves: [
      [[200, 372], [206, 286], [190, 196], [204, 100]],
      [[202, 340], [238, 290], [280, 262], [298, 182]],
      [[199, 330], [164, 286], [120, 254], [104, 190]],
    ],
    range: [0.3, 1], arrangement: 'alternate', spread: 0.95, length: 68, ratio: 0.86, stemWidth: 4,
  },
  wheat: {
    curves: [
      [[200, 372], [200, 280], [206, 190], [196, 66]],
      [[206, 372], [224, 286], [252, 204], [284, 108]],
      [[194, 372], [178, 286], [150, 206], [116, 112]],
    ],
    range: [0.52, 1], arrangement: 'ear', spread: 0.42, length: 48, ratio: 0.42, stemWidth: 2.6,
    blades: [
      { stem: 0, t: 0.26, side: 1, length: 118, spread: 0.62 },
      { stem: 1, t: 0.3, side: 1, length: 104, spread: 0.7 },
      { stem: 2, t: 0.3, side: -1, length: 110, spread: 0.66 },
    ],
  },
  coffee: {
    curves: [
      [[200, 372], [204, 280], [194, 188], [204, 92]],
      [[203, 348], [240, 296], [276, 246], [294, 176]],
      [[198, 344], [162, 292], [126, 246], [106, 184]],
    ],
    range: [0.3, 1], arrangement: 'opposite', spread: 1.02, length: 84, ratio: 0.44, stemWidth: 4,
  },
  eucalyptus: {
    curves: [
      [[200, 372], [190, 272], [214, 172], [192, 78]],
      [[204, 362], [238, 286], [274, 220], [312, 196]],
      [[196, 362], [160, 290], [124, 226], [92, 204]],
    ],
    range: [0.28, 1], arrangement: 'opposite', spread: 1.05, length: 58, ratio: 0.88, stemWidth: 3,
  },
};

const at = ([a, b, c, d]: Curve, t: number): Point => {
  const u = 1 - t;
  const f = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [f(0), f(1)];
};
const heading = ([a, b, c, d]: Curve, t: number): number => {
  const u = 1 - t;
  const f = (i: 0 | 1) => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return Math.atan2(f(1), f(0));
};

/** Stable pseudo-random value in -1..1 for a leaf, so plants look grown, not stamped. */
const wobble = (seed: number) => {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Rotate an angle towards straight down by at most `amount` of the way. */
const droop = (angle: number, amount: number) => {
  const down = Math.PI / 2;
  let delta = down - angle;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;
  return angle + delta * amount;
};

export function layoutPlant(kind: PlantKind, units: PlantUnit[]): PlantLayout {
  const s = SPECIES[kind];
  const n = units.length;
  const stemCount = n <= 5 ? 1 : n <= 10 ? 2 : 3;
  // A new learner sees a sprout; a full subject fills the window.
  const reach = n === 0 ? 0.3 : Math.min(1, 0.5 + n / 24);
  const share = stemCount === 1 ? [1] : stemCount === 2 ? [0.62, 0.38] : [0.46, 0.28, 0.26];

  const slots: { stem: number; t: number; side: 1 | -1; order: number }[] = [];
  let used = 0;
  share.forEach((part, stem) => {
    const count = stem === share.length - 1 ? n - used : Math.round(n * part);
    used += count;
    const from = stem === 0 ? s.range[0] : Math.max(s.range[0], 0.46);
    const to = s.range[1];
    const rows = s.arrangement === 'opposite' ? Math.ceil(count / 2) : count;
    for (let i = 0; i < count; i += 1) {
      const row = s.arrangement === 'opposite' ? Math.floor(i / 2) : i;
      const t = from + (to - from) * (rows <= 1 ? 0.72 : row / (rows - 1));
      slots.push({ stem, t, side: i % 2 === 0 ? 1 : -1, order: row / Math.max(1, rows - 1) });
    }
  });

  const place = (slot: { stem: number; t: number; side: 1 | -1 }, spread: number, seed: number) => {
    const curve = s.curves[slot.stem]!;
    const t = slot.t * reach;
    const [x, y] = at(curve, t);
    const lean = slot.t > 0.96 ? 0.25 : 1;
    return { x, y, base: heading(curve, t) + slot.side * spread * lean + wobble(seed) * 0.1 };
  };

  const leaves: Leaf[] = units.map((unit, i) => {
    const slot = slots[i]!;
    const mastery = clamp(unit.mastery);
    const risk = clamp(unit.risk);
    const { x, y, base } = place(slot, s.spread, i + 1);
    const taper = s.arrangement === 'ear' ? 1 : 1 - slot.order * 0.3;
    const crowd = n > 14 ? 0.86 : 1;
    const length = s.length * taper * crowd * (0.32 + 0.68 * mastery);
    return {
      id: unit.id, stem: slot.stem, t: slot.t, x, y,
      angle: droop(base, 0.06 + risk * 0.5),
      side: slot.side, length, width: length * s.ratio * (0.55 + 0.45 * mastery),
      depth: wobble(i + 41), mastery, risk,
      bud: mastery < 0.08, bloom: mastery >= MASTERED,
    };
  });

  const blades: Leaf[] = (s.blades ?? [])
    .filter((b) => b.stem < stemCount)
    .map((b, i) => {
      const { x, y, base } = place(b, b.spread, i + 71);
      const length = b.length * Math.min(1, 0.45 + n / 16);
      return {
        id: `blade-${i}`, stem: b.stem, t: b.t, x, y, angle: base, side: b.side, length,
        width: length * 0.1, depth: -0.4, mastery: 1, risk: 0, bud: false, bloom: false,
      };
    });

  const stems: Stem[] = s.curves.slice(0, stemCount).map((curve, i) => ({
    points: Array.from({ length: 25 }, (_, k) => at(curve, (k / 24) * reach)),
    width: s.stemWidth * (i === 0 ? 1 : 0.8),
  }));

  return { kind, stems, blades, leaves };
}

const r = (v: number) => Math.round(v * 10) / 10;

/** Outline of a leaf (or grain) lying along +x from its base at the origin. */
export function leafPath(kind: PlantKind | 'blade', length: number, width: number): string {
  const L = length;
  const w = width / 2;
  switch (kind) {
    case 'cotton': {
      // Three soft lobes.
      return `M0 0C${r(L * 0.08)} ${r(-w * 0.7)} ${r(L * 0.2)} ${r(-w * 1.15)} ${r(L * 0.46)} ${r(-w * 1.1)}C${r(L * 0.44)} ${r(-w * 0.75)} ${r(L * 0.5)} ${r(-w * 0.55)} ${r(L * 0.58)} ${r(-w * 0.5)}C${r(L * 0.76)} ${r(-w * 0.55)} ${r(L * 0.9)} ${r(-w * 0.25)} ${r(L)} 0C${r(L * 0.9)} ${r(w * 0.25)} ${r(L * 0.76)} ${r(w * 0.55)} ${r(L * 0.58)} ${r(w * 0.5)}C${r(L * 0.5)} ${r(w * 0.55)} ${r(L * 0.44)} ${r(w * 0.75)} ${r(L * 0.46)} ${r(w * 1.1)}C${r(L * 0.2)} ${r(w * 1.15)} ${r(L * 0.08)} ${r(w * 0.7)} 0 0Z`;
    }
    case 'eucalyptus':
      return `M0 0C${r(L * 0.05)} ${r(-w * 0.9)} ${r(L * 0.45)} ${r(-w * 1.3)} ${r(L * 0.82)} ${r(-w * 0.72)}C${r(L * 0.95)} ${r(-w * 0.48)} ${r(L)} ${r(-w * 0.2)} ${r(L)} 0C${r(L)} ${r(w * 0.2)} ${r(L * 0.95)} ${r(w * 0.48)} ${r(L * 0.82)} ${r(w * 0.72)}C${r(L * 0.45)} ${r(w * 1.3)} ${r(L * 0.05)} ${r(w * 0.9)} 0 0Z`;
    case 'wheat':
      return `M0 0C${r(L * 0.1)} ${r(-w * 1.1)} ${r(L * 0.5)} ${r(-w * 1.35)} ${r(L)} 0C${r(L * 0.5)} ${r(w * 1.05)} ${r(L * 0.14)} ${r(w * 0.9)} 0 0Z`;
    case 'blade':
      return `M0 0C${r(L * 0.3)} ${r(-w * 1.6)} ${r(L * 0.7)} ${r(-w * 0.4)} ${r(L)} ${r(w * 2.4)}C${r(L * 0.66)} ${r(w * 1)} ${r(L * 0.3)} ${r(w * 0.6)} 0 0Z`;
    case 'jasmine':
      return `M0 0C${r(L * 0.16)} ${r(-w * 1.2)} ${r(L * 0.6)} ${r(-w * 1.15)} ${r(L)} 0C${r(L * 0.6)} ${r(w * 1.15)} ${r(L * 0.16)} ${r(w * 1.2)} 0 0Z`;
    case 'coffee':
      return `M0 0C${r(L * 0.2)} ${r(-w * 1.25)} ${r(L * 0.62)} ${r(-w * 1.3)} ${r(L * 0.86)} ${r(-w * 0.26)}L${r(L)} 0L${r(L * 0.86)} ${r(w * 0.26)}C${r(L * 0.62)} ${r(w * 1.3)} ${r(L * 0.2)} ${r(w * 1.25)} 0 0Z`;
    default:
      return `M0 0C${r(L * 0.12)} ${r(-w * 1.05)} ${r(L * 0.55)} ${r(-w * 1.4)} ${r(L)} 0C${r(L * 0.55)} ${r(w * 1.4)} ${r(L * 0.12)} ${r(w * 1.05)} 0 0Z`;
  }
}

/** Half profiles (radius, height from the table) for the vessel of each room. */
export const VESSELS: Record<PlantKind, Point[]> = {
  jasmine: [[24, 0], [30, 4], [54, 26], [60, 50], [57, 72], [53, 78]],
  sage: [[40, 0], [43, 6], [46, 40], [49, 72], [54, 74], [54, 82]],
  cotton: [[28, 0], [34, 4], [48, 30], [44, 60], [30, 84], [33, 92]],
  wheat: [[26, 0], [34, 6], [56, 34], [52, 60], [32, 80], [37, 88]],
  coffee: [[34, 0], [38, 4], [50, 40], [54, 72], [56, 78], [56, 80]],
  eucalyptus: [[42, 0], [44, 3], [44, 78], [44, 82]],
};

export const TABLE = 456;

export function vesselPath(kind: PlantKind, cx = 200): string {
  const profile = VESSELS[kind];
  const top = profile.at(-1)![1];
  const y = (h: number) => TABLE - (h / top) * (TABLE - RIM);
  const right = profile.map(([rad, h]) => [cx + rad, y(h)] as Point);
  const left = [...profile].reverse().map(([rad, h]) => [cx - rad, y(h)] as Point);
  const smooth = (points: Point[]) =>
    points.slice(1).map((p, i) => {
      const prev = points[i]!;
      const my = (prev[1] + p[1]) / 2;
      return `C${r(prev[0])} ${r(my)} ${r(p[0])} ${r(my)} ${r(p[0])} ${r(p[1])}`;
    }).join('');
  const [start, turn] = [right[0]!, left[0]!];
  return `M${r(start[0])} ${r(start[1])}${smooth(right)}L${r(turn[0])} ${r(turn[1])}${smooth(left)}Z`;
}

export const stemPath = (stem: Stem): string =>
  stem.points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${r(x)} ${r(y)}`).join('');
