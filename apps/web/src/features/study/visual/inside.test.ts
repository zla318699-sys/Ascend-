import { describe, expect, it } from 'vitest';
import { ASKED, flatRect, PARTS, partOf, VIEW, type Part } from './inside';

const overlap = (a: Part, b: Part) => {
  const [p, q] = [flatRect(a), flatRect(b)];
  return p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
};

describe('inside the computer', () => {
  it('asks about every part once, in another order than the list', () => {
    expect([...ASKED].sort()).toEqual(PARTS.map((p) => p.id).sort());
    expect(ASKED).not.toEqual(PARTS.map((p) => p.id));
  });
  it('gives each part its own sign, or the question would have two answers', () => {
    expect(new Set(PARTS.map((p) => p.sign[0])).size).toBe(PARTS.length);
  });
  it('puts the parts on the board side by side, and the power supply next to it', () => {
    const onBoard = PARTS.filter((p) => p.id !== 'board' && p.id !== 'power');
    for (const a of onBoard) {
      expect(overlap(a, partOf('board')), a.id).toBe(true);
      for (const b of onBoard) if (a !== b) expect(overlap(a, b), `${a.id} and ${b.id}`).toBe(false);
    }
    expect(overlap(partOf('power'), partOf('board'))).toBe(false);
  });
  it('keeps everything inside the picture', () => {
    for (const p of PARTS) {
      const r = flatRect(p);
      expect(r.x >= VIEW.x && r.y >= VIEW.z && r.x + r.width <= VIEW.x + VIEW.w && r.y + r.height <= VIEW.z + VIEW.d, p.id).toBe(true);
    }
  });
});
