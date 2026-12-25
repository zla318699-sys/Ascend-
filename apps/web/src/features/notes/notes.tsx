import { ArrowLeft, ArrowRight, Check, CircleAlert, CloudOff, Eye, FilePlus2, PenLine, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate, useParams } from 'react-router';
import { useSubjects } from '@/api/queries';
import { useOnline } from '@/app/online';
import { CardDialog } from '@/features/review/card-dialog';
import { openPalette } from '@/features/search/open';
import { createIndex, fromNotes } from '@/features/search/engine';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { useLive, type KeptNote } from '@/store/shelf';
import { Button, IconButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Confirm } from '@/ui/dialog';
import { EmptyState, LoadingBlock, Notice, Skeleton } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { SelectField } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { staysBeside } from '@/ui/stays';
import { Tile, TileHead } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { startNote, useCarry, useShelf, type Carrying } from './live';
import { partsOf, review, template } from './report';
import { removeNote, type Patch } from './sync';
import { noteWords } from './words';
import { dirOf } from '@/ui/direction';

const NoteEditor = lazy(() => import('./editor'));

function Kept({ note, carrying, writing }: { note: KeptNote; carrying: Carrying; /** The last keys are not on the device yet. */ writing: boolean }) {
  const say = useWords(noteWords);
  const online = useOnline();
  const [key, Icon] = writing ? ['writing', PenLine] as const : note.state === 'refused' ? ['refused', CircleAlert] as const : note.state === 'sent' ? ['sent', Check] as const : !online || carrying === 'offline' ? ['offline', CloudOff] as const : carrying === 'failed' ? ['failed', CloudOff] as const : ['waiting', Check] as const;
  // Its room does not depend on its words, or every pause in writing would move the page.
  return <p role="status" className={cx('flex min-w-0 flex-1 basis-32 items-center gap-1.5 text-small leading-snug', key === 'refused' ? 'text-error-text' : 'text-muted')}><Icon size={16} aria-hidden className="shrink-0" /><span>{say(key)}</span></p>;
}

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

function Open({ note, carrying, write, onChanged, onRemoved, onMoved }: { note: KeptNote; carrying: Carrying; write: (id: string, patch: Patch, seen: number) => Promise<string>; onChanged: () => void; onRemoved: () => void; onMoved: (to: string) => void }) {
  const say = useWords(noteWords);
  const shelf = useShelf();
  const navigate = useNavigate();
  const subjects = useSubjects();
  const [title, setTitle] = useState(note.title);
  const [asking, setAsking] = useState(false);
  const [writing, setWriting] = useState(false);
  const [card, setCard] = useState<string | null>(null);
  // The editor keeps its own state while it is open. It starts again only when another device's words arrive.
  const [first] = useState(note.doc);
  const [seen] = useState(note.origin);
  const moved = Boolean((useLocation().state as { moved?: boolean } | null)?.moved);
  const waiting = useRef<{ patch: Patch; timer?: ReturnType<typeof setTimeout> }>({ patch: {} });
  const flush = useRef(() => {});
  useEffect(() => {
    flush.current = () => {
      clearTimeout(waiting.current.timer);
      const { patch } = waiting.current;
      waiting.current = { patch: {} };
      if (Object.keys(patch).length > 0) void write(note.id, patch, seen).then((id) => { if (Object.keys(waiting.current.patch).length === 0) setWriting(false); onChanged(); if (id !== note.id) onMoved(id); });
    };
  });
  const put = (patch: Patch) => {
    setWriting(true);
    clearTimeout(waiting.current.timer);
    waiting.current = { patch: { ...waiting.current.patch, ...patch }, timer: setTimeout(() => flush.current(), 350) };
  };
  useEffect(() => {
    const leave = () => flush.current();
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', leave);
    return () => { window.removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', leave); leave(); };
  }, []);
  const report = note.kind === 'report';
  return (
    <div className={cx('grid items-start gap-(--gap)', report && '@5xl/page:grid-cols-[minmax(0,1fr)_18rem]')}>
      <Tile className="grid min-w-0 content-start gap-4 p-4 @2xl/page:p-7">
        <div data-chrome className="flex min-h-12 flex-wrap items-center justify-between gap-3">
          <Kept note={note} carrying={carrying} writing={writing} />
          <span className="flex shrink-0 items-center gap-1"><Button look="plain" className="text-small" onClick={() => { put({ kind: report ? 'note' : 'report' }); flush.current(); }}>{say(report ? 'asNote' : 'asReport')}</Button><IconButton label={say('remove')} onClick={() => setAsking(true)}><Trash2 size={19} aria-hidden /></IconButton></span>
        </div>
        {note.copy ? <Notice tone="due">{say('isCopy')}</Notice> : null}
        <Suspense fallback={<Skeleton className="h-[max(24rem,92dvh)]" />}>
          <NoteEditor doc={first} focused={moved} label={title || say('untitled')} onChange={put}
            onSelection={{ onCard: setCard, onAsk: (q) => void navigate(`/ask?q=${encodeURIComponent(q.slice(0, 400))}`), onSearch: openPalette }}>
            <input value={title} dir="auto" maxLength={200} aria-label={say('name')} placeholder={say('untitled')} onChange={(e) => { setTitle(e.target.value); put({ title: e.target.value }); }} className="w-full bg-transparent font-title text-title outline-none" />
          </NoteEditor>
        </Suspense>
        <div data-chrome className="max-w-xs"><SelectField label={say('subject')} value={note.subject_id ?? ''} onChange={(e) => { put({ subject_id: e.target.value || null }); flush.current(); }}><option value="">{say('noSubject')}</option>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField></div>
      </Tile>
      {report ? <ReportDesk note={note} /> : null}
      <Confirm open={asking} onClose={() => setAsking(false)} title={say('remove')} body={say('removeHint')} action={say('remove')} onConfirm={() => { waiting.current = { patch: {} }; void removeNote(shelf, note.id).then(() => { onChanged(); onRemoved(); }); }} />
      {card !== null ? <CardDialog open text={card} onClose={() => setCard(null)} {...(note.subject_id ? { subjectId: note.subject_id } : {})} /> : null}
    </div>
  );
}

function List({ notes, here }: { notes: KeptNote[]; here: string | undefined }) {
  const say = useWords(noteWords);
  const { comma, t, relativeDay } = useI18n();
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
      <span className="sr-only">{t('common.loading')}</span>
    </Tile>
  );
}

/** Everything written, on this device first. The page works the same with and without a connection. */
export function Notes() {
  const { noteId } = useParams();
  const say = useWords(noteWords);
  const { locale, dir } = useI18n();
  const wide = useWide();
  const shelf = useShelf();
  const navigate = useNavigate();
  const { state, soon, write, split } = useCarry();
  const stay = (to: string) => void navigate(`/notes/${to}`, { replace: true, state: { moved: true } });
  // Another device changed the open note at the same time. The learner stays with their own words, which are now a copy.
  const mine = split && split.from === noteId ? split.to : null;
  useEffect(() => { if (mine) void navigate(`/notes/${mine}`, { replace: true, state: { moved: true } }); }, [mine, navigate]);
  const all = useLive(async () => (await shelf.notes.orderBy('updated_at').reverse().toArray()).filter((n) => n.state !== 'removed'), [shelf]);
  const open = all?.find((n) => n.id === noteId);
  const begin = async (kind: 'note' | 'report') => {
    const id = await startNote(shelf, kind === 'report' ? { kind, doc: template(locale), title: '' } : {});
    soon();
    void navigate(`/notes/${id}`);
  };
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const head = (
    <PageHead thing="report" word="Notes" title={say('title')} hint={say('hint')} action={<><Button icon={<Plus size={18} aria-hidden />} onClick={() => void begin('note')}>{say('new')}</Button><Button look="quiet" icon={<FilePlus2 size={18} aria-hidden />} onClick={() => void begin('report')}>{say('newReport')}</Button></>} />
  );
  const desk = !noteId ? <Tile className="hidden place-content-center p-8 text-center text-muted lg:grid">{say('pick')}</Tile>
    : open ? <Open key={`${open.id}-${open.origin}`} note={open} carrying={state} write={write} onMoved={stay} onChanged={soon} onRemoved={() => void navigate('/notes', { replace: true })} /> : all && state !== 'busy' ? <Tile className="p-6"><p className="text-muted">{say(state === 'still' ? 'gone' : 'notHere')}</p></Tile> : <LoadingBlock lines={5} />;
  if (noteId && !wide) return <div className="grid grid-cols-1 gap-(--gap)"><Button look="plain" className="w-fit" icon={<Back size={18} aria-hidden />} onClick={() => void navigate('/notes')}>{say('back')}</Button>{desk}</div>;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      {noteId ? null : head}
      {!all ? <LoadingBlock lines={5} /> : all.length === 0 && !noteId ? <Tile className="p-2"><EmptyState drawing={<Sketch name="format" show />} title={say('nothing')} hint={say('nothingHint')} /></Tile> : (
        <div className="grid items-start gap-(--gap) lg:grid-cols-[18rem_minmax(0,1fr)]">
          <div ref={staysBeside} className="grid gap-(--gap) lg:beside-4">{noteId ? <Button icon={<Plus size={18} aria-hidden />} onClick={() => void begin('note')}>{say('new')}</Button> : null}<List notes={all} here={noteId} /></div>
          {desk}
        </div>
      )}
    </div>
  );
}
