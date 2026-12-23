import { describe, expect, it } from 'vitest';
import { layoutPlant, leafPath, PLANT_KINDS, type PlantUnit } from './geometry.ts';

const units = (n: number, mastery = 0.5, risk = 0): PlantUnit[] =>
  Array.from({ length: n }, (_, i) => ({ id: `c${i}`, mastery, risk }));

describe('mastery plant geometry', () => {
  it.each(PLANT_KINDS)('%s draws exactly one leaf per concept, in order', (kind) => {
    const plant = layoutPlant(kind, units(11));
    expect(plant.leaves.map((leaf) => leaf.id)).toEqual(units(11).map((u) => u.id));
  });

  it.each(PLANT_KINDS)('%s stays inside its window', (kind) => {
    for (const n of [1, 7, 18]) {
      for (const leaf of layoutPlant(kind, units(n, 1)).leaves) {
        const tip = [leaf.x + Math.cos(leaf.angle) * leaf.length, leaf.y + Math.sin(leaf.angle) * leaf.length];
        expect(tip[0]).toBeGreaterThan(8);
        expect(tip[0]).toBeLessThan(392);
        expect(tip[1]).toBeGreaterThan(8);
      }
    }
  });

  it('is deterministic, so the plant never rearranges between visits', () => {
    expect(layoutPlant('sage', units(9))).toEqual(layoutPlant('sage', units(9)));
  });

  it('grows a leaf with mastery and blooms only when the concept is mastered', () => {
    const [bud] = layoutPlant('coffee', units(1, 0)).leaves;
    const [half] = layoutPlant('coffee', units(1, 0.5)).leaves;
    const [full] = layoutPlant('coffee', units(1, 0.9)).leaves;
    expect(bud.bud).toBe(true);
    expect(half.length).toBeGreaterThan(bud.length);
    expect(full.length).toBeGreaterThan(half.length);
    expect([bud.bloom, half.bloom, full.bloom]).toEqual([false, false, true]);
  });

  it('lets a leaf droop towards the ground as forgetting risk rises', () => {
    const [fresh] = layoutPlant('eucalyptus', units(1, 0.7, 0)).leaves;
    const [tired] = layoutPlant('eucalyptus', units(1, 0.7, 1)).leaves;
    expect(Math.sin(tired.angle)).toBeGreaterThan(Math.sin(fresh.angle));
  });

  it('is a small sprout for few concepts and reaches further for many', () => {
    const height = (n: number) => 372 - Math.min(...layoutPlant('sage', units(n)).stems.flatMap((s) => s.points.map((p) => p[1])));
    expect(height(16)).toBeGreaterThan(height(3) * 1.3);
  });

  it('draws a closed outline for every species', () => {
    for (const kind of PLANT_KINDS) expect(leafPath(kind, 40, 20)).toMatch(/^M.*Z$/);
  });
});
