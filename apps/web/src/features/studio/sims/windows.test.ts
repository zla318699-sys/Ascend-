import { describe, expect, it } from 'vitest';
import { effective, overNetwork, relative, roundRobin, textOf, walk, type Rule } from './windows';

const docs = ['C:', 'Users', 'Sara', 'Documents'];
const end = (from: string[], path: string) => { const s = walk(from, path).at(-1); return s ? `${s.kind}:${textOf(s.at)}` : ''; };
describe('a path', () => {
  it('starts at the top when it names the disk, and from here when it does not', () => {
    expect(end(docs, 'C:\\Users\\Public')).toBe('down:C:\\Users\\Public');
    expect(end(docs, 'Notes\\stp.txt')).toBe('down:C:\\Users\\Sara\\Documents\\Notes\\stp.txt');
    expect(end(docs, '..\\Desktop\\plan.xlsx')).toBe('down:C:\\Users\\Sara\\Desktop\\plan.xlsx');
    expect(end(docs, '\\windows\\system32')).toBe('down:C:\\Windows\\System32');
  });
  it('stops where a word leads nowhere, and at the top of the disk', () => {
    expect(end(docs, 'Pictures\\a.png')).toBe('lost:C:\\Users\\Sara\\Documents');
    expect(end(['C:'], '..')).toBe('top:C:\\');
    expect(end(docs, '.\\Notes')).toBe('down:C:\\Users\\Sara\\Documents\\Notes');
  });
  it('is told from where one stands', () => {
    expect(relative(docs, ['C:', 'Users', 'Sara', 'Desktop', 'plan.xlsx'])).toBe('..\\Desktop\\plan.xlsx');
    expect(relative(docs, ['C:', 'Users', 'Public'])).toBe('..\\..\\Public');
    expect(relative(docs, docs)).toBe('.');
    for (const to of [['C:', 'Windows'], ['C:', 'Users', 'Sara', 'Documents', 'Notes', 'stp.txt']]) expect(walk(docs, relative(docs, to)).at(-1)?.at).toEqual(to);
  });
});

describe('sharing the processor', () => {
  it('gives each a turn and sends the unfinished to the back', () => {
    const slices = roundRobin([{ id: 'A', needs: 5, arrives: 0 }, { id: 'B', needs: 2, arrives: 0 }, { id: 'C', needs: 3, arrives: 1 }], 2);
    expect(slices.map((s) => s.run)).toEqual(['A', 'B', 'C', 'A', 'C', 'A', null]);
    expect(slices.at(-1)).toMatchObject({ at: 10, done: ['B', 'C', 'A'] });
  });
  it('waits when nothing has arrived, and becomes first come first served with a long turn', () => {
    expect(roundRobin([{ id: 'A', needs: 1, arrives: 2 }], 2).map((s) => s.run)).toEqual([null, null, 'A', null]);
    expect(roundRobin([{ id: 'A', needs: 5, arrives: 0 }, { id: 'B', needs: 2, arrives: 0 }], 99).map((s) => s.run)).toEqual(['A', 'B', null]);
  });
});

describe('who may', () => {
  const rule = (who: string, kind: Rule['kind'], right: Rule['right'], inherited = false): Rule => ({ who, kind, right, inherited });
  const may = (groups: string[], rules: Rule[]) => effective(groups, rules).filter((v) => v.may).map((v) => v.right);
  it('adds up what the groups allow, and a denial wins', () => {
    expect(may(['Sara', 'Students', 'Editors'], [rule('Students', 'allow', 'read'), rule('Editors', 'allow', 'write')])).toEqual(['read', 'write']);
    expect(may(['Sara', 'Students', 'Editors'], [rule('Students', 'deny', 'write'), rule('Editors', 'allow', 'full')])).toEqual(['read']);
    expect(may(['Sara', 'Students'], [rule('Students', 'deny', 'read'), rule('Sara', 'allow', 'full')])).toEqual([]);
  });
  it('lets a direct permission stand before an inherited denial', () => { expect(may(['Sara', 'Students'], [rule('Students', 'deny', 'write', true), rule('Sara', 'allow', 'write')])).toEqual(['read', 'write']); });
  it('gives nothing to whom no rule names', () => { expect(may(['Omar'], [rule('Students', 'allow', 'full')])).toEqual([]); });
  it('takes the narrower of the two doors over a network', () => {
    const local = effective(['Sara'], [rule('Sara', 'allow', 'full')]);
    expect(overNetwork(local, 'read').filter((v) => v.may).map((v) => v.right)).toEqual(['read']);
    expect(overNetwork(local, null).some((v) => v.may)).toBe(false);
  });
});
