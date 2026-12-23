import { describe, expect, it } from 'vitest';
import { byWeek } from './weeks';

const day = (n: number, answers: number, correct: number) => ({ day: `2026-11-${String(n).padStart(2, '0')}`, minutes: 10, answers, correct });

describe('weekly accuracy', () => {
  it('counts whole weeks from the last day back', () => {
    const weeks = byWeek(Array.from({ length: 28 }, (_, i) => day(i + 1, 2, i < 14 ? 1 : 2)));
    expect(weeks.map((w) => w.ratio)).toEqual([0.5, 0.5, 1, 1]);
    expect(weeks.map((w) => w.from)).toEqual(['2026-11-01', '2026-11-08', '2026-11-15', '2026-11-22']);
  });
  it('has no ratio for a week without answers, which is not the same as zero', () => {
    const weeks = byWeek([...Array.from({ length: 7 }, (_, i) => day(i + 1, 0, 0)), ...Array.from({ length: 7 }, (_, i) => day(i + 8, 1, 0))]);
    expect(weeks.map((w) => w.ratio)).toEqual([null, 0]);
  });
});
