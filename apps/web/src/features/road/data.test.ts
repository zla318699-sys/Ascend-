import 'fake-indexeddb/auto';
import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetDevice } from '@/api/offline';
import { setSpace } from '@/api/space';
import { readPack } from '@/features/review/pack';
import { queueQuery } from './data';

const card = (id: string, due_at = '2026-12-25T10:00:00Z') => ({ id, concept_id: `idea-${id}`, due_at, front: '', back: '' });
let cards = [card('one'), card('two')];
let online = true;
let slow: Promise<void> | null = null;
const asked: string[] = [];
vi.stubGlobal('fetch', async (path: string) => {
  if (!online) throw new TypeError('no network');
  const at = path.replace(/.*\/reviews\//, '').replace(/\?.*/, '');
  asked.push(at);
  if (at === 'queue') await slow;
  return new Response(JSON.stringify({ due: cards.length, next_due_at: null, cards, ...(at === 'pack' ? { sealed: Object.fromEntries(cards.map((c) => [c.id, 'e30='])) } : {}) }), { status: 200 });
});
const visit = async () => { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); return (await client.fetchQuery(queueQuery)).cards.map((c) => c.id); };
const held = () => vi.waitFor(async () => { const pack = await readPack(); if (!pack) throw new Error('not yet'); return pack.cards.map((c) => c.id); });

describe('the cards that the road knows of', () => {
  beforeEach(async () => { await forgetDevice(null); setSpace('home'); online = true; slow = null; cards = [card('one'), card('two')]; asked.length = 0; });
  it('lie on the device after the first page alone, so a review can begin without a network', async () => {
    expect(await visit()).toEqual(['one', 'two']);
    expect(await held()).toEqual(['one', 'two']);
    online = false;
    expect(await visit()).toEqual(['one', 'two']);
  });
  it('are asked for once, and again only when they are others', async () => {
    await visit(); await held();
    // In another order they are the same ones.
    cards = [card('two'), card('one')];
    await visit();
    expect(asked).toEqual(['queue', 'pack', 'queue']);
    cards = [card('two'), card('three')];
    await visit();
    await vi.waitFor(async () => { expect((await readPack())?.cards.map((c) => c.id)).toEqual(['two', 'three']); });
    cards = [card('two', '2026-12-29T10:00:00Z'), card('three')];
    await visit();
    await vi.waitFor(() => { expect(asked.filter((a) => a === 'pack')).toHaveLength(3); });
  });
  it('are those of the last visit while the server is slow, and the page does not wait for it', async () => {
    await visit(); await held();
    let answer = () => {};
    slow = new Promise((done) => { answer = done; });
    const began = performance.now();
    expect(await visit()).toEqual(['one', 'two']);
    expect(performance.now() - began).toBeLessThan(1500);
    answer();
  });
});
