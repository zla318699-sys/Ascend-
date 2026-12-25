import { describe, expect, it } from 'vitest';
import type { Block, Day } from './blocks';
import { isFree, loadOf, placesFor } from './blocks';

const block = (id: string, day: string, start_minute: number, minutes: number, status: Block['status'] = 'planned'): Block => ({ id, day, start_minute, minutes, kind: 'learn', status, subject_id: null, lesson_id: null, locked: false, reason: 'yours', values: {}, title: '' });
const dayOf = (day: string, gaps: [number, number][], blocks: Block[] = [], free = 0, outside = 0): Day => ({ day, free_minutes: free, planned_minutes: 0, outside_minutes: outside, blocks, gaps: gaps.map(([start_minute, end_minute]) => ({ start_minute, end_minute })) });

describe('a day', () => {
  it('counts what is ahead, what is done and what is left as three things', () => {
    const missed = block('a', '2026-12-26', 540, 40);
    const day = dayOf('2026-12-26', [[1080, 1110], [1130, 1200]], [missed, block('b', '2026-12-26', 1110, 20), block('c', '2026-12-26', 600, 25, 'done')], 120);
    expect(loadOf(day, [missed])).toEqual({ free: 120, planned: 20, left: 100, done: 25, outside: 0 });
  });
});

describe('places for a block', () => {
  const days = [dayOf('2026-12-26', [[601, 630], [700, 800], [900, 960]]), dayOf('2026-12-27', []), dayOf('2026-12-28', [[1080, 1200]])];
  it('takes one from every day before a second from any, and shows them in order', () => {
    expect(placesFor(30, days)).toEqual([{ day: '2026-12-26', start: 700 }, { day: '2026-12-26', start: 900 }, { day: '2026-12-28', start: 1080 }]);
    expect(placesFor(30, days, 2)).toEqual([{ day: '2026-12-26', start: 700 }, { day: '2026-12-28', start: 1080 }]);
  });
  it('begins on a time that people say, and only where the whole block fits', () => {
    expect(placesFor(20, days, 1)).toEqual([{ day: '2026-12-26', start: 605 }]);
    expect(placesFor(121, days)).toEqual([]);
  });
  it('knows what is outside the hours, and does not judge a day that is not shown', () => {
    expect(isFree({ day: '2026-12-28', start: 1090 }, 30, days)).toBe(true);
    expect(isFree({ day: '2026-12-28', start: 1190 }, 30, days)).toBe(false);
    expect(isFree({ day: '2027-01-08', start: 270 }, 30, days)).toBeNull();
  });
  it('counts the place it leaves as free for itself', () => {
    const own = block('x', '2026-12-28', 1050, 30);
    expect(isFree({ day: '2026-12-28', start: 1065 }, 30, days, own)).toBe(true);
    expect(isFree({ day: '2026-12-28', start: 1040 }, 30, days, own)).toBe(false);
  });
});
