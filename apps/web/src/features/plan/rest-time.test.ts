import { describe, expect, it } from 'vitest';
import { begin, leftOf, over, pause, REST, resume } from './rest-time';

describe('a break', () => {
  const b = begin(25, 1_000_000);
  it('is told from its end, whatever happened in between', () => {
    expect(leftOf(b, 1_000_000)).toBe(REST);
    expect(leftOf(b, 1_000_000 + 90_000)).toBe(REST - 90);
    expect(over(b, 1_000_000 + REST * 1000)).toBe(true);
    expect(leftOf(b, 1_000_000 + 9e9)).toBe(0);
  });
  it('waits when asked, for as long as it takes, and goes on with what was left', () => {
    const waiting = pause(b, 1_000_000 + 60_000);
    expect(leftOf(waiting, 1_000_000 + 9e9)).toBe(REST - 60);
    expect(leftOf(resume(waiting, 5_000_000), 5_000_000 + 10_000)).toBe(REST - 70);
  });
  it('is never longer than a break, also when the clock of the device was put back', () => {
    expect(leftOf(b, 0)).toBe(REST);
  });
});
