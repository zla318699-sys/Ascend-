import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, OfflineError } from './client';
import { sendFile, WHOLE } from './send-file';

const PART = 1_000_000;
const AT_ONCE = [0, 0, 0, 0];
const json = (status: number, body: unknown) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const file = (size: number) => new File([new Uint8Array(size).map((_, i) => i % 251)], 'notes.pdf', { type: 'application/pdf' });

/** Takes parts the way the server does. `trouble` may answer a request in its place. */
function server(trouble: (call: string, times: number) => Response | Error | undefined = () => undefined) {
  const calls: string[] = [], parts = new Map<number, Uint8Array>(), seen = new Map<string, number>();
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    const call = `${init.method} ${url.replace('/api/v1', '')}`;
    calls.push(call);
    seen.set(call, (seen.get(call) ?? 0) + 1);
    const wrong = trouble(call, seen.get(call)!);
    if (wrong instanceof Error) throw wrong;
    if (wrong) return wrong;
    if (call.endsWith('/uploads')) return json(201, { id: 'u1', part_size: PART, parts: Math.ceil((JSON.parse(init.body as string) as { size: number }).size / PART) });
    const number = /parts\/(\d+)$/.exec(url)?.[1];
    if (number) { parts.set(Number(number), new Uint8Array(await (init.body as Blob).arrayBuffer())); return json(204, null); }
    return json(201, { id: 'd1', status: 'queued' });
  }));
  return { calls, whole: () => [...parts.entries()].sort(([a], [b]) => a - b).flatMap(([, data]) => [...data]) };
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('a file on its way to the library', () => {
  it('goes in one request when it is small', async () => {
    const { calls } = server();
    await expect(sendFile('s1', file(500), 'exam', () => undefined, AT_ONCE)).resolves.toMatchObject({ id: 'd1' });
    expect(calls).toEqual(['POST /subjects/s1/documents']);
  });
  it('goes in parts when it is large, and says how far it is', async () => {
    const { calls, whole } = server();
    const told: number[] = [];
    const large = file(WHOLE + 1);
    await sendFile('s1', large, 'study_guide', (done) => told.push(done), AT_ONCE);
    expect(calls[0]).toBe('POST /subjects/s1/uploads');
    expect(calls.at(-1)).toBe('POST /uploads/u1/finish');
    const arrived = whole(), before = new Uint8Array(await large.arrayBuffer());
    expect(arrived.length === before.length && arrived.every((byte, i) => byte === before[i])).toBe(true);
    expect(told.at(-1)).toBe(1);
    expect(told).toEqual([...told].sort((a, b) => a - b));
  });
  it('sends a part again when the network or the server failed', async () => {
    const { calls } = server((call, times) => (call.endsWith('parts/1') && times === 1 ? new TypeError('cut') : call.endsWith('parts/2') && times < 3 ? json(503, null) : undefined));
    await expect(sendFile('s1', file(WHOLE + 1), 'exam', () => undefined, AT_ONCE)).resolves.toMatchObject({ id: 'd1' });
    expect(calls.filter((c) => c.endsWith('parts/1'))).toHaveLength(2);
    expect(calls.filter((c) => c.endsWith('parts/2'))).toHaveLength(3);
    expect(calls.filter((c) => c.endsWith('parts/3'))).toHaveLength(1);
  });
  it('asks again to finish when that answer was lost', async () => {
    const { calls } = server((call, times) => (call.endsWith('/finish') && times === 1 ? new TypeError('cut') : undefined));
    await expect(sendFile('s1', file(WHOLE + 1), 'exam', () => undefined, AT_ONCE)).resolves.toMatchObject({ id: 'd1' });
    expect(calls.filter((c) => c.endsWith('/finish'))).toHaveLength(2);
  });
  it('gives up when the network does not come back', async () => {
    server((call) => (call.includes('parts/') ? new TypeError('cut') : undefined));
    await expect(sendFile('s1', file(WHOLE + 1), 'exam', () => undefined, AT_ONCE)).rejects.toBeInstanceOf(OfflineError);
  });
  it('does not repeat what the server refused', async () => {
    const { calls } = server((call) => (call.endsWith('parts/0') ? json(422, { code: 'not_a_pdf', title: 'x', status: 422 }) : undefined));
    const sent = sendFile('s1', file(WHOLE + 1), 'exam', () => undefined, AT_ONCE);
    await expect(sent).rejects.toBeInstanceOf(ApiError);
    await expect(sent).rejects.toMatchObject({ code: 'not_a_pdf' });
    expect(calls.filter((c) => c.includes('parts/'))).toHaveLength(1);
  });
});
