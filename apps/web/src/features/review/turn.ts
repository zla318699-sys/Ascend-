import { api, OfflineError } from '@/api/client';
import type { Schemas } from '@/api/types';
import { reviewedHere } from './outbox';
import { readPack, renewPack, type Pack } from './pack';

export type Queue = Schemas['QueueOut'];
export type QueueCard = Schemas['QueueCard'];
export type Turned = Schemas['TurnOut'];
type Back = Pick<Turned, 'back' | 'sources' | 'again'>;
export type How = Schemas['TurnIn']['how'];

/** Opens what the server closed for a day without a network: each byte joined with the card's own id once more. */
export function unseal(id: string, sealed: string): Back {
  const key = Uint8Array.from(id.replaceAll('-', '').match(/../g) ?? [], (pair) => parseInt(pair, 16));
  const inside = Uint8Array.from(atob(sealed), (c, i) => c.charCodeAt(0) ^ key[i % 16]!);
  return JSON.parse(new TextDecoder().decode(inside)) as Back;
}

/** The questions that are due. Without a network, those that were put aside for such a day. */
async function asked(): Promise<Queue> {
  try {
    return await api.get<Queue>('/reviews/queue', { horizon_days: 2, limit: 200 });
  } catch (error) {
    const kept = error instanceof OfflineError ? await readPack() : undefined;
    if (kept) return kept;
    throw error;
  }
}

/** Without those that were reviewed and wait for the network: nobody is asked twice because the page was left, or the app closed. */
const unanswered = async (queue: Queue): Promise<Queue> => { const over = await reviewedHere(); return { ...queue, cards: queue.cards.filter((c) => !over.has(c.id)) }; };
export const loadQueue = async (): Promise<Queue> => unanswered(await asked());
/** Those that lie on this device, if there are any. */
export const heldQueue = async (): Promise<Queue | undefined> => { const pack = await readPack(); return pack && unanswered(pack); };

/** Two days of cards go to the device, past the page and not through it. A failure is not worth a word: the next visit tries again. */
export const packForTheRoad = async (): Promise<void> => { try { await renewPack(() => api.get<Pack>('/reviews/pack')); } catch { /* there is no network, or not any more */ } };

const names = (cards: QueueCard[]) => cards.map((c) => `${c.id} ${c.due_at} ${c.front}`).sort().join();
/** The same, for a page that only shows what waits: it asks for them when those that lie here are not the ones of `queue`. */
export const packAnew = async ({ cards }: Queue): Promise<void> => { const held = await heldQueue(); if (!held || names(held.cards) !== names(cards)) await packForTheRoad(); };

/** The other side of a card, after an attempt or an honest "I forgot". Without a network it comes from the pack, and nothing is compared. */
export async function turnCard(id: string, how: How, text: string): Promise<Turned> {
  try {
    return await api.post<Turned>(`/cards/${id}/turn`, { how, text });
  } catch (error) {
    const sealed = error instanceof OfflineError ? (await readPack())?.sealed[id] : undefined;
    if (!sealed) throw error;
    const back = unseal(id, sealed);
    return { ...back, again: how === 'forgot' ? back.again : '', check: null };
  }
}
