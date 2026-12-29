import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OfflineError } from '@/api/client';
import { createOutbox, dueNow, ideaFirst, type Review } from './outbox';

const review = (id: string): Review => ({ card_id: `card-${id}`, client_id: `review-${id}`, grade: 3, reviewed_at: '2026-12-23T18:00:00Z', response_ms: 900 });
const memory = () => {
  let kept: Review[] = [];
  return { read: async () => kept, write: async (list: Review[]) => { kept = list; }, get kept() { return kept; } };
};

describe('review outbox', () => {
  let store: ReturnType<typeof memory>;
  beforeEach(() => { store = memory(); });

  it('keeps a review until the server has it', async () => {
    const send = vi.fn().mockRejectedValueOnce(new OfflineError()).mockResolvedValue(undefined);
    const outbox = createOutbox(store, send);
    expect(await outbox.add(review('1'))).toEqual({ sent: false, waiting: 1 });
    expect(store.kept).toHaveLength(1);
    expect(await outbox.add(review('2'))).toEqual({ sent: true, waiting: 0 });
    expect(send.mock.calls.at(-1)![0].map((r: Review) => r.client_id)).toEqual(['review-1', 'review-2']);
    expect(store.kept).toEqual([]);
  });

  it('never drops a review added while another is being sent', async () => {
    let release = () => {};
    const send = vi.fn().mockImplementationOnce(() => new Promise<void>((done) => { release = done; })).mockResolvedValue(undefined);
    const outbox = createOutbox(store, send);
    const first = outbox.add(review('1'));
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    const second = outbox.add(review('2'));
    release();
    await Promise.all([first, second]);
    expect(send.mock.calls.flatMap(([list]) => list.map((r: Review) => r.client_id))).toEqual(['review-1', 'review-2']);
    expect(store.kept).toEqual([]);
  });

  it('gives up on a batch the server refuses instead of blocking the next ones', async () => {
    const outbox = createOutbox(store, vi.fn().mockRejectedValue(new Error('422')));
    await expect(outbox.add(review('1'))).rejects.toThrow('422');
    expect(store.kept).toHaveLength(1);
  });
});

describe('what is due', () => {
  const at = (id: string, due_at: string) => ({ id, due_at });
  it('shows due cards that were not reviewed on this device yet', () => {
    const now = new Date('2026-12-23T18:00:00Z');
    const cards = [at('a', '2026-12-23T10:00:00Z'), at('b', '2026-12-24T10:00:00Z'), at('c', '2026-12-22T10:00:00Z')];
    expect(dueNow(cards, new Set(['c']), now).map((c) => c.id)).toEqual(['a']);
  });
});

describe('a review that was asked for by its idea', () => {
  const cards = [{ id: '1', concept_id: 'a' }, { id: '2', concept_id: 'b' }, { id: '3', concept_id: null }, { id: '4', concept_id: 'b' }];
  it('begins with the cards of that idea, and leaves none of the others out', () => { expect(ideaFirst(cards, 'b').map((c) => c.id)).toEqual(['2', '4', '1', '3']); });
  it('keeps the order of the server when no idea was named, or none of its cards is there', () => {
    expect(ideaFirst(cards, null)).toBe(cards);
    expect(ideaFirst(cards, 'gone').map((c) => c.id)).toEqual(['1', '2', '3', '4']);
  });
});
