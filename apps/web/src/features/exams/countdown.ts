/** `at` is performance.now() when the server said how much is left. A wrong device clock changes nothing. */
export interface Anchor { remaining: number; at: number }
export const secondsLeft = ({ remaining, at }: Anchor, now: number): number => Math.max(0, Math.ceil(remaining - (now - at) / 1000));
