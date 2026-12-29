import { api, OfflineError } from '@/api/client';
import { dropDevice, readDevice, writeDevice } from '@/api/offline';
import { inSpace, inSpaceOf, WAITING as KEY } from '@/api/space';
import type { Schemas } from '@/api/types';
import { takeOut } from './pack';

export type Review = Schemas['ReviewIn'];
interface Store { read: () => Promise<Review[]>; write: (list: Review[]) => Promise<void> }
export interface Sent { sent: boolean; waiting: number }

/**
 * Reviews wait here until the server confirms them. Each carries its own id, so
 * sending one twice counts once.
 */
export function createOutbox(store: Store, send: (batch: Review[]) => Promise<unknown>) {
  let line: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
    const next = line.then(work, work);
    line = next.catch(() => undefined);
    return next;
  };
  const flush = async (): Promise<Sent> => {
    const batch = await store.read();
    if (batch.length === 0) return { sent: true, waiting: 0 };
    try {
      await send(batch.slice(0, 300));
    } catch (error) {
      if (error instanceof OfflineError) return { sent: false, waiting: batch.length };
      throw error;
    }
    const done = new Set(batch.slice(0, 300).map((r) => r.client_id));
    const left = (await store.read()).filter((r) => !done.has(r.client_id));
    await store.write(left);
    return left.length > 0 ? flush() : { sent: true, waiting: 0 };
  };
  return {
    add: (review: Review) => inTurn(async () => { await store.write([...(await store.read()), review]); return flush(); }),
    flush: () => inTurn(flush),
    waiting: async () => (await store.read()).length,
  };
}

async function read(): Promise<Review[]> {
  const own = (await readDevice<Review[]>(inSpace(KEY))) ?? [];
  // Before spaces were told apart there was one list. What still waits there goes with the first space that asks.
  const old = await readDevice<Review[]>(KEY);
  if (!old) return own;
  await writeDevice(inSpace(KEY), [...old, ...own]);
  await dropDevice(KEY);
  return [...old, ...own];
}
/** Each space has its own list. An answer from one that is sent to another counts for nothing there, and would be lost. */
export const outbox = createOutbox(
  { read, write: (list) => writeDevice(inSpace(KEY), list) },
  async (reviews) => { await api.post('/reviews', { reviews }); await takeOut(reviews.map((r) => r.card_id)); },
);

/** The cards that were reviewed here and that the server does not know of yet. To it they are still due. */
export const reviewedHere = async (): Promise<ReadonlySet<string>> => new Set((await read()).map((r) => r.card_id));

/**
 * Sends what waits in this space, for as long as somebody would wait for it, and then says how many answers would be lost
 * if this device were cleared now. Those of another space can only be sent from there.
 */
export async function settle(spaces: readonly string[]): Promise<number> {
  if ((await outbox.waiting()) > 0) await Promise.race([outbox.flush().catch(() => undefined), new Promise((done) => setTimeout(done, 6000))]);
  const left = await Promise.all(spaces.map((id) => readDevice<Review[]>(inSpaceOf(id, KEY))));
  return left.reduce((sum, list) => sum + (list?.length ?? 0), 0);
}

/** The cards of one idea before the others: somebody pressed on it to come here. */
export const ideaFirst = <T extends { concept_id?: string | null }>(cards: T[], idea: string | null): T[] =>
  idea ? [...cards.filter((c) => c.concept_id === idea), ...cards.filter((c) => c.concept_id !== idea)] : cards;

export const dueNow = <T extends { id: string; due_at: string }>(cards: T[], done: ReadonlySet<string>, now: Date): T[] =>
  cards.filter((c) => !done.has(c.id) && new Date(c.due_at) <= now);
