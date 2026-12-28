import { ApiError } from '@/api/client';
import type { Schemas } from '@/api/types';
import type { KeptNote, NoteTree, Shelf } from '@/store/shelf';

type Theirs = Schemas['NoteDetail'];
export interface Remote {
  changes: (since: string | undefined) => Promise<Schemas['NoteChanges']>;
  read: (id: string) => Promise<Theirs>;
  write: (id: string, note: Schemas['NoteWrite']) => Promise<Theirs>;
  remove: (id: string) => Promise<void>;
}

/** When this device last heard from the server. Until then it does not know whether there are notes. */
export const AT = 'notes.at';
/** The server answers with no more than this at once. */
const MOST = 500;
const status = (error: unknown) => (error instanceof ApiError ? error.status : 0);

/** Words without a structure, as the editor's own tree. A lesson's quick note was only ever typed. */
export const treeOf = (body: string): NoteTree => ({ type: 'doc', content: body.split('\n').map((line) => ({ type: 'paragraph', ...(line ? { content: [{ type: 'text', text: line }] } : {}) })) });
const kept = (n: Theirs): KeptNote => ({
  id: n.id, kind: n.kind, title: n.title, doc: (n.doc as NoteTree | null) ?? treeOf(n.body), body: n.body,
  subject_id: n.subject_id, lesson_id: n.lesson_id, segment_id: n.segment_id, about: n.about, rev: n.rev, origin: n.rev, edit: 0, updated_at: n.updated_at, state: 'sent',
});

/**
 * Carries notes between this device and the server.
 *
 * What was written here goes first, then what is new there comes. When both changed one note, both stay: the server's
 * under the note's own id, and this device's beside it as a copy with a name that says so. Nothing is merged by
 * guessing and nothing is dropped.
 */
export function createSync(shelf: Shelf, remote: Remote, copyName: (title: string) => string, newId: () => string, onSplit: (from: string, to: string) => void = () => {}) {
  const now = () => new Date().toISOString();

  /** This device's words under a new id, waiting to be sent. */
  const asNew = (mine: KeptNote): KeptNote => ({ ...mine, id: newId(), rev: 0, origin: 0, edit: mine.edit + 1, state: 'waiting', copy: true, from: { id: mine.id, origin: mine.origin }, title: copyName(mine.title), updated_at: now() });
  const split = async (mine: KeptNote) => { const copy = asNew(mine); await shelf.notes.add(copy); onSplit(mine.id, copy.id); };

  async function keepBoth(id: string, theirs: Theirs | null) {
    await shelf.transaction('rw', shelf.notes, async () => {
      const mine = await shelf.notes.get(id);
      if (mine && mine.state !== 'removed') await split(mine);
      if (theirs) await shelf.notes.put(kept(theirs));
      else await shelf.notes.delete(id);
    });
  }

  async function send(note: KeptNote): Promise<void> {
    const { kind, title, doc, subject_id, lesson_id, about, rev } = note;
    try {
      const saved = await remote.write(note.id, { kind, title, doc, subject_id, lesson_id, about, base_rev: rev });
      await shelf.transaction('rw', shelf.notes, async () => {
        const latest = await shelf.notes.get(note.id);
        if (!latest) return;
        // Someone kept typing while this was on its way: the newer words still wait, on top of the version just saved.
        await shelf.notes.update(note.id, latest.edit === note.edit ? { rev: saved.rev, state: 'sent', updated_at: saved.updated_at } : { rev: saved.rev });
      });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : '';
      if (code === 'note_changed') return keepBoth(note.id, await remote.read(note.id));
      if (code === 'note_gone') return keepBoth(note.id, null);
      if (status(error) === 404) {
        // The lesson is gone, not the note. Without the lesson it can still be kept.
        if (subject_id || lesson_id) { await shelf.notes.update(note.id, { subject_id: null, lesson_id: null }); return send({ ...note, subject_id: null, lesson_id: null }); }
        return keepBoth(note.id, null);
      }
      if (status(error) === 422 || status(error) === 413) { await shelf.notes.update(note.id, { state: 'refused' }); return; }
      throw error;
    }
  }

  async function push() {
    for (const note of await shelf.notes.where('state').equals('removed').toArray()) {
      if (note.rev > 0) await remote.remove(note.id).catch((error: unknown) => { if (status(error) !== 404 && status(error) !== 410) throw error; });
      await shelf.notes.delete(note.id);
    }
    // Copies made on the way are sent in the same go, so a disagreement ends with everything saved.
    for (let round = 0; round < 3; round += 1) {
      const waiting = await shelf.notes.where('state').equals('waiting').toArray();
      if (waiting.length === 0) return;
      for (const note of waiting) await send(note);
    }
  }

  async function pull() {
    const since = (await shelf.facts.get(AT))?.value as string | undefined;
    const news = await remote.changes(since);
    await shelf.transaction('rw', shelf.notes, shelf.facts, async () => {
      for (const theirs of news.notes) {
        const mine = await shelf.notes.get(theirs.id);
        // What this device just sent comes back with the news. It is here already.
        if (mine?.state === 'sent' && mine.rev === theirs.rev) { if (mine.segment_id === undefined) await shelf.notes.update(mine.id, { segment_id: theirs.segment_id }); continue; }
        if (!mine || mine.state === 'sent') await shelf.notes.put(kept(theirs));
        else if (mine.state === 'removed') { if (theirs.rev > mine.rev) await shelf.notes.put(kept(theirs)); }
        else if (theirs.rev > mine.rev) { await split(mine); await shelf.notes.put(kept(theirs)); }
      }
      // Everything was asked for and everything came, so a note that was sent and is not among it belongs elsewhere.
      if (since === undefined && news.notes.length < MOST) {
        const theirs = new Set(news.notes.map((n) => n.id));
        await shelf.notes.where('state').equals('sent').filter((n) => !theirs.has(n.id)).delete();
      }
      for (const id of news.gone) {
        const mine = await shelf.notes.get(id);
        if (!mine) continue;
        if (mine.state === 'waiting' || mine.state === 'refused') await split(mine);
        await shelf.notes.delete(id);
      }
      await shelf.facts.put({ key: AT, value: news.at });
    });
  }

  /**
   * Words from an editor that was opened on version `seen`. When another device's words have come in since, these go
   * beside them instead of over them. Answers with the note that took the words.
   */
  function write(id: string, patch: Patch, seen: number): Promise<string> {
    return shelf.transaction('rw', shelf.notes, async () => {
      const note = await shelf.notes.get(id);
      if (note && note.state !== 'removed' && (note.origin === seen || !patch.doc)) { await change(shelf, id, patch); return id; }
      const copy = (await shelf.notes.filter((n) => n.from?.id === id && n.from.origin === seen).toArray()).at(-1);
      // Half a step on, so that an editor already open on the copy starts again from the fuller words.
      if (copy) { await change(shelf, copy.id, { ...patch, title: patch.title === undefined ? copy.title : copyName(patch.title) }); await shelf.notes.update(copy.id, { origin: copy.origin + 0.5 }); return copy.id; }
      const words = asNew({ kind: 'note', title: '', doc: treeOf(''), body: '', subject_id: null, lesson_id: null, about: null, edit: 0, ...(note?.state === 'removed' ? {} : note), ...patch, id, rev: 0, origin: seen, state: 'waiting', updated_at: now() });
      await shelf.notes.add(words);
      return words.id;
    });
  }

  let line: Promise<unknown> = Promise.resolve();
  return {
    write,
    /** One at a time, whoever asks. */
    run: (): Promise<void> => {
      const next = line.then(async () => { await push(); await pull(); });
      line = next.catch(() => undefined);
      return next;
    },
    /** How many notes the server has not confirmed. */
    unsent: () => shelf.notes.where('state').anyOf('waiting', 'removed', 'refused').count(),
  };
}

export type Patch = Partial<Pick<KeptNote, 'title' | 'doc' | 'body' | 'subject_id' | 'kind' | 'about'>>;
/** Everything a change here does to the note it changes. */
export async function change(shelf: Shelf, id: string, patch: Patch) {
  await shelf.notes.where('id').equals(id).modify((note) => { Object.assign(note, patch, { edit: note.edit + 1, state: 'waiting', updated_at: new Date().toISOString() }); });
}
/** How long a deleted note can be brought back on this device. The server lets its words go at once. */
export const KEPT_DAYS = 30;
/** Deletes a note. What it said waits in the bin of this device; one without a word does not. */
export async function removeNote(shelf: Shelf, id: string) {
  await shelf.transaction('rw', shelf.notes, shelf.bin, async () => {
    const note = await shelf.notes.get(id);
    if (!note || note.state === 'removed') return;
    if (note.title.trim() || note.body.trim()) await shelf.bin.put({ ...note, gone_at: new Date().toISOString() });
    // One that the server never saw simply goes.
    if (note.rev === 0) await shelf.notes.delete(id);
    else await shelf.notes.where('id').equals(id).modify((n) => { n.state = 'removed'; n.title = ''; n.body = ''; n.doc = treeOf(''); n.edit += 1; });
  });
}
/** Takes a note out of the bin: under its own id while the server has not heard that it went, or else as a new one. Answers with its id. */
export async function restoreNote(shelf: Shelf, id: string, newId: () => string): Promise<string | null> {
  return shelf.transaction('rw', shelf.notes, shelf.bin, async () => {
    const kept = await shelf.bin.get(id);
    if (!kept) return null;
    const { gone_at: _, ...note } = kept;
    const still = await shelf.notes.get(id);
    const back: KeptNote = { ...note, edit: note.edit + 1, state: 'waiting', updated_at: new Date().toISOString(), ...(still || note.rev === 0 ? {} : { id: newId(), rev: 0, origin: 0 }) };
    await shelf.notes.put(back);
    await shelf.bin.delete(id);
    return back.id;
  });
}
/** What has been in the bin for longer than it is kept goes for good. */
export const dropOld = (shelf: Shelf) => shelf.bin.where('gone_at').below(new Date(Date.now() - KEPT_DAYS * 86_400_000).toISOString()).delete();
