import { describe, expect, it } from 'vitest';
import { secondsLeft, spokenMinutes } from './countdown';

describe('exam countdown', () => {
  it('counts from the moment the server answered, not from the clock of the device', () => {
    expect(secondsLeft({ remaining: 600, at: 1000 }, 1000)).toBe(600);
    expect(secondsLeft({ remaining: 600, at: 1000 }, 61_000)).toBe(540);
  });
  it('stops at zero', () => {
    expect(secondsLeft({ remaining: 5, at: 0 }, 60_000)).toBe(0);
  });
});

describe('what is said aloud while the exam runs', () => {
  it('speaks at ten minutes and at one, and is quiet otherwise', () => {
    expect(spokenMinutes(1200, 900)).toBeNull();
    expect(spokenMinutes(1200, 600)).toBe(10);
    expect(spokenMinutes(1200, 61)).toBe(10);
    expect(spokenMinutes(1200, 60)).toBe(1);
    expect(spokenMinutes(1200, 0)).toBe(1);
  });
  it('does not say ten minutes to someone who comes back with five left', () => {
    expect(spokenMinutes(300, 290)).toBeNull();
    expect(spokenMinutes(300, 55)).toBe(1);
  });
});
