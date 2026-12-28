import { describe, expect, it } from 'vitest';
import { LINKS, SWITCHES, ends } from './net';
import { SIZE, along, from, nearest, planOf, round, socket, spots, type Base, type Shape } from './way';

const SHAPES: Shape[] = ['wide', 'tall'];
const BASES: Base[] = ['none', ...SWITCHES];
const off = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);

describe('the places on the pictures', () => {
  it('every cable begins and ends in the socket that it is drawn in, and stays inside its picture', () => {
    for (const shape of SHAPES) for (const base of BASES) for (const link of LINKS) {
      const plan = planOf(shape, base);
      const line = spots(plan.links[link]);
      for (const [x, y] of line) expect(x >= 0 && y >= 0 && x <= SIZE[shape][0] && y <= SIZE[shape][1]).toBe(true);
      for (const at of ends(link)) expect(off(from(plan, link, at)[0]!, plan.switches[at][socket(at, link)])).toBeLessThan(shape === 'wide' ? 24 : 12);
    }
  });
  it('the root stands higher than it does without the title', () => {
    for (const shape of SHAPES) for (const id of SWITCHES) expect(planOf(shape, id).switches[id].top[1]!).toBeLessThan(planOf(shape, 'none').switches[id].top[1]! - 20);
  });
});

describe('what a finger means', () => {
  it('is the nearest cable, also where two lie side by side', () => {
    for (const shape of SHAPES) for (const base of BASES) for (const link of LINKS) for (const share of [0.3, 0.5, 0.7]) {
      const plan = planOf(shape, base);
      const [x, y] = along(from(plan, link, ends(link)[0]), share);
      expect(nearest(plan, [x + 2, y - 2], 26)).toBe(link);
    }
  });
  it('is nothing on the bare floor', () => {
    expect(nearest(planOf('wide', 'SW1'), [1300, 60], 40)).toBeNull();
  });
});

describe('along a line', () => {
  it('goes from one end to the other', () => {
    const line: [number, number][] = [[0, 0], [10, 0], [10, 30]];
    expect([along(line, 0), along(line, 0.25), along(line, 0.5), along(line, 1)]).toEqual([[0, 0], [10, 0], [10, 10], [10, 30]]);
  });
  it('the ring comes back to the switch where it began', () => {
    for (const back of [false, true]) { const ring = round(planOf('wide', 'none'), back); expect(off(ring[0]!, ring.at(-1)!)).toBeLessThan(100); }
  });
});
