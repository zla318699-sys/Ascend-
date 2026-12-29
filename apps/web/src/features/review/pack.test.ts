import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetDevice } from '@/api/offline';
import { setSpace } from '@/api/space';
import { outbox, type Review } from './outbox';
import { loadQueue, packForTheRoad } from './turn';

const card = (id: string) => ({ id, concept_id: `idea-${id}`, due_at: '2026-12-25T10:00:00Z', front: '', back: '' });
const PACK = { due: 2, next_due_at: null, cards: [card('one'), card('two')], sealed: { one: 'e30=', two: 'e30=' } };
const review = (card_id: string, client_id = card_id): Review => ({ card_id, client_id, grade: 3, reviewed_at: '2026-12-25T10:00:00Z', response_ms: 900 });
let online = true;
let refuses = false;
let slow: Promise<void> | null = null;
vi.stubGlobal('fetch', async (path: string) => {
  if (!online) throw new TypeError('no network');
  if (path.endsWith('/reviews/pack')) await slow;
  if (path.endsWith('/reviews/pack')) return new Response(JSON.stringify(PACK), { status: 200 });
  return new Response(JSON.stringify(refuses ? { code: 'server', message: '' } : { results: [] }), { status: refuses ? 500 : 200 });
});
const asked = async () => (await loadQueue()).cards.map((c) => c.id);

describe('the cards that lie on the device for a day without a network', () => {
  beforeEach(async () => { await forgetDevice(null); setSpace('home'); online = true; refuses = false; await packForTheRoad(); });
  it('are without those that were reviewed and sent, so nobody is asked twice', async () => {
    await outbox.add(review('one'));
    online = false;
    expect(await asked()).toEqual(['two']);
  });
  it('are without those that were reviewed there and sent later', async () => {
    online = false;
    await outbox.add(review('two'));
    expect(await asked()).toEqual(['one']);
    online = true;
    await outbox.flush();
    online = false;
    expect(await asked()).toEqual(['one']);
  });
  it('are without one that was reviewed while they were on their way', async () => {
    let arrive = () => {};
    slow = new Promise((done) => { arrive = done; });
    const coming = packForTheRoad();
    await outbox.add(review('one'));
    arrive();
    await coming;
    slow = null;
    online = false;
    expect(await asked()).toEqual(['two']);
  });
  it('stay as they are when the server has not taken the review', async () => {
    refuses = true;
    await expect(outbox.add(review('one'))).rejects.toThrow();
    online = false;
    // It still waits on the device, so it is not asked again either.
    expect(await asked()).toEqual(['two']);
    expect(await outbox.waiting()).toBe(1);
  });
});
