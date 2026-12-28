import { describe, expect, it } from 'vitest';
import { foldedAtFirst, inSight, layoutGraph, leadsTo } from './layout';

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

describe('folding a branch', () => {
  const nodes = ['a', 'b', 'c', 'd', 'e'].map(node);
  // a leads to b and c, b to d, and both c and d lead to e.
  const links = [link('a', 'b'), link('a', 'c'), link('b', 'd'), link('c', 'e'), link('d', 'e'), link('a', 'e', 'contrasts')];
  const left = (...folded: string[]) => [...inSight(nodes, links, new Set(folded))].join('');
  it('hides what only that branch leads to', () => {
    expect(left()).toBe('abcde');
    expect(left('b')).toBe('abce');
    expect(left('b', 'c')).toBe('abc');
    expect(left('a')).toBe('a');
  });
  it('keeps a circle in sight rather than losing it', () => { expect(inSight([node('x', 0), node('y', 1)], [link('x', 'y'), link('y', 'x')], new Set())).toEqual(new Set(['x', 'y'])); });
  it('counts what an idea leads to, not what it is compared with', () => { expect(leadsTo(links).get('a')).toEqual(['b', 'c']); });
  it('opens a small map whole and a large one on its first steps', () => {
    expect(foldedAtFirst(nodes, links).size).toBe(0);
    expect([...foldedAtFirst(nodes, links, 3)].sort()).toEqual(['b', 'c', 'd']);
  });
});

describe('a large subject', () => {
  it('lays out four hundred ideas with circles among them, each on its own spot', () => {
    const many = Array.from({ length: 400 }, (_, i) => node(`n${i}`, i));
    // Every idea needs two earlier ones, and every fortieth points back at the start.
    const ties = many.flatMap((_, i) => [i > 0 ? link(`n${Math.floor(i / 2)}`, `n${i}`) : null, i > 3 ? link(`n${i - 3}`, `n${i}`) : null, i % 40 === 39 ? link(`n${i}`, 'n1') : null]).filter((l) => l !== null);
    const at = layoutGraph(many, ties);
    expect(at.size).toBe(400);
    expect(new Set([...at.values()].map((p) => `${p.level}:${p.row}`)).size).toBe(400);
    expect(inSight(many, ties, foldedAtFirst(many, ties)).size).toBeLessThan(60);
  });
});
