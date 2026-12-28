import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, OfflineError, setCsrf, whenLost } from './client';
import { setSpace } from './space';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const stale = () => json(403, { code: 'csrf', title: 'out of date', status: 403 });

/** A server that accepts only the token "fresh". */
function server({ me = () => json(200, { csrf_token: 'fresh' }), always = false } = {}) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    const token = ((init.headers ?? {}) as Record<string, string>)['X-CSRF-Token'] ?? '';
    calls.push(`${init.method} ${url} ${token}`.trim());
    if (url.endsWith('/auth/me')) return me();
    return always || token !== 'fresh' ? stale() : json(200, { ok: true });
  }));
  return calls;
}
afterEach(() => { vi.unstubAllGlobals(); setCsrf(''); setSpace(null); whenLost(() => {}); });

describe('requests that change something', () => {
  it('ask for a new token once when theirs is old, then go through', async () => {
    const calls = server();
    setCsrf('old');
    await expect(api.post('/reviews', { a: 1 })).resolves.toEqual({ ok: true });
    expect(calls).toEqual(['POST /api/v1/reviews old', 'GET /api/v1/auth/me', 'POST /api/v1/reviews fresh']);
  });
  it('share one token request when several fail together', async () => {
    const calls = server();
    await Promise.all([api.post('/a'), api.post('/b'), api.put('/c', {})]);
    expect(calls.filter((c) => c.includes('/auth/me'))).toHaveLength(1);
  });
  it('do not try for ever', async () => {
    const calls = server({ always: true });
    setCsrf('old');
    await expect(api.post('/a')).rejects.toBeInstanceOf(ApiError);
    expect(calls).toHaveLength(3);
  });
  it('report the refusal when the session itself is over', async () => {
    server({ me: () => json(401, { code: 'signed_out', title: 'x', status: 401 }) });
    await expect(api.post('/a')).rejects.toMatchObject({ code: 'csrf' });
  });
  it('say offline when the network is what failed', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('failed'); }));
    await expect(api.post('/a')).rejects.toBeInstanceOf(OfflineError);
  });
});

describe('where a page is', () => {
  it('is said with every request, except on the way in and out', async () => {
    const said: Record<string, string | undefined> = {};
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => { said[url] = (init.headers as Record<string, string>)['X-Ascend-Space']; return json(200, {}); }));
    await api.get('/subjects');
    setSpace('home');
    await Promise.all([api.get('/notes/changes'), api.put('/notes/1', {}), api.get('/auth/me'), api.post('/auth/switch', {})]);
    expect(said).toEqual({ '/api/v1/subjects': undefined, '/api/v1/notes/changes': 'home', '/api/v1/notes/1': 'home', '/api/v1/auth/me': undefined, '/api/v1/auth/switch': undefined });
  });
  it('is asked again when the session is over or elsewhere, and the asking itself starts nothing', async () => {
    const lost = vi.fn();
    whenLost(lost);
    const answers = { '/api/v1/a': json(401, { code: 'signed_out', status: 401 }), '/api/v1/b': json(409, { code: 'space_changed', status: 409 }), '/api/v1/c': json(404, { code: 'not_found', status: 404 }), '/api/v1/auth/me': json(401, { code: 'signed_out', status: 401 }) };
    vi.stubGlobal('fetch', vi.fn(async (url: keyof typeof answers) => answers[url]));
    for (const [path, times] of [['/a', 1], ['/b', 2], ['/c', 2], ['/auth/me', 2]] as const) { await expect(api.get(path)).rejects.toBeInstanceOf(ApiError); expect(lost, path).toHaveBeenCalledTimes(times); }
  });
});
