import type { QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * Puts the server's newest answer on the screen. A question asked a moment earlier may still be on its way,
 * and would bring back the state from before: it is dropped first.
 */
export async function keepNewest<T>(client: QueryClient, queryKey: QueryKey, value: T): Promise<void> {
  await client.cancelQueries({ queryKey, exact: true });
  client.setQueryData<T>(queryKey, value);
}
