import { describe, expect, it } from 'vitest';
import { minuteTicks } from './ticks';

describe('minutes axis', () => {
  it('uses round steps that cover the longest day', () => {
    expect(minuteTicks(0)).toEqual([0, 10, 20, 30]);
    expect(minuteTicks(44)).toEqual([0, 15, 30, 45]);
    expect(minuteTicks(50)).toEqual([0, 20, 40, 60]);
    expect(minuteTicks(100)).toEqual([0, 60, 120]);
    expect(minuteTicks(190)).toEqual([0, 120, 240]);
  });
  it('never needs more than five marks', () => {
    for (let top = 0; top <= 1440; top += 7) expect(minuteTicks(top).length).toBeLessThanOrEqual(5);
  });
});
