import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ApiError, OfflineError } from '@/api/client';
import type { Schemas } from '@/api/types';
import { clearShelves } from '@/store/names';
import { shelfOf, type KeptNote, type Shelf } from '@/store/shelf';
import { change, createSync, dropOld, removeNote, restoreNote, treeOf, type Remote } from './sync';

type Theirs = Schemas['NoteDetail'];
const problem = (status: number, code: string) => new ApiError({ status, code, title: code });
let ids = 0;
const newId = () => `new-${++ids}`;
const note = (id: string, patch: Partial<KeptNote> = {}): KeptNote => ({ id, kind: 'note', title: 'STP', doc: treeOf('سطر'), body: 'سطر', subject_id: null, lesson_id: null, about: null, rev: 0, origin: 0, edit: 1, updated_at: '2026-12-01T10:00:00Z', state: 'waiting', ...patch });

const wordsOf = (doc: unknown) => ((doc as { content: { content?: { text: string }[] }[] }).content).map((p) => p.content?.[0]?.text ?? '').join('\n');
/** A server with the real rules: versions, tombstones, and changes since a moment. */
function server() {
  const notes = new Map<string, Theirs & { at: number }>();
  const gone = new Map<string, number>();
  let clock = 0;
  let online = true;
  const reach = () => { if (!online) throw new OfflineError(); };
  const put = (id: string, n: Partial<Theirs> & { title: string; body?: string }, rev: number) => { const at = (clock += 1); const full = { id, kind: 'note', subject_id: null, lesson_id: null, segment_id: null, about: null, doc: treeOf(n.body ?? ''), body: '', updated_at: `t${at}`, ...n, rev, at } as Theirs & { at: number }; notes.set(id, full); return full; };
  const remote: Remote = {
    changes: async (since) => { reach(); const from = since ? Number(since) : -1; return { at: String(clock), notes: [...notes.values()].filter((n) => n.at > from), gone: [...gone].filter(([, at]) => at > from).map(([id]) => id) }; },
    read: async (id) => { reach(); const n = notes.get(id); if (!n) throw problem(404, 'not_found'); return n; },
    write: async (id, data) => {
      reach();
      if (gone.has(id)) throw problem(410, 'note_gone');
      const old = notes.get(id);
      if (old && old.title === data.title && JSON.stringify(old.doc) === JSON.stringify(data.doc)) return old;
      if (old && old.rev !== data.base_rev) throw problem(409, 'note_changed');
      return put(id, { title: data.title, doc: data.doc, body: wordsOf(data.doc) }, (old?.rev ?? 0) + 1);
    },
    remove: async (id) => { reach(); if (!notes.delete(id)) throw problem(404, 'not_found'); gone.set(id, (clock += 1)); },
  };
  return { notes, gone, remote, put, away: (value: boolean) => { online = !value; } };
}

let shelf: Shelf;
let there: ReturnType<typeof server>;
let sync: ReturnType<typeof createSync>;
let splits: [string, string][];
beforeEach(() => { shelf = shelfOf('lina'); there = server(); splits = []; sync = createSync(shelf, there.remote, (t) => `${t} (نسخة)`, newId, (from, to) => splits.push([from, to])); });
afterEach(async () => { await clearShelves(null); });

describe('notes between devices', () => {
  it('writes without a connection and sends when it is back', async () => {
    there.away(true);
    await shelf.notes.add(note('a'));
    await expect(sync.run()).rejects.toBeInstanceOf(OfflineError);
    expect(await sync.unsent()).toBe(1);
    there.away(false);
    await sync.run();
    expect(await sync.unsent()).toBe(0);
    expect(there.notes.get('a')?.title).toBe('STP');
    expect(await shelf.notes.get('a')).toMatchObject({ state: 'sent', rev: 1 });
  });

  it('keeps both versions when two devices changed one note', async () => {
    await shelf.notes.add(note('a'));
    await sync.run();
    there.put('a', { title: 'STP', body: 'من الموبايل' }, 2);
    await change(shelf, 'a', { body: 'من اللابتوب', doc: treeOf('من اللابتوب') });
    await sync.run();
    const all = await shelf.notes.toArray();
    expect(all).toHaveLength(2);
    expect(await shelf.notes.get('a')).toMatchObject({ body: 'من الموبايل', rev: 2, state: 'sent' });
    const copy = all.find((n) => n.id !== 'a')!;
    expect(copy).toMatchObject({ title: 'STP (نسخة)', body: 'من اللابتوب', copy: true, state: 'sent' });
    // The copy is on the server too, so the other device gets both as well.
    expect(there.notes.has(copy.id)).toBe(true);
  });

  it('says where the words of an open note went, and takes its last keys there too', async () => {
    await shelf.notes.add(note('a'));
    await sync.run();
    const seen = (await shelf.notes.get('a'))!.origin;
    there.put('a', { title: 'STP', body: 'من الموبايل' }, 2);
    expect(await sync.write('a', { body: 'من اللابتوب', doc: treeOf('من اللابتوب') }, seen)).toBe('a');
    await sync.run();
    const [[from, to]] = splits as [[string, string]];
    expect(from).toBe('a');
    // What was still in the editor when the other device's words came is not written over them.
    expect(await sync.write('a', { body: 'من اللابتوب وآخر كلمة', doc: treeOf('من اللابتوب وآخر كلمة') }, seen)).toBe(to);
    await sync.run();
    expect(there.notes.get('a')).toMatchObject({ body: 'من الموبايل', rev: 2 });
    expect(there.notes.get(to)).toMatchObject({ body: 'من اللابتوب وآخر كلمة' });
    expect(await shelf.notes.count()).toBe(2);
  });

  it('keeps words typed on a version that has just been replaced', async () => {
    await shelf.notes.add(note('a'));
    await sync.run();
    const seen = (await shelf.notes.get('a'))!.origin;
    there.put('a', { title: 'STP', body: 'من الموبايل' }, 2);
    // Nothing waited here, so the newer words simply came in. Then the editor's last keys arrive.
    await sync.run();
    expect(splits).toEqual([]);
    const to = await sync.write('a', { body: 'متأخرة', doc: treeOf('متأخرة') }, seen);
    expect(to).not.toBe('a');
    expect(await shelf.notes.get(to)).toMatchObject({ body: 'متأخرة', copy: true, state: 'waiting' });
    expect(await shelf.notes.get('a')).toMatchObject({ body: 'من الموبايل', state: 'sent' });
    // A new name alone is not worth a second note.
    expect(await sync.write('a', { title: 'اسم جديد' }, seen)).toBe('a');
  });

  it('does not take the answer to an older change for the latest one', async () => {
    await shelf.notes.add(note('a'));
    const write = there.remote.write;
    there.remote.write = async (id, data) => { const saved = await write(id, data); if (data.base_rev === 0) await change(shelf, 'a', { title: 'أحدث' }); return saved; };
    await sync.run();
    expect(await shelf.notes.get('a')).toMatchObject({ title: 'أحدث', state: 'sent', rev: 2 });
    expect(there.notes.get('a')?.title).toBe('أحدث');
  });

  it('brings a deletion here, and takes one there', async () => {
    await shelf.notes.bulkAdd([note('a'), note('b', { title: 'VLAN' })]);
    await sync.run();
    await there.remote.remove('a');
    await removeNote(shelf, 'b');
    expect(await shelf.notes.get('b')).toMatchObject({ state: 'removed', title: '', body: '' });
    await sync.run();
    expect(await shelf.notes.count()).toBe(0);
    expect(there.notes.size).toBe(0);
  });

  it('gives a deleted note back whole, before the server has heard of it and after', async () => {
    await shelf.notes.bulkAdd([note('a', { about: { kind: 'sim', id: 'stp', step: 2, page: null } }), note('new', { title: 'ما اتبعتتش' })]);
    await sync.run();
    await change(shelf, 'a', { body: 'جدول', doc: treeOf('جدول') });
    await removeNote(shelf, 'a');
    // Nothing of its words stays in what is searched and listed, and the way back is still there.
    expect(await shelf.notes.get('a')).toMatchObject({ state: 'removed', body: '' });
    expect(await restoreNote(shelf, 'a', newId)).toBe('a');
    expect(await shelf.notes.get('a')).toMatchObject({ state: 'waiting', body: 'جدول', about: { id: 'stp' }, rev: 1 });
    await sync.run();
    expect(there.notes.get('a')?.body).toBe('جدول');
    // Once the server has let it go, it comes back as a new note: the old id is spent.
    await removeNote(shelf, 'a');
    await sync.run();
    expect(there.gone.has('a')).toBe(true);
    const again = await restoreNote(shelf, 'a', newId);
    expect(again).not.toBe('a');
    await sync.run();
    expect(there.notes.get(again!)?.body).toBe('جدول');
    expect(await shelf.bin.count()).toBe(0);
    // One that the server never saw comes back too.
    await shelf.notes.add(note('b', { title: 'لسه هنا بس' }));
    await removeNote(shelf, 'b');
    expect(await shelf.notes.get('b')).toBeUndefined();
    const b = await restoreNote(shelf, 'b', newId);
    expect(await shelf.notes.get(b!)).toMatchObject({ title: 'لسه هنا بس', state: 'waiting', rev: 0 });
    expect(await restoreNote(shelf, 'nothing', newId)).toBeNull();
  });

  it('forgets a deleted note after thirty days, and an empty one at once', async () => {
    await shelf.notes.bulkAdd([note('old'), note('fresh'), note('empty', { title: '', body: '', doc: treeOf('') })]);
    for (const id of ['old', 'fresh', 'empty']) await removeNote(shelf, id);
    expect((await shelf.bin.toArray()).map((n) => n.id).sort()).toEqual(['fresh', 'old']);
    await shelf.bin.update('old', { gone_at: new Date(Date.now() - 31 * 86_400_000).toISOString() });
    await dropOld(shelf);
    expect((await shelf.bin.toArray()).map((n) => n.id)).toEqual(['fresh']);
  });

  it('saves the words of a note that was deleted elsewhere while it was being written here', async () => {
    await shelf.notes.add(note('a'));
    await sync.run();
    await there.remote.remove('a');
    await change(shelf, 'a', { title: 'لسه بكتب' });
    await sync.run();
    const left = await shelf.notes.toArray();
    expect(left).toHaveLength(1);
    expect(left[0]).toMatchObject({ title: 'لسه بكتب (نسخة)', state: 'sent' });
    expect(left[0]!.id).not.toBe('a');
  });

  it('keeps a note whose lesson is gone, without the lesson', async () => {
    const write = there.remote.write;
    there.remote.write = async (id, data) => { if (data.lesson_id) throw problem(404, 'not_found'); return write(id, data); };
    await shelf.notes.add(note('a', { lesson_id: 'l1', subject_id: 's1' }));
    await sync.run();
    expect(await shelf.notes.get('a')).toMatchObject({ lesson_id: null, state: 'sent' });
  });

  it('marks what the server refuses and goes on with the rest', async () => {
    const write = there.remote.write;
    there.remote.write = async (id, data) => { if (id === 'a') throw problem(422, 'note_not_valid'); return write(id, data); };
    await shelf.notes.bulkAdd([note('a'), note('b')]);
    await sync.run();
    expect(await shelf.notes.get('a')).toMatchObject({ state: 'refused' });
    expect(await shelf.notes.get('b')).toMatchObject({ state: 'sent' });
    expect(await sync.unsent()).toBe(1);
  });

  it('never sends a note twice when two callers ask at once', async () => {
    let sent = 0;
    const write = there.remote.write;
    there.remote.write = (id, data) => { sent += 1; return write(id, data); };
    await shelf.notes.add(note('a'));
    await Promise.all([sync.run(), sync.run()]);
    expect(sent).toBe(1);
  });
});

describe('whose words are on the device', () => {
  it('keeps the spaces of one person apart, and both of them when the person stays', async () => {
    await shelf.notes.add(note('home'));
    const place = shelfOf('lina.school');
    expect(await place.notes.count()).toBe(0);
    await place.notes.add(note('school'));
    await clearShelves('lina');
    expect((await shelfOf('lina').notes.toArray()).map((n) => n.id)).toEqual(['home']);
    expect((await shelfOf('lina.school').notes.toArray()).map((n) => n.id)).toEqual(['school']);
    // Someone whose name begins the same is someone else.
    await shelfOf('lin').notes.add(note('other'));
    await clearShelves('lina');
    expect(await shelfOf('lin').notes.count()).toBe(0);
  });

  it('takes a sent note that belongs to another space off the shelf, once everything has been asked for', async () => {
    there.put('mine', { title: 'هنا', body: 'x' }, 1);
    await shelf.notes.bulkAdd([note('stranger', { state: 'sent', rev: 3, origin: 3 }), note('typing')]);
    await sync.run();
    expect((await shelf.notes.toArray()).map((n) => n.id).sort()).toEqual(['mine', 'typing']);
    // Later only the news is asked for, and what is not among it is simply old.
    await sync.run();
    expect(await shelf.notes.count()).toBe(2);
  });

  it('keeps each person apart, and signing out removes them all', async () => {
    await shelfOf('lina').notes.add(note('a', { title: 'بتاع لينا' }));
    const other = shelfOf('omar');
    expect(await other.notes.count()).toBe(0);
    await other.notes.add(note('b'));
    await clearShelves('omar');
    expect((await indexedDB.databases()).map((d) => d.name)).toEqual(['ascend-shelf-omar']);
    expect(await shelfOf('omar').notes.count()).toBe(1);
    await clearShelves(null);
    expect(await indexedDB.databases()).toEqual([]);
    expect(await shelfOf('lina').notes.count()).toBe(0);
  });
});
