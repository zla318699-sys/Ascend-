import { useEffect } from 'react';
import { url } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useLive, type Shelf } from '@/store/shelf';

type Item = Schemas['CatalogueItem'];
interface Kept { stamp: string; items: Item[] }
const KEY = 'catalogue';

/** Asks whether the names have changed, and keeps the new ones. Nothing is downloaded when they are the same. */
export async function refreshCatalogue(shelf: Shelf, ask: typeof fetch = fetch): Promise<void> {
  const old = (await shelf.facts.get(KEY))?.value as Kept | undefined;
  const answer = await ask(url('/catalogue'), { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', ...(old ? { 'If-None-Match': old.stamp } : {}) } });
  if (answer.status !== 200) return;
  const { items } = (await answer.json()) as { items: Item[] };
  await shelf.facts.put({ key: KEY, value: { stamp: answer.headers.get('ETag') ?? '', items } satisfies Kept });
}

/** The names on this device, at once, and the newer ones when they come. Without a connection the last ones stay. */
export function useCatalogue(shelf: Shelf): Item[] | undefined {
  useEffect(() => { void refreshCatalogue(shelf).catch(() => undefined); }, [shelf]);
  return useLive(async () => ((await shelf.facts.get(KEY))?.value as Kept | undefined)?.items ?? [], [shelf]);
}
