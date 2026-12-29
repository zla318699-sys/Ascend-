import { ArrowLeft, ArrowRight, Check, CircleAlert, Download, Eye, FilePlus2, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate, useParams } from 'react-router';
import { newId } from '@/api/id';
import Missing from '@/app/missing';
import { useSubjects } from '@/api/queries';
import { useAccount } from '@/app/guard';
import { CardDialog } from '@/features/review/card-dialog';
import { openPalette } from '@/features/search/open';
import { createIndex, fromNotes } from '@/features/search/engine';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { useLive, type KeptNote } from '@/store/shelf';
import { Button, IconButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { dirOf, dirWritten } from '@/ui/direction';
import { EmptyState, LoadingBlock, Notice, Skeleton, useToast } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { staysBeside } from '@/ui/stays';
import { Tile, TileHead } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { Beside } from './beside';
import { Bin } from './bin';
import { fileName, saveText, toJson, toMarkdown } from './export';
import { Kept } from './kept';
import { startNote, useCarry, useLastKeys, useShelf, type Carrying } from './live';
import { partsOf, review, template } from './report';
import { AT, removeNote, restoreNote, type Patch } from './sync';
import { noteWords } from './words';
import { useWriting } from './writing';

const SourceDrawer = lazy(() => import('@/features/library/source-drawer'));
const NoteEditor = lazy(() => import('./editor'));

/** What the reviewer sees: the shape of the report, and what it still lacks. */
function ReportDesk({ note }: { note: KeptNote }) {
  const say = useWords(noteWords);
  const { locale } = useI18n();
  const checks = useMemo(() => review(note.doc, locale), [note.doc, locale]);
  const outline = useMemo(() => partsOf(note.doc), [note.doc]);
  const icon = { good: Check, todo: CircleAlert, look: Eye } as const;
  const tone = { good: 'text-success-text', todo: 'text-error-text', look: 'text-warning-text' } as const;
  const go = (i: number) => document.querySelectorAll('.written h1, .written h2')[i]?.scrollIntoView({ block: 'center', behavior: document.documentElement.dataset.motion === 'none' ? 'auto' : 'smooth' });
  return (
    <Tile data-chrome className="grid content-start gap-4 p-5">
      <TileHead title={say('reviewTitle')} action={<IconButton label={say('print')} onClick={() => window.print()}><Printer size={19} aria-hidden /></IconButton>} />
      <ul className="grid gap-2.5 text-small">
        {checks.map((c) => { const Icon = icon[c.state]; return <li key={c.id} className="flex items-start gap-2.5"><Icon size={18} aria-hidden className={cx('mt-0.5 shrink-0', tone[c.state])} /><span>{say(`${c.id}.${c.state}`, c.values)}</span></li>; })}
      </ul>
      <p className="text-small text-muted">{say('reviewHint')}</p>
      {outline.length > 0 ? <><h3 className="font-semibold">{say('outline')}</h3><ol className="grid gap-0.5">{outline.map((p, i) => <li key={i}><button type="button" onClick={() => go(i)} className="tap w-full truncate rounded-control px-2 text-start text-small hover:bg-sunken"><bdi>{p.title}</bdi></button></li>)}</ol></> : null}
    </Tile>
  );
}

/** Two ways to take a note along. Nothing is sent anywhere: the browser saves a file. */
function Take({ note, onClose }: { note: KeptNote; onClose: () => void }) {
  const say = useWords(noteWords);
  const rows = [
    { name: 'saveMd' as const, hint: 'saveMdHint' as const, take: () => saveText(fileName(note.title, 'md'), 'text/markdown', toMarkdown(note.doc, note.title)) },
    { name: 'saveJson' as const, hint: 'saveJsonHint' as const, take: () => saveText(fileName(note.title, 'json'), 'application/json', toJson(note)) },
  ];
  return <Dialog open onClose={onClose} title={say('saveTitle')}><ul className="rule">{rows.map((r) => <li key={r.name}><button type="button" onClick={() => { r.take(); onClose(); }} className="tap flex w-full items-center gap-3 py-2.5 text-start hover:bg-sunken"><Download size={19} aria-hidden className="shrink-0 text-icon" /><span><span className="block font-semibold">{say(r.name)}</span><span className="block text-small text-muted">{say(r.hint)}</span></span></button></li>)}</ul></Dialog>;
}

function Open({ note, carrying, write, onChanged, onRemoved, onMoved }: { note: KeptNote; carrying: Carrying; write: (id: string, patch: Patch, seen: number) => Promise<string>; onChanged: () => void; onRemoved: () => void; onMoved: (to: string) => void }) {
  const say = useWords(noteWords);
  const shelf = useShelf();
  const navigate = useNavigate();
  const toast = useToast();
  const subjects = useSubjects();
  const { permissions } = useAccount();
  const [title, setTitle] = useState(note.title);
  // What is taken along is the note as it is on the device, with the last keys in it.
  const [taking, setTaking] = useState<KeptNote | null>(null);
  const [card, setCard] = useState<string | null>(null);
  // The editor keeps its own state while it is open. It starts again only when another device's words arrive.
  const [first] = useState(note.doc);
  const [seen] = useState(note.origin);
  const moved = Boolean((useLocation().state as { moved?: boolean } | null)?.moved);
  const { put, writing, settle } = useWriting((patch) => write(note.id, patch, seen).then((id) => { onChanged(); if (id !== note.id) onMoved(id); }), useLastKeys()(note.id), note.edit);
  const remove = async () => {
    await settle();
    await removeNote(shelf, note.id);
    onChanged(); onRemoved();
    toast(say('removed'), 'success', { label: say('restore'), act: () => void restoreNote(shelf, note.id, newId).then((id) => { if (id) { onChanged(); void navigate(`/notes/${id}`); } }) });
  };
  const report = note.kind === 'report';
  return (
    <div className={cx('grid items-start gap-(--gap)', report && '@5xl/page:grid-cols-[minmax(0,1fr)_18rem]')}>
      <Tile className="grid min-w-0 grid-cols-1 content-start gap-3 p-4 @2xl/page:p-7">
        <div data-chrome className="flex min-h-12 flex-wrap items-center justify-between gap-x-3">
          <Kept note={note} carrying={carrying} writing={writing} />
          <span className="flex flex-wrap items-center"><Button look="plain" className="text-small" onClick={() => put({ kind: report ? 'note' : 'report' }, true)}>{say(report ? 'asNote' : 'asReport')}</Button><IconButton label={say('save')} onClick={() => void settle().then(() => shelf.notes.get(note.id)).then((now) => setTaking(now ?? note))}><Download size={19} aria-hidden /></IconButton><IconButton label={say('remove')} onClick={() => void remove()}><Trash2 size={19} aria-hidden /></IconButton></span>
        </div>
        {note.copy ? <Notice tone="due">{say('isCopy')}</Notice> : null}
        <Suspense fallback={<Skeleton className="h-[max(24rem,92dvh)]" />}>
          <NoteEditor doc={first} focused={moved} label={title || say('untitled')} onChange={put}
            onSelection={{ onCard: setCard, onAsk: (q) => void navigate(`/ask?q=${encodeURIComponent(q.slice(0, 400))}`), onSearch: openPalette }}>
            <div className="grid gap-1">
              <input value={title} dir={dirWritten(title)} maxLength={200} aria-label={say('name')} placeholder={say('untitled')} onChange={(e) => { setTitle(e.target.value); put({ title: e.target.value }); }} className="w-full bg-transparent font-title text-title outline-none" />
              <div data-chrome className="-ms-1"><Beside note={note} onTie={(patch) => put(patch, true)} /></div>
            </div>
          </NoteEditor>
        </Suspense>
        <div data-chrome className="max-w-xs"><SelectField label={say('subject')} value={note.subject_id ?? ''} onChange={(e) => put({ subject_id: e.target.value || null }, true)}><option value="">{say('noSubject')}</option>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField></div>
      </Tile>
      {report ? <ReportDesk note={note} /> : null}
      {taking ? <Take note={taking} onClose={() => setTaking(null)} /> : null}
      {card !== null ? <CardDialog open text={card} onClose={() => setCard(null)} {...(note.subject_id ? { subjectId: note.subject_id } : {})} /> : null}
      <Suspense fallback={null}><SourceDrawer manage={permissions.includes('library.manage')} /></Suspense>
    </div>
  );
}

function List({ notes, here, onBack }: { notes: KeptNote[]; here: string | undefined; onBack: (id: string) => void }) {
  const say = useWords(noteWords);
  const { comma, relativeDay } = useI18n();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | 'note' | 'report'>('all');
  const index = useMemo(() => createIndex(fromNotes(notes, say('untitled'))), [notes, say]);
  const found = useMemo(() => {
    const fit = query.trim() ? new Set(index.find(query, { most: 200 }).map((f) => f.id)) : null;
    return notes.filter((n) => (kind === 'all' || n.kind === kind) && (!fit || fit.has(n.id)));
  }, [index, notes, query, kind]);
  return (
    <Tile className="grid content-start gap-3 p-3.5">
      <label className="relative block"><span className="sr-only">{say('find')}</span><Search size={18} aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={say('find')} className="field min-h-11 w-full rounded-control ps-10 pe-3" /></label>
      <Segmented label={say('all')} hideLabel value={kind} onChange={setKind} options={[{ value: 'all', label: say('all') }, { value: 'note', label: say('notes') }, { value: 'report', label: say('reports') }]} />
      {found.length === 0 ? <p className="px-2 py-3 text-small text-muted">{say('noMatch')}</p> : (
        <ul className="grid max-h-[calc(100dvh-14rem)] gap-1 overflow-y-auto">
          {found.map((n) => (
            <li key={n.id}>
              <NavLink to={`/notes/${n.id}`} className={cx('grid gap-0.5 rounded-control px-3.5 py-2.5 no-underline', n.id === here ? 'well' : 'hover:bg-sunken')}>
                <span className="flex items-center justify-between gap-2"><bdi className="truncate font-semibold">{n.title || say('untitled')}</bdi>{n.state === 'sent' ? null : <span title={say('waiting')} className="size-2 shrink-0 rounded-full bg-accent"><span className="sr-only">{say('waiting')}</span></span>}</span>
                <span dir={dirOf(n.body)} className="truncate text-small text-muted">{n.body.split('\n').find(Boolean) ?? say('wordsCount', { count: 0 })}</span>
                <span className="text-micro text-muted">{n.kind === 'report' ? `${say('newReport')}${comma}` : ''}{relativeDay(n.updated_at)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      )}
      <Bin onBack={onBack} />
    </Tile>
  );
}

/** Everything written, on this device first. The page works the same with and without a connection. */
export function Notes() {
  const { noteId } = useParams();
  const say = useWords(noteWords);
  const { locale, dir, t } = useI18n();
  const wide = useWide();
  const shelf = useShelf();
  const navigate = useNavigate();
  const { state, soon, write, split } = useCarry();
  const stay = (to: string) => void navigate(`/notes/${to}`, { replace: true, state: { moved: true } });
  // Another device changed the open note at the same time. The learner stays with their own words, which are now a copy.
  const mine = split && split.from === noteId ? split.to : null;
  useEffect(() => { if (mine) void navigate(`/notes/${mine}`, { replace: true, state: { moved: true } }); }, [mine, navigate]);
  const all = useLive(async () => (await shelf.notes.orderBy('updated_at').reverse().toArray()).filter((n) => n.state !== 'removed'), [shelf]);
  const heard = useLive(async () => Boolean(await shelf.facts.get(AT)), [shelf]);
  const bare = all?.length === 0 && !noteId;
  const open = all?.find((n) => n.id === noteId);
  const begin = async (kind: 'note' | 'report') => {
    const id = await startNote(shelf, kind === 'report' ? { kind, doc: template(locale), title: '' } : {});
    soon();
    void navigate(`/notes/${id}`);
  };
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const head = (
    <PageHead thing="report" title={say('title')} hint={say('hint')} action={<Button icon={<Plus size={18} aria-hidden />} onClick={() => void begin('note')}>{say('new')}</Button>} more={<Button look="quiet" icon={<FilePlus2 size={18} aria-hidden />} onClick={() => void begin('report')}>{say('newReport')}</Button>} />
  );
  const desk = !noteId ? <Tile className="hidden place-content-center p-8 text-center text-muted lg:grid">{say('pick')}</Tile>
    : open ? <Open key={`${open.id}-${open.origin}`} note={open} carrying={state} write={write} onMoved={stay} onChanged={soon} onRemoved={() => void navigate('/notes', { replace: true })} /> : all && state === 'still' ? <Missing item /> : all && state !== 'busy' ? <Tile className="p-6"><p className="text-muted">{say('notHere')}</p></Tile> : <LoadingBlock lines={5} />;
  if (noteId && !wide) return <div className="grid grid-cols-1 gap-(--gap)"><Button look="plain" className="w-fit" icon={<Back size={18} aria-hidden />} onClick={() => void navigate('/notes')}>{say('back')}</Button>{desk}</div>;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      {noteId ? null : head}
      {!all || (bare && !heard && state !== 'offline' && state !== 'failed') ? <LoadingBlock lines={5} /> : bare ? <Tile className="grid gap-2 p-3"><EmptyState drawing={<Sketch name="format" show />} title={say(heard ? 'nothing' : 'notYet')} hint={say(heard ? 'nothingHint' : 'notYetHint')} action={heard ? undefined : <Button look="quiet" onClick={soon}>{t('common.retry')}</Button>} /><Bin onBack={(id) => { soon(); void navigate(`/notes/${id}`); }} /></Tile> : (
        <div className="grid items-start gap-(--gap) lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div ref={staysBeside} className="grid gap-(--gap) lg:beside-4">{noteId ? <Button icon={<Plus size={18} aria-hidden />} onClick={() => void begin('note')}>{say('new')}</Button> : null}<List notes={all} here={noteId} onBack={(id) => { soon(); void navigate(`/notes/${id}`); }} /></div>
          {desk}
        </div>
      )}
    </div>
  );
}
