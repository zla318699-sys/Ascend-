import { dropDevice, readDevice, writeDevice } from '@/api/offline';

/** Seconds. */
export const REST = 5 * 60;
/** How long after its end a break is still spoken of. Later than that, coming back is simply coming back. */
const STALE = 15 * 60;

/** A break as the device keeps it: when it ends, or how much is left while it waits. The minutes are those of the sitting before it. */
export interface Break { minutes: number; until: number; left?: number | undefined }

export const begin = (minutes: number, now: number): Break => ({ minutes, until: now + REST * 1000 });
/** Told from the clock on the wall, so a closed page or a sleeping phone changes nothing. */
export const leftOf = (b: Break, now: number) => Math.max(0, Math.min(REST, b.left ?? (b.until - now) / 1000));
export const pause = (b: Break, now: number): Break => ({ ...b, left: leftOf(b, now) });
export const resume = (b: Break, now: number): Break => ({ minutes: b.minutes, until: now + leftOf(b, now) * 1000 });
export const over = (b: Break, now: number) => leftOf(b, now) <= 0;

const KEY = 'rest';
export async function readBreak(now: number): Promise<Break | null> {
  const kept = await readDevice<Break>(KEY);
  if (!kept) return null;
  if (kept.left === undefined && now - kept.until > STALE * 1000) { await dropDevice(KEY); return null; }
  return kept;
}
export const keepBreak = (b: Break | null) => (b ? writeDevice(KEY, b) : dropDevice(KEY));
/** Breathing along with it is a choice that stays with the device. */
export const readAlong = async () => (await readDevice<boolean>('rest.along')) ?? true;
export const keepAlong = (on: boolean) => writeDevice('rest.along', on);
