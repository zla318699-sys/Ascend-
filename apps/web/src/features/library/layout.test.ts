import { describe, expect, it } from 'vitest';
import { layoutGraph } from './layout';

const node = (id: string, position: number) => ({ id, position });
const link = (from_id: string, to_id: string, relation = 'prerequisite') => ({ from_id, to_id, relation });

describe('concept map layout', () => {
  it('puts each concept after everything it needs', () => {
    const at = layoutGraph([node('a', 0), node('b', 1), node('c', 2)], [link('a', 'b'), link('b', 'c'), link('a', 'c')]);
    expect(at.get('a')!.level).toBe(0);
    expect(at.get('b')!.level).toBe(1);
    expect(at.get('c')!.level).toBe(2);
  });
  it('never places two concepts on the same spot', () => {
    const nodes = Array.from({ length: 12 }, (_, i) => node(`n${i}`, i));
    const at = layoutGraph(nodes, [link('n0', 'n1'), link('n0', 'n2')]);
    expect(new Set([...at.values()].map((p) => `${p.level}:${p.row}`)).size).toBe(12);
  });
  it('survives a circle of prerequisites', () => {
    const at = layoutGraph([node('a', 0), node('b', 1)], [link('a', 'b'), link('b', 'a')]);
    expect(at.size).toBe(2);
  });
  it('keeps levels short by wrapping what stands alone', () => {
    const nodes = Array.from({ length: 20 }, (_, i) => node(`n${i}`, i));
    expect(Math.max(...[...layoutGraph(nodes, []).values()].map((p) => p.row))).toBeLessThanOrEqual(6);
    expect(Math.max(...[...layoutGraph(nodes, [], 2).values()].map((p) => p.row))).toBe(1);
  });
});
