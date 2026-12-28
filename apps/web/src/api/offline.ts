/**
 * What stays on the device, and for whom.
 *
 * One IndexedDB database holds the name and preferences, today's page, the due
 * reviews and the unsent answers of exactly one account. What that person writes is
 * kept beside it (src/store/shelf.ts). Signing out, or signing in as someone else,
 * deletes both.
 */
import { clearShelves } from '@/store/names';

const DB = 'ascend-device';
const STORE = 'kv';

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  if (typeof indexedDB === 'undefined') return undefined;
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = work(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export const readDevice = <T>(key: string) => run<T>('readonly', (s) => s.get(key) as IDBRequest<T>).catch(() => undefined);
export const writeDevice = (key: string, value: unknown) => run('readwrite', (s) => s.put(value, key)).then(() => undefined, () => undefined);

export const dropDevice = (key: string) => run('readwrite', (s) => s.delete(key)).then(() => undefined, () => undefined);

/** Keep the store only if it already belongs to this person. */
export async function forgetDevice(userId: string | null): Promise<void> {
  const owner = await readDevice<string>('owner');
  if (owner === userId && userId !== null) return;
  await run('readwrite', (s) => s.clear()).catch(() => undefined);
  await clearShelves(userId);
  if (userId) await writeDevice('owner', userId);
}
