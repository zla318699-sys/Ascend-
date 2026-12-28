import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { hold, letGo } from './last-keys';
import { clearShelves } from './names';
import { shelfOf, type KeptNote } from './shelf';

const words = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });
const note = (id: string, patch: Partial<KeptNote> = {}): KeptNote => ({ id, kind: 'note', title: 'STP', doc: words('سطر'), body: 'سطر', subject_id: null, lesson_id: null, about: null, rev: 3, edit: 1, origin: 3, updated_at: '2026-12-25T10:00:00.000Z', state: 'sent', ...patch });
/** The page is closed: whatever is open lets go, and the next page opens the same shelf again. */
const again = (key: string) => { shelfOf('nobody'); return shelfOf(key); };
const names = () => Object.keys(localStorage).filter((k) => k.startsWith('ascend.last-keys.'));

describe('the last keys before a page is closed', () => {
  afterEach(async () => { shelfOf('nobody').close(); await clearShelves(null); localStorage.clear(); });

  it('are in the note before anybody reads it, and wait to be sent', async () => {
    await shelfOf('zain').notes.add(note('a'));
    hold('zain', 'a', { doc: words('سطر وكمان سطر'), body: 'سطر وكمان سطر' });
    expect(await again('zain').notes.get('a')).toMatchObject({ body: 'سطر وكمان سطر', title: 'STP', state: 'waiting', edit: 2, rev: 3 });
    expect(names()).toEqual([]);
  });

  it('change nothing when the device had been told in time', async () => {
    await shelfOf('zain').notes.add(note('a', { body: 'سطر', title: 'STP' }));
    hold('zain', 'a', { doc: words('سطر'), body: 'سطر' });
    expect(await again('zain').notes.get('a')).toMatchObject({ state: 'sent', edit: 1 });
    expect(names()).toEqual([]);
  });

  it('make the note that they were the first words of', async () => {
    hold('zain', 'b', { doc: words('أول كلمة'), body: 'أول كلمة' }, { title: 'منع الحلقات', lesson_id: 'l1', subject_id: 's1' });
    expect(await again('zain').notes.get('b')).toMatchObject({ body: 'أول كلمة', title: 'منع الحلقات', lesson_id: 'l1', rev: 0, state: 'waiting' });
  });

  it('do not bring back a note that was deleted', async () => {
    await shelfOf('zain').notes.add(note('a', { state: 'removed' }));
    hold('zain', 'a', { body: 'كلام' }); hold('zain', 'never', { body: 'كلام' });
    expect(await again('zain').notes.toArray()).toEqual([expect.objectContaining({ id: 'a', state: 'removed', body: 'سطر' })]);
  });

  it('are let go once the device has them, and belong to one person in one space', async () => {
    hold('zain', 'a', { body: 'كلام' }); letGo('zain', 'a');
    expect(names()).toEqual([]);
    hold('zain', 'a', { body: 'كلام' }); hold('zain.school', 'a', { body: 'واجب' }); hold('sara', 'a', { body: 'كلامها' });
    await shelfOf('zain').notes.toArray();
    expect(names().sort()).toEqual(['ascend.last-keys.sara.a', 'ascend.last-keys.zain.school.a']);
    await clearShelves('zain');
    expect(names()).toEqual(['ascend.last-keys.zain.school.a']);
    await clearShelves(null);
    expect(names()).toEqual([]);
  });

  it('are nobody’s problem when they cannot be read', async () => {
    localStorage.setItem('ascend.last-keys.zain.a', '{');
    await shelfOf('zain').notes.add(note('a'));
    expect(await again('zain').notes.count()).toBe(1);
  });
});
