import { readDevice, writeDevice } from '@/api/offline';
import { inSpace } from '@/api/space';
import type { Schemas } from '@/api/types';

/** Two days of cards that lie on the device for a day without a network, each with its other side sealed. */
export type Pack = Schemas['PackOut'];
const KEY = 'reviews.pack';
/** When the server took a review of a card. A pack that was on its way at that moment does not know of it. */
const taken = new Map<string, number>();

export const readPack = () => readDevice<Pack>(inSpace(KEY));

/** For the space of the moment it is asked in, also when the answer comes later. */
export async function renewPack(ask: () => Promise<Pack>): Promise<void> {
  const [key, since] = [inSpace(KEY), performance.now()];
  const pack = await ask();
  await writeDevice(key, { ...pack, cards: pack.cards.filter((c) => (taken.get(c.id) ?? -1) < since) });
}

/** What the server has taken as reviewed is not due any more. It comes back with the next pack, on its new day. */
export async function takeOut(cards: string[]): Promise<void> {
  const key = inSpace(KEY);
  for (const id of cards) taken.set(id, performance.now());
  const pack = await readPack();
  if (pack?.cards.some((c) => cards.includes(c.id))) await writeDevice(key, { ...pack, cards: pack.cards.filter((c) => !cards.includes(c.id)) });
}
