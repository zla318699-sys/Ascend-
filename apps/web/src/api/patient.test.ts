import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, OfflineError } from './client';
import { PATIENCE, patiently } from './patient';

const KEY = ['today'];
/** An answer that comes when the test says so. */
function later<T>() {
  let give!: (value: T) => void, fail!: (error: unknown) => void;
  const answer = new Promise<T>((yes, no) => { give = yes; fail = no; });
  return { answer, give, fail };
}
/** What a page shows that asks once. */
function page(ask: () => Promise<string | null>, remembered: () => Promise<string | null | undefined>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const seen: (string | null | undefined)[] = [];
  const watching = new QueryObserver(client, { queryKey: KEY, queryFn: () => patiently(client, KEY, ask(), remembered) });
  watching.subscribe((result) => { if (seen.at(-1) !== result.data) seen.push(result.data); });
  return { client, seen, now: () => watching.getCurrentResult() };
}
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('a server that has to wake up', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('does not keep the page waiting: what the device remembers comes first, then the answer', async () => {
    const server = later<string>();
    const { seen } = page(() => server.answer, async () => 'yesterday');
    await pass(PATIENCE - 1);
    expect(seen).toEqual([]);
    await pass(2);
    expect(seen).toEqual(['yesterday']);
    server.give('today');
    await pass(1);
    expect(seen).toEqual(['yesterday', 'today']);
  });

  it('shows only the answer when it comes in time', async () => {
    const remembered = vi.fn(async () => 'yesterday');
    const { seen } = page(async () => 'today', remembered);
    await pass(5000);
    expect(seen).toEqual(['today']);
    expect(remembered).not.toHaveBeenCalled();
  });

  it('is waited for when the device remembers nothing', async () => {
    const server = later<string>();
    const { seen, now } = page(() => server.answer, async () => undefined);
    await pass(5000);
    expect([seen, now().isPending]).toEqual([[], true]);
    server.give('today');
    await pass(1);
    expect(seen).toEqual(['today']);
  });

  it('can say that nobody is signed in, over a remembered person, and the other way round', async () => {
    for (const [known, truth] of [['me', null], [null, 'me']] as const) {
      const server = later<string | null>();
      const { seen } = page(() => server.answer, async () => known);
      await pass(PATIENCE + 1);
      server.give(truth);
      await pass(1);
      expect(seen).toEqual([known, truth]);
    }
  });

  it('does not bring back what was replaced while it woke', async () => {
    const server = later<string>();
    const { client, now } = page(() => server.answer, async () => 'yesterday');
    await pass(PATIENCE + 1);
    client.setQueryData(KEY, 'just chosen');
    server.give('old');
    await pass(1);
    expect(now().data).toBe('just chosen');
  });

  it('keeps one page waiting, and not the next one too', async () => {
    const server = later<string>();
    const first = page(() => server.answer, async () => 'me');
    await pass(PATIENCE + 1);
    const second = page(() => server.answer, async () => 'plan');
    await pass(1);
    expect([first.seen, second.seen]).toEqual([['me'], ['plan']]);
    server.give('done');
    await pass(1);
    const third = page(() => later<string>().answer, async () => 'plan');
    await pass(PATIENCE - 1);
    expect(third.seen).toEqual([]);
  });

  it('says so when it fails after all', async () => {
    let times = 0;
    const server = later<string>();
    const { now } = page(() => { times += 1; return times === 1 ? server.answer : Promise.reject(new ApiError({ code: 'server', title: 'x', status: 503 })); }, async () => 'yesterday');
    await pass(PATIENCE + 1);
    server.fail(new ApiError({ code: 'server', title: 'x', status: 503 }));
    await pass(1);
    expect([now().isError, now().data]).toEqual([true, 'yesterday']);
  });

  it('is not needed without a network, unless nothing is remembered', async () => {
    const offline = () => Promise.reject(new OfflineError());
    const known = page(offline, async () => 'yesterday'), unknown = page(offline, async () => undefined), guest = page(offline, async () => null);
    await pass(1);
    expect(known.seen).toEqual(['yesterday']);
    expect([unknown.now().isError, guest.now().isError]).toEqual([true, true]);
  });
});
