import { describe, expect, it } from 'vitest';
import { secondsLeft } from './countdown';

describe('exam countdown', () => {
  it('counts from the moment the server answered, not from the clock of the device', () => {
    expect(secondsLeft({ remaining: 600, at: 1000 }, 1000)).toBe(600);
    expect(secondsLeft({ remaining: 600, at: 1000 }, 61_000)).toBe(540);
  });
  it('stops at zero', () => {
    expect(secondsLeft({ remaining: 5, at: 0 }, 60_000)).toBe(0);
  });
});
