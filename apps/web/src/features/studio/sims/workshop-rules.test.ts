import { describe, expect, it } from 'vitest';
import { ABILITIES, CASES, signAt, STOPS, stopOf, toggle, walk, type Moment } from './workshop-rules';

const told = (way: Moment[]) => way.map((m) => `${m.kind}:${m.at}`).join(' ');
const end = (way: Moment[]) => way.at(-1)!;

describe('where the road ends', () => {
  it('is the same for each case as its table says', () => {
    expect(CASES.map((c) => [c, end(walk(c, false)).kind, end(walk(c, false)).at])).toEqual([['knowledge', 'stop', 'rival'], ['skills', 'stop', 'first'], ['traits', 'stop', 'problem'], [null, 'pass', 'end']]);
  });
  it('with all three goes past every stop to the end', () => {
    expect(stopOf(null)).toBeNull();
    expect(told(walk(null, false))).toBe('ready:start pass:open pass:first pass:problem pass:rival pass:end');
  });
  it('without traits opens and stops at the big problem', () => { expect(told(walk('traits', false))).toBe('ready:start pass:open pass:first stop:problem'); });
  it('without knowledge opens, passes the first stops and fails at the rival', () => { expect(told(walk('knowledge', false))).toBe('ready:start pass:open pass:first pass:problem stop:rival'); });
  it('without skills stops at the first customer, and goes on with a partner', () => {
    expect(told(walk('skills', false))).toBe('ready:start pass:open stop:first');
    expect(told(walk('skills', true))).toBe('ready:start pass:open stop:first help:first pass:problem pass:rival pass:end');
  });
  it('a partner stands in for skills alone', () => { for (const a of ['knowledge', 'traits', null] as const) expect(walk(a, true)).toEqual(walk(a, false)); });
  it('always opens, and each ability is missed at a stop of its own', () => {
    for (const c of CASES) expect(walk(c, false)[1]).toEqual({ kind: 'pass', at: 'open' });
    expect(new Set(ABILITIES.map(stopOf)).size).toBe(ABILITIES.length);
  });
});

describe('a switch', () => {
  it('turns its ability off and on again, and any other back on', () => {
    expect(toggle(null, 'traits')).toBe('traits');
    expect(toggle('traits', 'traits')).toBeNull();
    expect(toggle('traits', 'skills')).toBe('skills');
  });
});

describe('the signs on the road', () => {
  const signs = (way: Moment[], step: number) => [...STOPS, 'end' as const].map((p) => signAt(way, step, p));
  it('are all ahead before the year begins', () => { for (const c of CASES) expect(signs(walk(c, false), 0)).toEqual(['ahead', 'ahead', 'ahead', 'ahead', 'ahead']); });
  it('tell what was passed, where the workshop is, and where it stopped', () => {
    const way = walk('traits', false);
    expect(signs(way, 2)).toEqual(['passed', 'here', 'ahead', 'ahead', 'ahead']);
    expect(signs(way, 3)).toEqual(['passed', 'passed', 'stopped', 'ahead', 'ahead']);
  });
  it('remember that somebody helped', () => {
    const way = walk('skills', true);
    expect(signs(way, 2)).toEqual(['passed', 'stopped', 'ahead', 'ahead', 'ahead']);
    expect(signs(way, 3)).toEqual(['passed', 'helped', 'ahead', 'ahead', 'ahead']);
    expect(signs(way, 6)).toEqual(['passed', 'helped', 'passed', 'passed', 'here']);
  });
});
