import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LayoutGrid, Plus, Rows3, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { api } from '@/api/client';
import { homeQuery, keys, startersQuery, useSubjects } from '@/api/queries';
import { useAccount } from '@/app/guard';
import { useShelf } from '@/features/notes/live';
import { fits } from '@/features/search/arabic';
import { useCatalogue } from '@/features/search/catalogue';
import { createIndex, fromCatalogue } from '@/features/search/engine';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Dialog } from '@/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { Fold } from '@/ui/fold';
import { SearchField } from '@/ui/search-field';
import { Sketch } from '@/ui/sketch';
import { PageHead } from '@/ui/stage';
import { Tile } from '@/ui/tile';
import { useWide } from '@/ui/use-wide';
import { FileLine, Passages } from './file-line';
import { busy, kindKey, STATES, stateOf, type Doc, type FileState } from './file-words';
import { usePassages } from './files';
import { Introductions, Shelf, SubjectTile, type Shape, type States, type Subject } from './subject-tile';
import { useSource } from './use-source';

const SourceDrawer = lazy(() => import('./source-drawer'));
const own = words({
  find: 'دوّر في موادك وملفاتك', show: 'اعرض', subjects: 'مواد', files: 'ملفات', sort: 'الترتيب', recent: 'آخر مذاكرة', name: 'الاسم', weakest: 'الأضعف الأول', newest: 'الأحدث', shape: 'الشكل', grid: 'شبكة', list: 'قايمة',
  mine: 'موادك', mineNone: 'لسه ما ضفتش مادة من عندك. ضيف مادة وارفع مذكرتها، وهنطلّع منها الدروس والأسئلة.', ours: 'مواد من ASCEND', oursHint: 'دروسها كتبها فريق ASCEND مش إنت، وكل درس مكتوب عليه جه منين.', nothing: 'مفيش حاجة عن «{query}»',
  subject: 'المادة', everySubject: 'كل المواد', kind: 'النوع', everyKind: 'كل الأنواع', state: 'الحالة', everyState: 'كل الحالات', states: { ready: 'جاهز', reading: 'بيتقري', unclear: 'فيه حاجة مش واضحة', failed: 'ما اتقراش' },
  narrow: 'رتّب وفلتر', noFit: 'مفيش ملفات بالاختيارات دي', clear: 'شيل الاختيارات', noFiles: 'مفيش ملفات لسه', noFilesHint: 'افتح مادة من موادك وارفع مذكرتها أو امتحاناتها.',
}, {
  find: 'Search your subjects and files', show: 'Show', subjects: 'Subjects', files: 'Files', sort: 'Order', recent: 'Studied last', name: 'Name', weakest: 'Weakest first', newest: 'Newest', shape: 'Shape', grid: 'Grid', list: 'List',
  mine: 'Your subjects', mineNone: 'You have not added a subject of your own yet. Add one and its study guide, and we will make lessons and questions from it.', ours: 'Subjects by ASCEND', oursHint: 'Their lessons are written by the ASCEND team, not by you, and each says where it came from.', nothing: 'Nothing about “{query}”',
  subject: 'Subject', everySubject: 'All subjects', kind: 'Kind', everyKind: 'All kinds', state: 'State', everyState: 'All states', states: { ready: 'Ready', reading: 'Being read', unclear: 'Something is not clear', failed: 'Could not be read' },
  narrow: 'Order and filter', noFit: 'No files fit these choices', clear: 'Clear the choices', noFiles: 'No files yet', noFilesHint: 'Open one of your subjects and add its study guide or its exams.',
});
const KINDS = Object.keys(kindKey) as Doc['kind'][];
const SHAPE = 'ascend.library';
const readShape = (): Shape => { try { return localStorage.getItem(SHAPE) === 'list' ? 'list' : 'grid'; } catch { return 'grid'; } };

function AddSubject({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const add = useMutation({
    mutationFn: () => api.post<Subject>('/subjects', { title: title.trim() }),
    onSuccess: (subject) => { void client.invalidateQueries({ queryKey: keys.subjects }); void navigate(`/library/${subject.id}`); },
  });
  return (
    <Dialog open={open} onClose={onClose} title={t('library.addSubject')}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (title.trim()) add.mutate(); }}>
        {add.isError ? <ErrorState error={add.error} /> : null}
        <TextField label={t('library.subjectName')} dir="auto" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit" className="w-fit" busy={add.isPending} disabled={!title.trim()}>{t('common.add')}</Button>
      </form>
    </Dialog>
  );
}

const Part = ({ title, hint, action, children }: { title: string; hint?: string; action?: ReactNode; children: ReactNode }) => (
  <section aria-label={title} className="grid grid-cols-1 gap-3">
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2"><div className="grid gap-0.5"><h2 className="text-heading">{title}</h2>{hint ? <p className="text-small text-muted">{hint}</p> : null}</div>{action}</header>
    {children}
  </section>
);

/** What the learner owns first, then what ASCEND wrote. One field finds a subject by its name or by an idea in it, a file by its name, and the page that says it. */
export function Library() {
  const { t, number } = useI18n();
  const say = useWords(own);
  const wide = useWide();
  const [open, setOpen] = useState(false);
  const { permissions } = useAccount();
  const manage = permissions.includes('library.manage');
  const shelf = useShelf();
  const subjects = useSubjects();
  // Home knows how far each subject has grown, and which was studied last. The shelf waits for neither.
  const home = useQuery({ ...homeQuery, enabled: permissions.includes('learn') });
  // The introductions stand under the subjects. Asked for now, they do not wait for them on the way.
  useQuery({ ...startersQuery, enabled: manage });
  const docs = useQuery({ queryKey: ['documents', 'all'], queryFn: () => api.get<Doc[]>('/documents'), refetchInterval: (query) => (query.state.data?.some(busy) ? 2000 : false) });
  const [adding, setAdding] = useState(false);
  const [shape, setShape] = useState<Shape>(readShape);
  const [params, setParams] = useSearchParams();
  const put = (change: Record<string, string>) => { const next = new URLSearchParams(params); for (const [k, v] of Object.entries(change)) if (v) next.set(k, v); else next.delete(k); setParams(next, { replace: true, preventScrollReset: true, flushSync: true }); };
  const view = params.get('view') === 'files' ? 'files' : 'subjects';
  const sort = params.get('sort') ?? '', text = params.get('q') ?? '';
  const { q, found } = usePassages(docs.data?.length ? text : '');
  const source = useSource();

  // The ideas and lessons of each subject that the words fit, by any form of a word.
  const names = useCatalogue(shelf);
  const index = useMemo(() => createIndex(fromCatalogue(names ?? [])), [names]);
  const held = useMemo(() => {
    const by = new Map<string, string[]>();
    if (text.trim()) for (const f of index.find(text, { kinds: ['lesson', 'concept'], most: 120, every: true })) if (f.subject_id) { const list = by.get(f.subject_id) ?? []; if (!list.includes(f.title)) list.push(f.title); by.set(f.subject_id, list); }
    return by;
  }, [index, text]);
  const holds = (id: string) => held.get(id)?.slice(0, 3);

  const growth = new Map((home.data?.subjects ?? []).map((g) => [g.id, g]));
  const order = new Map((home.data?.subjects ?? []).map((g, i) => [g.id, i]));
  const all = subjects.data ?? [];
  const title = new Map(all.map((s) => [s.id, s.title]));
  const has = fits(text);
  const states = new Map<string, States>();
  for (const d of docs.data ?? []) { const state = stateOf(d); if (state !== 'ready') { const of = states.get(d.subject_id) ?? {}; of[state] = (of[state] ?? 0) + 1; states.set(d.subject_id, of); } }
  const byName = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title, 'ar');
  const mine = all.filter((s) => s.origin === 'user' && (!text.trim() || has(s.title, s.description) || held.has(s.id)))
    .sort((a, b) => (sort === 'name' ? byName(a, b) : sort === 'weakest' ? (growth.get(a.id)?.mastery ?? 0) - (growth.get(b.id)?.mastery ?? 0) : (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99)));
  const taken = all.filter((s) => s.origin === 'starter' && (!text.trim() || has(s.title, s.description) || held.has(s.id)));

  const subject = params.get('subject') ?? '', kind = params.get('kind') ?? '', state = params.get('state') as FileState | null;
  const chosen = Boolean(subject || kind || state);
  const files = (docs.data ?? []).filter((d) => (!subject || d.subject_id === subject) && (!kind || d.kind === kind) && (!state || stateOf(d) === state) && has(d.title, d.filename))
    .sort((a, b) => (sort === 'name' ? byName(a, b) : 0));
  const ownAll = all.filter((s) => s.origin === 'user');
  const passages = found.data && q.length > 1 ? found.data.hits : [];
  const nothing = text.trim() && !found.isFetching && passages.length === 0 && (view === 'files' ? files.length === 0 : mine.length === 0 && taken.length === 0);
  const sortValue = view === 'files' ? (sort === 'name' ? 'name' : '') : sort;
  // On a phone these fold behind one button, so that the first subject or file is in the first window.
  const ordering = (
    <SelectField label={say('sort')} value={sortValue} onChange={(e) => put({ sort: e.target.value })}>
      <option value="">{say(view === 'files' ? 'newest' : 'recent')}</option><option value="name">{say('name')}</option>{view === 'files' ? null : <option value="weakest">{say('weakest')}</option>}
    </SelectField>
  );
  const shapes = (
    <Segmented label={say('shape')} hideLabel value={shape} onChange={(v) => { setShape(v); try { localStorage.setItem(SHAPE, v); } catch { /* It holds until the page is closed. */ } }}
      options={[{ value: 'grid', label: <><LayoutGrid size={19} aria-hidden /><span className="sr-only">{say('grid')}</span></> }, { value: 'list', label: <><Rows3 size={19} aria-hidden /><span className="sr-only">{say('list')}</span></> }]} />
  );
  const choices = <>
    <SelectField label={say('subject')} value={subject} onChange={(e) => put({ subject: e.target.value })}><option value="">{say('everySubject')}</option>{ownAll.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
    <SelectField label={say('kind')} value={kind} onChange={(e) => put({ kind: e.target.value })}><option value="">{say('everyKind')}</option>{KINDS.map((k) => <option key={k} value={k}>{t(kindKey[k])}</option>)}</SelectField>
    <SelectField label={say('state')} value={state ?? ''} onChange={(e) => put({ state: e.target.value })}><option value="">{say('everyState')}</option>{STATES.map((x) => <option key={x} value={x}>{say(`states.${x}`)}</option>)}</SelectField>
    {chosen ? <Button look="plain" className="@max-3xl/page:justify-self-start" onClick={() => put({ subject: '', kind: '', state: '' })}>{say('clear')}</Button> : null}
  </>;
  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHead thing="cabinet" title={t('library.title')} hint={t('library.hint')} action={manage ? <Button icon={<Plus size={18} aria-hidden />} onClick={() => setAdding(true)}>{t('library.addSubject')}</Button> : null} />
      <Tile className="grid grid-cols-1 gap-2 p-3 @3xl/page:gap-3 @3xl/page:p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 @3xl/page:flex @3xl/page:gap-3">
          <SearchField label={say('find')} value={text} onChange={(v) => put({ q: v })} className="col-span-2 @3xl/page:min-w-0 @3xl/page:flex-1" />
          <div className="@3xl/page:w-48"><Segmented label={say('show')} hideLabel value={view} onChange={(v) => put({ view: v === 'files' ? 'files' : '', sort: sort === 'name' ? 'name' : '' })} options={[{ value: 'subjects', label: say('subjects') }, { value: 'files', label: say('files') }]} /></div>
          {wide ? <><div className="w-40">{ordering}</div>{view === 'subjects' ? <div className="w-28">{shapes}</div> : null}</>
            : <Button look="quiet" className="px-3.5" aria-expanded={open} aria-label={chosen ? `${say('narrow')} (${number(Number(Boolean(subject)) + Number(Boolean(kind)) + Number(Boolean(state)))})` : say('narrow')} title={say('narrow')} onClick={() => setOpen(!open)}><SlidersHorizontal size={19} aria-hidden />{chosen ? <span aria-hidden className="size-2 rounded-full bg-accent" /> : null}</Button>}
        </div>
        {wide ? view === 'files' && docs.data?.length ? <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-3">{choices}</div> : null
          : <Fold open={open}><div className="grid grid-cols-2 items-end gap-3 px-0.5 pt-1 pb-0.5">{ordering}{view === 'subjects' ? shapes : choices}</div></Fold>}
      </Tile>
      {view === 'files' ? <>
        {docs.isPending ? <LoadingBlock lines={4} /> : docs.isError ? <ErrorState error={docs.error} onRetry={() => void docs.refetch()} />
          : docs.data.length === 0 ? <Tile className="p-2"><EmptyState drawing={<Sketch name="drawer" show />} title={say('noFiles')} hint={say('noFilesHint')} /></Tile>
            : files.length > 0 ? <ul className="rule tile ink-room overflow-clip">{files.map((d) => <FileLine key={d.id} doc={d} showKind subject={title.get(d.subject_id)} onOpen={() => source.open(d.id)} />)}</ul>
              : text.trim() ? null : <Tile className="p-2"><EmptyState drawing={<Sketch name="loupe" show />} title={say('noFit')} /></Tile>}
      </> : subjects.isPending ? <div role="status" className="bento @3xl/page:grid-cols-2 @6xl/page:grid-cols-3">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-28 rounded-tile" />)}</div>
        : subjects.isError ? <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} />
          : text.trim() && mine.length === 0 ? null : (
            <Part title={say('mine')}>
              {mine.length > 0 ? <Shelf shape={shape}>{mine.map((s) => <li key={s.id}><SubjectTile subject={s} growth={growth.get(s.id)} shape={shape} holds={holds(s.id)} states={states.get(s.id)} /></li>)}</Shelf>
                : <Tile look="well" className="flex flex-wrap items-center justify-between gap-3 p-4"><p className="measure text-muted">{say('mineNone')}</p>{manage ? <Button look="quiet" icon={<Plus size={18} aria-hidden />} onClick={() => setAdding(true)}>{t('library.addSubject')}</Button> : null}</Tile>}
            </Part>
          )}
      {passages.length > 0 ? <Passages hits={passages} onOpen={(h) => source.open(h.document_id, h.page, h.snippet)} subjectOf={(id) => title.get(docs.data?.find((d) => d.id === id)?.subject_id ?? '')} /> : null}
      {nothing ? <Tile className="p-2"><EmptyState drawing={<Sketch name="loupe" show />} title={say('nothing', { query: text.trim() })} /></Tile> : null}
      {/* After the subjects, so that nothing below them jumps when they arrive. */}
      {view === 'files' || subjects.isPending || (text.trim() && taken.length === 0) ? null : manage || taken.length > 0 ? (
        <Part title={say('ours')} hint={say('oursHint')}>
          {manage ? <Introductions subjects={all} growth={growth} shape={shape} holds={holds} {...(text.trim() ? { only: (name, description, id) => has(name, description) || (id !== null && held.has(id)) } : {})} />
            : <Shelf shape={shape}>{taken.map((s) => <li key={s.id}><SubjectTile subject={s} growth={growth.get(s.id)} shape={shape} holds={holds(s.id)} /></li>)}</Shelf>}
        </Part>
      ) : null}
      <Suspense fallback={null}><SourceDrawer manage={manage} subject={title.get(docs.data?.find((d) => d.id === source.file)?.subject_id ?? '')} /></Suspense>
      <AddSubject open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
