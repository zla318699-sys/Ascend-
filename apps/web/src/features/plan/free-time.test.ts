import { describe, expect, it } from 'vitest';
import { freeTime } from './free-time';

const slot = (start_minute: number, end_minute: number) => ({ start_minute, end_minute });

describe('a new time in the week', () => {
  it('starts in the evening on an empty day', () => expect(freeTime([])).toEqual(slot(1080, 1200)));
  it('never lands on a time that is already there', () => {
    for (const day of [[slot(1080, 1200)], [slot(540, 960), slot(1080, 1410)], [slot(0, 1380)], [slot(1000, 1100), slot(1150, 1250)]]) {
      const next = freeTime(day);
      expect(next.end_minute).toBeGreaterThan(next.start_minute);
      expect(next.end_minute).toBeLessThanOrEqual(1440);
      expect(day.every((s) => next.end_minute <= s.start_minute || next.start_minute >= s.end_minute)).toBe(true);
    }
  });
});
