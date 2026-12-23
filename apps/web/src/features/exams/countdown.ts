/** `at` is performance.now() when the server said how much is left. A wrong device clock changes nothing. */
export interface Anchor { remaining: number; at: number }
export const secondsLeft = ({ remaining, at }: Anchor, now: number): number => Math.max(0, Math.ceil(remaining - (now - at) / 1000));

/**
 * What a screen reader is told, in minutes: at ten and at one. A clock that spoke every second would cover the
 * question. A moment counts only when it passes while the page is open.
 */
export const spokenMinutes = (atOpen: number, left: number): number | null => [1, 10].find((m) => left <= m * 60 && atOpen > m * 60) ?? null;
