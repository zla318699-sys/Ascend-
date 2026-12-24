/**
 * The names of the databases that hold someone's own words on this device. This file is all the first page needs of
 * them: enough to remove them. What opens them comes with the page that writes.
 */
const PREFIX = 'ascend-shelf-';
const LIST = 'ascend.shelves';

const read = (): string[] => {
  try { const list: unknown = JSON.parse(localStorage.getItem(LIST) ?? '[]'); return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : []; } catch { return []; }
};
const keep = (list: string[]) => { try { localStorage.setItem(LIST, JSON.stringify(list)); } catch { /* storage blocked: the browser keeps nothing here either */ } };

export const nameOf = (userId: string) => `${PREFIX}${userId}`;
export const remember = (userId: string) => { const list = read(); if (!list.includes(userId)) keep([...list, userId]); };

/** Removes every shelf except one person's. Closing is not needed: an open one lets go when it hears of this. */
export async function clearShelves(except: string | null): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const known = new Set(read().map(nameOf));
  const all = typeof indexedDB.databases === 'function' ? await indexedDB.databases().catch(() => []) : [];
  for (const { name } of all) if (name?.startsWith(PREFIX)) known.add(name);
  if (except !== null) known.delete(nameOf(except));
  await Promise.all([...known].map((name) => new Promise<void>((done) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = request.onerror = request.onblocked = () => done();
  })));
  keep(except !== null && read().includes(except) ? [except] : []);
}
