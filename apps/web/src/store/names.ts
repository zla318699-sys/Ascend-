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

/** A key is a person's id, with the id of a space behind it where there is more than one: api/space.ts. */
export const nameOf = (key: string) => `${PREFIX}${key}`;
export const remember = (key: string) => { const list = read(); if (!list.includes(key)) keep([...list, key]); };
const belongs = (key: string, userId: string) => key === userId || key.startsWith(`${userId}.`);
/** The words of the last moment before a page was closed: last-keys.ts. The id of a note has no point in it, a key may have one. */
export const LAST_KEYS = 'ascend.last-keys.';
export const partsOf = (name: string) => { if (!name.startsWith(LAST_KEYS)) return null; const at = name.lastIndexOf('.'); return { key: name.slice(LAST_KEYS.length, at), id: name.slice(at + 1) }; };

/** The keys of everything that one person has here, in all their spaces. */
export const shelvesOf = (userId: string) => read().filter((key) => belongs(key, userId));

/** Removes every shelf except one person's, in whichever space. Closing is not needed: an open one lets go when it hears of this. */
export async function clearShelves(except: string | null): Promise<void> {
  try { for (const name of Object.keys(localStorage)) { const at = partsOf(name); if (at && (except === null || !belongs(at.key, except))) localStorage.removeItem(name); } } catch { /* nothing was held */ }
  if (typeof indexedDB === 'undefined') return;
  const known = new Set(read().map(nameOf));
  const all = typeof indexedDB.databases === 'function' ? await indexedDB.databases().catch(() => []) : [];
  for (const { name } of all) if (name?.startsWith(PREFIX)) known.add(name);
  if (except !== null) for (const name of known) if (belongs(name.slice(PREFIX.length), except)) known.delete(name);
  await Promise.all([...known].map((name) => new Promise<void>((done) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = request.onerror = request.onblocked = () => done();
  })));
  keep(except === null ? [] : shelvesOf(except));
}
