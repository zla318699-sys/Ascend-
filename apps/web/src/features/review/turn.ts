import { api, OfflineError } from '@/api/client';
import { readDevice, writeDevice } from '@/api/offline';
import { inSpace } from '@/api/space';
import type { Schemas } from '@/api/types';
import { reviewedHere } from './outbox';

export type Queue = Schemas['QueueOut'];
export type QueueCard = Schemas['QueueCard'];
export type Turned = Schemas['TurnOut'];
type Back = Pick<Turned, 'back' | 'sources' | 'again'>;
export type How = Schemas['TurnIn']['how'];

const PACK = 'reviews.pack';

/** Opens what the server closed for a day without a network: each byte joined with the card's own id once more. */
export function unseal(id: string, sealed: string): Back {
  const key = Uint8Array.from(id.replaceAll('-', '').match(/../g) ?? [], (pair) => parseInt(pair, 16));
  const inside = Uint8Array.from(atob(sealed), (c, i) => c.charCodeAt(0) ^ key[i % 16]!);
  return JSON.parse(new TextDecoder().decode(inside)) as Back;
}

const pack = () => readDevice<Schemas['PackOut']>(inSpace(PACK));

/** The questions that are due. Without a network, those that were put aside for such a day. */
async function asked(): Promise<Queue> {
  try {
    return await api.get<Queue>('/reviews/queue', { horizon_days: 2, limit: 200 });
  } catch (error) {
    const kept = error instanceof OfflineError ? await pack() : undefined;
    if (kept) return kept;
    throw error;
  }
}

/** Without those that were reviewed and wait for the network: nobody is asked twice because the page was left, or the app closed. */
export async function loadQueue(): Promise<Queue> {
  const [queue, over] = await Promise.all([asked(), reviewedHere()]);
  return { ...queue, cards: queue.cards.filter((c) => !over.has(c.id)) };
}

/** Two days of cards go to the device, past the page and not through it. A failure is not worth a word: the next visit tries again. */
export const packForTheRoad = async (): Promise<void> => { const key = inSpace(PACK); try { await writeDevice(key, await api.get<Schemas['PackOut']>('/reviews/pack')); } catch { /* there is no network, or not any more */ } };

/** The other side of a card, after an attempt or an honest "I forgot". Without a network it comes from the pack, and nothing is compared. */
export async function turnCard(id: string, how: How, text: string): Promise<Turned> {
  try {
    return await api.post<Turned>(`/cards/${id}/turn`, { how, text });
  } catch (error) {
    const sealed = error instanceof OfflineError ? (await pack())?.sealed[id] : undefined;
    if (!sealed) throw error;
    const back = unseal(id, sealed);
    return { ...back, again: how === 'forgot' ? back.again : '', check: null };
  }
}
