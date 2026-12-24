import { describe, expect, it } from 'vitest';
import { boot, missing, NEEDS, PIECES, TROUBLES, type Piece } from './build';

describe('putting a computer together', () => {
  it('asks for what a piece stands on', () => {
    expect(missing([], 'cooler')).toEqual(['cpu']);
    expect(missing(['cpu'], 'cooler')).toEqual([]);
    expect(missing(['cpu', 'board'], 'cables')).toEqual(['psu', 'storage']);
  });
  it('can always be finished, whatever goes in first', () => {
    for (const first of PIECES.filter((p) => NEEDS[p].length === 0)) {
      const done: Piece[] = [first];
      while (done.length < PIECES.length) { const next = PIECES.find((p) => !done.includes(p) && missing(done, p).length === 0); expect(next).toBeDefined(); done.push(next!); }
      expect(boot(done)).toBe('good');
    }
  });
  it('fails the way a real one does', () => {
    const but = (p: Piece) => boot(PIECES.filter((x) => x !== p));
    expect({ psu: but('psu'), cpu: but('cpu'), ram: but('ram'), cooler: but('cooler'), gpu: but('gpu'), storage: but('storage') }).toEqual({ psu: 'dead', cpu: 'spin', ram: 'beep', cooler: 'hot', gpu: 'blank', storage: 'nodisk' });
  });
});

describe('finding a fault', () => {
  it('has one cause, one look that finds it, and a quick look that points to the way', () => {
    for (const t of TROUBLES) {
      expect(t.causes.filter((c) => c.id === t.cause)).toHaveLength(1);
      expect(t.looks.filter((l) => l.clue === 'found')).toHaveLength(1);
      // The quickest check is never the one that takes the computer apart.
      expect(Math.min(...t.looks.map((l) => l.cost))).toBe(1);
      expect(new Set(t.looks.map((l) => l.id)).size).toBe(t.looks.length);
    }
  });
});
