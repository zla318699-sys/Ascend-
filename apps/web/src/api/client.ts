/** One place for requests: same-origin cookie, CSRF header, the space of the page, typed problems. */
import { spaceNow } from './space';

export interface Problem {
  code: string;
  title: string;
  status: number;
  detail?: string;
  fields?: Record<string, string>;
  extra?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly problem: Problem;
  constructor(problem: Problem) {
    super(problem.title);
    this.name = 'ApiError';
    this.problem = problem;
  }
  get code() { return this.problem.code; }
  get status() { return this.problem.status; }
}
/** The network failed, not the server. */
export class OfflineError extends Error {
  constructor() { super('offline'); this.name = 'OfflineError'; }
}

declare global { interface Window { __early?: Record<string, Promise<Response>> } }
/** An answer that boot.js already asked for. Used once, so a later refresh is a real one. */
function takeEarly(address: string): Promise<Response> | undefined {
  const early = window.__early?.[address];
  if (early) delete window.__early![address];
  return early;
}

let csrf = '';
export const setCsrf = (value: string) => { csrf = value; };
/** Told when an answer says that the session is over, or is in another space than this page. */
let lost = () => {};
export const whenLost = (then: () => void) => { lost = then; };

type Query = Record<string, string | number | boolean | undefined | null>;
export interface Options { query?: Query; body?: unknown; form?: FormData; bytes?: Blob; signal?: AbortSignal }

export const url = (path: string, query?: Query) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  const text = params.toString();
  return `/api/v1${path}${text ? `?${text}` : ''}`;
};

let renewing: Promise<void> | null = null;
/** A page that opened offline, or stayed open for days, holds no valid token. One request brings a new one for everybody waiting. */
const renewCsrf = () => {
  renewing ??= fetch(url('/auth/me'), { method: 'GET', credentials: 'same-origin' })
    .then(async (r) => { if (r.ok) csrf = ((await r.json()) as { csrf_token: string }).csrf_token; }, () => undefined)
    .finally(() => { renewing = null; });
  return renewing;
};

export async function request<T>(method: string, path: string, options: Options = {}, again = false): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (method !== 'GET') headers['X-CSRF-Token'] = csrf;
  const space = spaceNow();
  if (space && !path.startsWith('/auth/')) headers['X-Ascend-Space'] = space;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.bytes) headers['Content-Type'] = 'application/octet-stream';
  let response: Response;
  try {
    response = await ((method === 'GET' && takeEarly(url(path, options.query))) || fetch(url(path, options.query), {
      method, headers, credentials: 'same-origin', signal: options.signal ?? null,
      body: options.form ?? options.bytes ?? (options.body !== undefined ? JSON.stringify(options.body) : null),
    }));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new OfflineError();
  }
  if (response.ok) return (response.status === 204 ? undefined : await response.json()) as T;
  const fallback: Problem = { code: response.status >= 500 ? 'server' : 'http_error', title: response.statusText, status: response.status };
  const problem = await response.json().then((p: Problem) => ({ ...fallback, ...p }), () => fallback);
  if (problem.code === 'csrf' && !again) {
    // A refused token means nothing was done, so sending once more is safe.
    const old = csrf;
    await renewCsrf();
    if (csrf !== old) return request<T>(method, path, options, true);
  }
  // The question who is here is itself what is asked then, so its own answer starts nothing.
  if (path !== '/auth/me' && (problem.status === 401 || problem.code === 'space_changed')) lost();
  throw new ApiError(problem);
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>('GET', path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body: body ?? {} }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body: body ?? {} }),
  delete: <T>(path: string) => request<T>('DELETE', path),
  upload: <T>(path: string, form: FormData) => request<T>('POST', path, { form }),
  send: <T>(path: string, bytes: Blob) => request<T>('PUT', path, { bytes }),
};
