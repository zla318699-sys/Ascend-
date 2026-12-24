import { useQuery } from '@tanstack/react-query';
import { ArrowUpLeft, ArrowUpRight, BookOpen, CornerDownLeft, FileText, LibraryBig, MessageCircleQuestionMark, NotebookPen, Quote, Search, Sprout, Zap, type LucideIcon } from 'lucide-react';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useLook } from '@/ade/theme';
import { api } from '@/api/client';
import { useStartLesson } from '@/api/queries';
import { usePreferences } from '@/api/session';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useOnline } from '@/app/online';
import { practiceLink } from '@/features/advice/advice';
import { startNote, useShelf } from '@/features/notes/live';
import { template } from '@/features/notes/report';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { useLive } from '@/store/shelf';
import { cx } from '@/ui/cx';
import { useCatalogue } from './catalogue';
import { usePlaceEntries, WHERE, type PlaceId } from './commands';
import { createIndex, fromCatalogue, fromNotes, type Entry, type Kind } from './engine';
import { wordsOf } from './arabic';
import { dirOf } from '@/ui/direction';

const own = words({
  title: 'دوّر وانقل', placeholder: 'دوّر على مفهوم، درس، ملاحظة، أو صفحة', clear: 'امسح',
  go: 'روح لـ', subjects: 'في موادك', notes: 'في ملاحظاتك', files: 'جوه ملفاتك', ask: 'اسأل', askThis: 'اسأل: {q}', nothing: 'مفيش حاجة بالاسم ده.', nothingHint: 'جرّب كلمة تانية، أو اسأل عنها من موادك.', offline: 'من غير نت بندوّر في الأسماء والملاحظات بس، مش جوه الملفات.',
  found: { zero: 'مفيش نتايج', one: 'نتيجة واحدة', two: 'نتيجتين', few: '{count} نتايج', many: '{count} نتيجة', other: '{count} نتيجة' }, untitled: 'من غير عنوان', move: 'تنقّل', open: 'افتح', more: 'حاجات تانية', page: 'صفحة {page}',
  kind: { subject: 'مادة', lesson: 'درس', concept: 'مفهوم', document: 'ملف', note: 'ملاحظة', page: '' }, explain: 'ذاكر درسه', practise: 'اتدرّب عليه', askIt: 'اسأل عنه', map: 'شوفه في الخريطة', note: 'اكتب عنه', askAbout: 'يعني إيه {title}؟',
}, {
  title: 'Search and go', placeholder: 'Search for a concept, lesson, note or page', clear: 'Clear',
  go: 'Go to', subjects: 'In your subjects', notes: 'In your notes', files: 'Inside your files', ask: 'Ask', askThis: 'Ask: {q}', nothing: 'Nothing has this name.', nothingHint: 'Try another word, or ask about it from your subjects.', offline: 'Without a connection this looks at names and notes only, not inside files.',
  found: { zero: 'No results', one: 'One result', other: '{count} results' }, untitled: 'Untitled', move: 'Move', open: 'Open', more: 'More', page: 'Page {page}',
  kind: { subject: 'Subject', lesson: 'Lesson', concept: 'Concept', document: 'File', note: 'Note', page: '' }, explain: 'Study its lesson', practise: 'Practise it', askIt: 'Ask about it', map: 'See it on the map', note: 'Write about it', askAbout: 'What is {title}?',
});
const ICON: Record<Kind, LucideIcon> = { subject: LibraryBig, lesson: BookOpen, concept: Sprout, document: FileText, note: NotebookPen, page: Zap };
/** Shown before anything is typed: what is started most often. */
const FIRST: PlaceId[] = ['study', 'review', 'studio', 'practice', 'newNote', 'plan', 'mistakes', 'settings'];

interface Row { key: string; icon: LucideIcon; title: ReactNode; hint?: ReactNode; tag?: string; run: () => void; acts?: { label: string; run: () => void }[] }
interface Group { name: string; rows: Row[] }

/** One field that finds anything and starts anything. It works from the device, so it is as fast without a connection. */
export default function Palette({ query: first, onClose }: { query: string; onClose: () => void }) {
  const { t, locale, dir, number } = useI18n();
  const say = useWords(own);
  const me = useAccount();
  const look = useLook();
  const online = useOnline();
  const shelf = useShelf();
  const navigate = useNavigate();
  const { change } = usePreferences();
  const start = useStartLesson();
  const [query, setQuery] = useState(first);
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  const learns = me.permissions.includes('learn');
  const text = useDeferredValue(query);
  const names = useCatalogue(shelf);
  const notes = useLive(() => shelf.notes.toArray(), [shelf]);
  const pages = usePlaceEntries(learns, look.resolvedMode === 'dark', look.quiet);
  const index = useMemo(() => createIndex([...pages, ...fromCatalogue(names ?? []), ...fromNotes(notes ?? [], say('untitled'))]), [pages, names, notes, say]);
  const subjects = useMemo(() => new Map((names ?? []).filter((n) => n.kind === 'subject').map((n) => [n.id, n.title])), [names]);
  useEffect(() => { const node = box.current; if (node && !node.open) node.showModal(); }, []);

  // Words inside files are the server's to find. It is asked when the typing rests, and only for something to look for.
  const [resting, setResting] = useState(first);
  useEffect(() => { const timer = setTimeout(() => setResting(query.trim()), 350); return () => clearTimeout(timer); }, [query]);
  const inside = useQuery({ queryKey: ['search', resting], queryFn: ({ signal }) => api.get<Schemas['SearchOut']>('/search', { q: resting, limit: 5 }, signal), enabled: online && me.permissions.includes('library.read') && wordsOf(resting).join('').length > 2, staleTime: 60_000, retry: false });

  const go = (to: string) => { onClose(); void navigate(to); };
  const ask = (q: string) => go(`/ask?q=${encodeURIComponent(q)}`);
  const write = async (patch: Parameters<typeof startNote>[1]) => { const note = await startNote(shelf, patch); go(`/notes/${note}`); };
  const place = (which: PlaceId) => {
    if (which === 'newNote') void write({});
    else if (which === 'newReport') void write({ kind: 'report', doc: template(locale) });
    else if (which === 'dark' || which === 'light') { change({ mode: which }); onClose(); }
    else if (which === 'quiet' || which === 'loud') { change({ quiet: which === 'quiet' }); onClose(); }
    else go(WHERE[which]!);
  };
  const run = (e: Entry) => {
    if (e.kind === 'page') place(e.id as PlaceId);
    else if (e.kind === 'subject') go(`/library/${e.id}`);
    else if (e.kind === 'lesson') { if (learns) { onClose(); start.mutate({ lessonId: e.id }); } else go(`/library/${e.subject_id}/lessons`); }
    else if (e.kind === 'concept') go(`/library/${e.subject_id}/map?concept=${e.id}`);
    else if (e.kind === 'document') go(`/read/${e.id}`);
    else go(`/notes/${e.id}`);
  };
  const acts = (e: Entry): Row['acts'] => {
    if (!learns || (e.kind !== 'concept' && e.kind !== 'lesson' && e.kind !== 'subject')) return undefined;
    const lesson = e.kind === 'concept' ? e.lesson_id : null;
    return [
      ...(lesson ? [{ label: say('explain'), run: () => { onClose(); start.mutate({ lessonId: lesson }); } }] : []),
      ...(e.kind === 'lesson' ? [] : [{ label: say('practise'), run: () => go(practiceLink(e.subject_id, e.kind === 'concept' ? [e.id] : [])) }]),
      ...(e.kind === 'subject' ? [{ label: say('map'), run: () => go(`/library/${e.id}/map`) }] : [{ label: say('askIt'), run: () => ask(say('askAbout', { title: e.title })) }]),
      { label: say('note'), run: () => void write({ title: e.title, subject_id: e.subject_id, ...(e.kind === 'concept' ? { about: { kind: 'concept', id: e.id, step: null, page: null } } : {}) }) },
    ];
  };
  const row = (e: Entry): Row => {
    const more = acts(e);
    const subject = e.kind !== 'subject' && e.subject_id ? subjects.get(e.subject_id) : undefined;
    return { key: e.key, icon: ICON[e.kind], title: <bdi>{e.title}</bdi>, ...(e.kind === 'page' ? {} : { hint: <>{subject ? <><bdi>{subject}</bdi>{e.text ? '، ' : ''}</> : null}<bdi dir={dirOf(e.text)}>{e.text}</bdi></>, tag: say(`kind.${e.kind}`) }), run: () => run(e), ...(more ? { acts: more } : {}) };
  };
  const trimmed = text.trim();
  const groups: Group[] = !trimmed ? [{ name: say('go'), rows: FIRST.flatMap((f) => pages.filter((p) => p.id === f).map(row)) }] : [
    { name: say('go'), rows: index.find(trimmed, { kinds: ['page'], most: 4 }).map(row) },
    { name: say('subjects'), rows: index.find(trimmed, { kinds: ['subject', 'lesson', 'concept', 'document'], most: 7 }).map(row) },
    { name: say('notes'), rows: index.find(trimmed, { kinds: ['note'], most: 4 }).map(row) },
    { name: say('files'), rows: (resting === trimmed || resting === query.trim() ? inside.data?.hits ?? [] : []).slice(0, 4).map((h) => ({ key: `hit:${h.chunk_id}`, icon: Quote, title: <span dir={dirOf(h.snippet)} className="line-clamp-2 font-normal">{h.snippet}</span>, hint: <><bdi>{h.document_title}</bdi>، {say('page', { page: number(h.page) })}</>, run: () => go(`/read/${h.document_id}?page=${h.page}`) })) },
    ...(learns ? [{ name: say('ask'), rows: [{ key: 'ask', icon: MessageCircleQuestionMark, title: say('askThis', { q: trimmed }), run: () => ask(trimmed) }] }] : []),
  ];
  // A question goes to the tutor first; a name goes to what has it.
  const asks = /[؟?]\s*$/.test(trimmed) || wordsOf(trimmed).length > 4;
  const shown = (asks ? [...groups.slice(-1), ...groups.slice(0, -1)] : groups).filter((g) => g.rows.length > 0);
  const rows = shown.flatMap((g) => g.rows);
  const here = Math.min(at, rows.length - 1);
  const now = rows[here];
  const real = rows.filter((r) => r.key !== 'ask').length;
  const move = (to: number) => { const next = (to + rows.length) % rows.length; setAt(next); requestAnimationFrame(() => document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' })); };
  const press = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing || rows.length === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); move(here + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(here - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); now?.run(); }
  };
  const Out = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
    <dialog ref={box} aria-label={say('title')} onClose={onClose} onClick={(e) => { if (e.target === box.current) onClose(); }}
      className="sheet pane ink-room [--pane-fill:color-mix(in_oklab,var(--overlay),transparent_5%)] mx-auto mt-[max(0.75rem,9dvh)] mb-auto max-h-[80dvh] w-[min(42rem,calc(100vw-1.5rem))] overflow-hidden rounded-panel p-0">
      <div className="flex max-h-[80dvh] flex-col">
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={22} aria-hidden className="shrink-0 text-muted" />
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- it opens because someone asked to type */}
          <input autoFocus role="combobox" aria-expanded aria-controls={`${id}-list`} aria-activedescendant={now ? `${id}-${here}` : undefined} aria-label={say('placeholder')} aria-autocomplete="list" autoComplete="off" spellCheck={false} enterKeyHint="go" placeholder={say('placeholder')} value={query}
            onChange={(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown={press} className="min-h-16 w-full bg-transparent text-lead outline-none placeholder:text-subtle" />
          <button type="button" onClick={onClose} className="tap rounded-control px-2 text-small text-muted hover:text-ink">{t('common.close')}</button>
        </div>
        <p role="status" className="sr-only">{trimmed ? say('found', { count: real }) : ''}</p>
        <div id={`${id}-list`} role="listbox" aria-label={say('title')} className="grid gap-3 overflow-y-auto p-3">
          {trimmed && real === 0 && !inside.isFetching ? <div className="px-3 pt-3 pb-1"><p className="font-semibold">{say('nothing')}</p><p className="text-small text-muted">{say('nothingHint')}</p></div> : null}
          {shown.map((g) => (
            <div key={g.name} role="group" aria-label={g.name} className="grid gap-0.5">
              <p aria-hidden className="px-3 pb-1 text-small text-muted">{g.name}</p>
              {g.rows.map((r) => {
                const i = rows.indexOf(r);
                const on = i === here;
                return (
                  // Focus stays in the field, as a combobox wants. The keys above move the choice, and a press takes it.
                  // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
                  <div key={r.key} id={`${id}-${i}`} role="option" aria-selected={on} onPointerMove={() => { if (!on) setAt(i); }} onClick={r.run} className={cx('grid cursor-pointer grid-cols-[auto_1fr_auto] items-center gap-3 rounded-control px-3 py-2', on && 'well')}>
                    <span aria-hidden className={cx('grid size-9 place-items-center rounded-[0.7rem]', on ? 'bg-primary text-on-primary' : 'bg-primary-soft text-on-primary-soft')}><r.icon size={18} /></span>
                    <span className="grid min-w-0"><span className="truncate font-semibold">{r.title}</span>{r.hint ? <span className="truncate text-small text-muted">{r.hint}</span> : null}</span>
                    {r.tag ? <span className="text-micro text-muted">{r.tag}</span> : <Out size={16} aria-hidden className={cx('text-muted', !on && 'opacity-0')} />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <footer className="flex min-h-14 items-center gap-2 overflow-x-auto border-t border-line px-4 py-2 text-small [scrollbar-width:none]">
          {now?.acts ? <><span className="sr-only">{say('more')}</span>{now.acts.map((a) => <button key={a.label} type="button" onClick={a.run} className="clay tap shrink-0 rounded-full px-3.5 text-small whitespace-nowrap">{a.label}</button>)}</> : !online && trimmed ? <span className="text-muted">{say('offline')}</span> : (
            <span aria-hidden className="flex items-center gap-4 text-micro text-muted max-sm:hidden"><span><kbd className="font-mono">↑ ↓</kbd> {say('move')}</span><span className="flex items-center gap-1"><CornerDownLeft size={13} /> {say('open')}</span><span><kbd className="font-mono">Esc</kbd> {t('common.close')}</span></span>
          )}
        </footer>
      </div>
    </dialog>
  );
}
