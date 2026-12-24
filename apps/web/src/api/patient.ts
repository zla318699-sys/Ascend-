import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { OfflineError } from './client';
import { keepNewest } from './newest';

/** Milliseconds. A server that is awake answers sooner. One on the internet that was asleep needs about five seconds. */
export const PATIENCE = 500;
/** The server has kept someone waiting and has not answered yet, so nobody else has to find that out. */
let asleep = false;

const after = <T>(ms: number, value: T) => new Promise<T>((done) => { setTimeout(done, ms, value); });

/**
 * The server's answer, or what this device remembers while the server is slow or out of reach.
 * A late answer goes over the remembered one, unless something newer stands there by then.
 */
export async function patiently<T>(client: QueryClient, queryKey: QueryKey, answer: Promise<T>, remembered: () => Promise<T | undefined>): Promise<T> {
  const answered = answer.then(() => { asleep = false; return true; }, () => { asleep = false; return true; });
  if (client.getQueryData(queryKey) === undefined && !(await Promise.race([answered, after(asleep ? 0 : PATIENCE, false)]))) {
    asleep = true;
    const known = await remembered();
    if (known !== undefined) {
      // One turn later, so that the remembered one is in its place before it is looked at.
      const replace = (how: () => Promise<void>) => after(0, null).then(() => (client.getQueryData(queryKey) === known ? how() : undefined));
      answer.then((now) => replace(() => keepNewest(client, queryKey, now)), () => replace(() => client.invalidateQueries({ queryKey, exact: true }))).catch(() => undefined);
      return known;
    }
  }
  try {
    return await answer;
  } catch (error) {
    const known = error instanceof OfflineError ? await remembered() : undefined;
    if (known === undefined || known === null) throw error;
    return known;
  }
}
