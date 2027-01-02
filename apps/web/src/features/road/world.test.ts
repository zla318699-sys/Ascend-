import type { Station } from './state';
import { steps, trailOf } from './trail';
import { wayOf, type Room } from './way';
import { lookOf, pieceOf, worldNamed, worldOf, type WorldId } from './world';

/** What is there, without reading it. */
const DRAWN = Object.keys(import.meta.glob('/public/worlds/*/*.{webp,avif}'));
const TERM: [string, WorldId][] = [['kab', 'market'], ['linux', 'canopy'], ['advanced-databases', 'harbour'], ['wan', 'space'], ['applied-labs', 'robots'], ['office-apps', 'hive']];
const is = (state: Station['state']) => ({ state }) as Station;
const room = (id: WorldId, more: Partial<Room> = {}): Room => { const { end, full } = worldNamed(id); return { width: 390, height: 844, title: 107, head: 151, foot: 213, names: [144, 232, 164, 204].map((w) => ({ w, h: 39 })), exam: { w: 121, h: 60 }, current: 2, moon: 1, end, full, ...more }; };

describe('the place of a subject', () => {
  it('is its own for each of the six of this term, and the night for every other', () => {
    for (const [starter, id] of TERM) expect(worldOf(starter)).toBe(id);
    for (const other of ['switching', 'databases', 'something', '', null, undefined]) expect(worldOf(other)).toBe('switching');
  });
  it('has every picture that the road and the lesson ask for', () => {
    for (const [, id] of TERM) {
      const world = worldNamed(id), asked = new Set(['phone', 'computer', 'goal', 'strip'].map(world.file));
      for (const state of ['understood', 'fading', 'parked', 'here', 'not-yet'] as const) for (const side of ['l', 'r'] as const) asked.add(pieceOf(world, lookOf(world, is(state), side, 1), side));
      expect([...asked].map((src) => `/public${src.split('?')[0]}`).filter((name) => !DRAWN.includes(name))).toEqual([]);
    }
  });
  it('shows one that fades as what it was, and not as one that is locked', () => {
    const hive = worldNamed('hive');
    expect(pieceOf(hive, lookOf(hive, is('fading'), 'l', 0), 'l')).toBe(pieceOf(hive, lookOf(hive, is('understood'), 'l', 0), 'l'));
    expect(pieceOf(hive, lookOf(hive, is('not-yet'), 'l', 0), 'l')).toMatch(/off-l/);
  });
});

describe('what its road is made of', () => {
  it('lies evenly on the ground, which is seen from above', () => {
    const way = wayOf(room('hive')), feet = steps(way, 0.74);
    const far = feet.slice(1).map((f, i) => Math.hypot(f.x - feet[i]!.x, (f.y - feet[i]!.y) / 0.643) / (50 * way.scale));
    expect(Math.min(...far)).toBeGreaterThan(0.6);
    expect(Math.max(...far)).toBeLessThan(0.8);
  });
  it('has light as far as where somebody stands, and no more', () => {
    for (const [, id] of TERM) {
      const names = (current: number, open = false) => trailOf(id, wayOf(room(id, { current, open }))).map(([as]) => as);
      expect(names(2).some((as) => /-on$|lamps/.test(as)), id).toBe(true);
      expect(names(2).some((as) => !/-on$|lamps|glow/.test(as)), id).toBe(true);
      expect(trailOf(id, wayOf(room(id))).every(([, d]) => /^M/.test(d) && !d.includes('NaN')), id).toBe(true);
    }
  });
  it('does not look out from under a station or the end of the road', () => {
    for (const id of ['market', 'harbour', 'hive'] as const) {
      const way = wayOf(room(id)), marks = trailOf(id, way).filter(([as]) => as.startsWith('top')).flatMap(([, d]) => d.split('M').slice(1).map((one) => one.split('L').map((p) => p.replace('Z', '').split(' ').map(Number)) as [number, number][]));
      expect(marks.length, id).toBeGreaterThan(8);
      for (const mark of marks) { const x = mark.reduce((a, p) => a + p[0], 0) / mark.length, y = mark.reduce((a, p) => a + p[1], 0) / mark.length; for (const s of way.stations) expect(Math.hypot(x - s.x, (y - s.y) / 0.643), id).toBeGreaterThan(70 * s.scale); }
    }
  });
});
