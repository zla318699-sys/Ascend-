import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetDevice, writeDevice } from '@/api/offline';
import { setSpace } from '@/api/space';
import { outbox, type Review } from './outbox';

const answer = (client_id: string): Review => ({ card_id: '0191f0aa-0000-7000-8000-000000000001', client_id, grade: 3, reviewed_at: '2026-12-25T10:00:00Z', response_ms: 900 });
const sent: string[][] = [];
let online = true;
vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
  if (!online) throw new TypeError('no network');
  sent.push((JSON.parse(String(init.body)) as { reviews: Review[] }).reviews.map((r) => r.client_id));
  return new Response(JSON.stringify({ results: [] }), { status: 200 });
});

describe('answers that wait for a network', () => {
  beforeEach(async () => { await forgetDevice(null); sent.length = 0; online = true; });
  it('wait for the space they were given in', async () => {
    setSpace('home');
    online = false;
    expect(await outbox.add(answer('at-home'))).toEqual({ sent: false, waiting: 1 });
    online = true;
    setSpace('school');
    expect(await outbox.waiting()).toBe(0);
    expect(await outbox.flush()).toEqual({ sent: true, waiting: 0 });
    expect(sent).toEqual([]);
    setSpace('home');
    await outbox.flush();
    expect(sent).toEqual([['at-home']]);
  });
  it('from before the spaces were told apart are not forgotten', async () => {
    await writeDevice('reviews.waiting', [answer('old')]);
    setSpace('home');
    expect(await outbox.waiting()).toBe(1);
    await outbox.flush();
    expect(sent).toEqual([['old']]);
    expect(await outbox.waiting()).toBe(0);
  });
});
