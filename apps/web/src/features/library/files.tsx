import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, FileText, RotateCw, Search, Trash2, Upload } from 'lucide-react';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, ApiError, url } from '@/api/client';
import { keys } from '@/api/queries';
import { sendFile } from '@/api/send-file';
import type { Schemas } from '@/api/types';
import { useI18n, type I18n } from '@/i18n';
import { Button, IconButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Confirm, Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock, Meter, Notice, useErrorText, useToast, type Tone } from '@/ui/feedback';
import { Sketch } from '@/ui/sketch';
import { cx } from '@/ui/cx';
import { Thing } from '@/ui/thing';
import { useLeaving } from '@/ui/moves';
import { Tile } from '@/ui/tile';
import { Working } from '@/ui/working';
import { DrivePicker } from './drive';
import { useSubject } from './subject';
import { dirOf } from '@/ui/direction';

type Doc = Schemas['DocumentOut'];
const busy = (d: Doc) => d.status === 'queued' || d.status === 'reading' || d.status === 'ocr';
const tone: Record<Doc['status'], Tone> = { queued: 'neutral', reading: 'due', ocr: 'due', ready: 'success', needs_attention: 'warning', failed: 'error' };
const MAX_MB = 60;

const pages = (list: unknown, { comma, number }: I18n) => (Array.isArray(list) ? list : []).slice(0, 12).map((n) => number(Number(n))).join(comma);

function SearchBox({ subjectId }: { subjectId: string }) {
  const { comma, t, number } = useI18n();
  const [text, setText] = useState('');
  const query = useDeferredValue(text.trim());
  const found = useQuery({ queryKey: ['search', subjectId, query], queryFn: ({ signal }) => api.get<Schemas['SearchOut']>('/search', { q: query, subject_id: subjectId }, signal), enabled: query.length > 1, placeholderData: (old) => old });
  const by = { words: t('library.byWords'), spelling: t('library.bySpelling'), meaning: t('library.byMeaning') };
  return (
    <search className="grid gap-3">
      <label className="relative block"><span className="sr-only">{t('library.search')}</span>
        <Search size={20} aria-hidden className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-icon-muted" />
        <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('library.search')} maxLength={200} className="field min-h-13 w-full rounded-full ps-12 pe-4 placeholder:text-subtle" /></label>
      {query.length < 2 ? null : found.isError ? <ErrorState error={found.error} /> : found.data && found.data.hits.length === 0 ? <p role="status" className="text-muted">{t('library.searchNone', { query })}</p> : (
        <ol aria-live="polite" className="rule tile ink-room px-5">
          {found.data?.hits.map((h) => (
            <li key={h.chunk_id}>
              <Link to={`/read/${h.document_id}?page=${h.page}`} className="grid gap-1 py-4 no-underline">
                <span className="flex flex-wrap justify-between gap-x-4 text-small text-muted"><bdi>{h.document_title}</bdi><span>{t('library.page', { page: number(h.page) })}{comma}{t('library.foundBy')} {h.found_by.map((f) => by[f]).join(' و')}</span></span>
                {h.heading ? <strong><bdi>{h.heading}</bdi></strong> : null}<span dir={dirOf(h.snippet)} className="text-small">{h.snippet}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </search>
  );
}

function UploadDialog({ open, onClose, subjectId, fromDrive }: { open: boolean; onClose: () => void; subjectId: string; fromDrive: boolean }) {
  const { t, number, percent } = useI18n();
  const client = useQueryClient();
  const toast = useToast();
  const say = useErrorText();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Doc['kind']>('study_guide');
  // The file on its way, and how much of it has arrived. A small one goes in one piece, so nothing is known until then.
  const [sent, setSent] = useState<{ name: string; done: number } | null>(null);
  // A file held over the place: it says that it will take it.
  const [over, setOver] = useState(false);
  const send = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) {
        if (file.size > MAX_MB * 1024 * 1024) throw new ApiError({ code: 'too_large', title: 'too large', status: 413 });
        setSent({ name: file.name, done: 0 });
        const doc = await sendFile(subjectId, file, kind, (done) => setSent({ name: file.name, done }));
        toast(t(busy(doc) ? 'library.uploaded' : 'library.duplicate', { name: file.name }), busy(doc) ? 'success' : 'info');
        void client.invalidateQueries({ queryKey: ['documents', subjectId] });
      }
    },
    onSuccess: () => { void client.invalidateQueries({ queryKey: keys.subjects }); onClose(); },
    onError: (error) => toast(say(error), 'error'),
    onSettled: () => setSent(null),
  });
  const take = (list: FileList | null) => { if (list?.length) send.mutate([...list]); };
  return (
    <Dialog open={open} onClose={onClose} title={t('library.upload')}>
      <Segmented label={t('library.kind')} value={kind} onChange={setKind} options={[{ value: 'study_guide', label: t('library.kindGuide') }, { value: 'exam', label: t('library.kindExam') }, { value: 'exam_solution', label: t('library.kindSolution') }]} />
      <button type="button" disabled={send.isPending} onClick={() => input.current?.click()} data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
        className="drop well grid min-h-36 place-items-center gap-1 border-2 border-dashed border-line-strong px-5 py-6 text-center hover:border-primary">
        {sent ? <Working doing="composing" /> : <Upload size={26} aria-hidden className="text-icon" />}
        <span className={cx('font-semibold', sent && 'sheen')}>{sent ? t('library.uploading', { name: sent.name }) : t('library.chooseFile')}</span>
        <span className="text-small text-muted">{t('library.uploadHint', { size: number(MAX_MB) })}</span>
      </button>
      {sent && sent.done > 0 ? <Meter value={sent.done} label={t('library.uploadingPart', { percent: percent(sent.done) })} tone="accent" /> : null}
      <input ref={input} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ''; }} aria-label={t('library.chooseFile')} />
      <DrivePicker subjectId={subjectId} start={fromDrive} />
    </Dialog>
  );
}

/** The first page of the file, small, like a sheet that lies there. It opens the file, as the title beside it does. */
const Sheet = ({ doc }: { doc: Doc }) => (
  <Link to={`/read/${doc.id}`} tabIndex={-1} aria-hidden className="block h-18 w-13 shrink-0 overflow-hidden rounded-[0.3rem] border border-line bg-white shadow-high transition-transform duration-(--time-press) ease-press hover:-rotate-2 hover:scale-105">
    <img src={url(`/documents/${doc.id}/cover`)} alt="" width={52} height={72} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
  </Link>
);

function FileRow({ doc, manage }: { doc: Doc; manage: boolean }) {
  const i18n = useI18n();
  const { t, tx, number } = i18n;
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const refresh = () => { void client.invalidateQueries({ queryKey: ['documents', doc.subject_id] }); void client.invalidateQueries({ queryKey: keys.subjects }); void client.invalidateQueries({ queryKey: keys.home }); };
  const again = useMutation({ mutationFn: () => api.post<Doc>(`/documents/${doc.id}/reprocess`), onSuccess: refresh });
  const [leaves, leave] = useLeaving(refresh);
  const remove = useMutation({ mutationFn: () => api.delete<void>(`/documents/${doc.id}`), onSuccess: () => { setAsking(false); leave(doc.id); } });
  const Icon = doc.kind === 'study_guide' ? FileText : ClipboardCheck;
  const d = doc.details as { concepts?: number; questions?: unknown[]; unreadable?: number[]; doubtful?: number[]; similar_to?: string | null };
  // A file that is ready says so in its line. A mark beside the name is for one that is not.
  const facts = [doc.status === 'ready' ? t('library.status.ready') : null, doc.page_count > 0 ? t('library.pages', { count: doc.page_count }) : null, d.concepts ? t('study.concepts', { count: d.concepts }) : null, d.questions?.length ? t('exam.questions', { count: d.questions.length }) : null].filter(Boolean).join(i18n.comma);
  const problem = doc.problem ? tx('library.problem', doc.problem).replace('{pages}', pages(d.unreadable, i18n)) : '';
  return (
    <li className={cx('grid gap-2 py-4', leaves(doc.id))}>
      <div className="flex flex-wrap items-start gap-3">
        {doc.has_cover ? <Sheet doc={doc} /> : <Icon size={22} strokeWidth={1.75} aria-hidden className="mt-1 shrink-0 text-icon" />}
        <div className="min-w-0 flex-[1_1_7rem]">
          {doc.page_count > 0 ? <Link to={`/read/${doc.id}`} className="font-semibold no-underline hover:underline"><bdi>{doc.title}</bdi></Link> : <bdi className="font-semibold">{doc.title}</bdi>}
          {busy(doc) ? <p className="flex items-center gap-2 text-small text-muted"><Working doing="weaving" />{doc.page_count > 0 ? <span className="sheen">{t('library.progress', { done: number(doc.pages_done), total: number(doc.page_count) })}</span> : null}</p> : <p className="text-small text-muted">{facts}</p>}
        </div>
        {doc.status === 'ready' ? null : <Chip tone={tone[doc.status]}>{t(`library.status.${doc.status}`)}</Chip>}
        {manage && !busy(doc) ? <div className="-my-2 flex"><IconButton label={`${t('library.readAgain')}: ${doc.title}`} disabled={again.isPending} onClick={() => again.mutate()}><RotateCw size={18} aria-hidden /></IconButton><IconButton label={`${t('library.removeFile')}: ${doc.title}`} onClick={() => setAsking(true)}><Trash2 size={18} aria-hidden /></IconButton></div> : null}
      </div>
      {busy(doc) && doc.page_count > 0 ? <Meter value={doc.pages_done / doc.page_count} label={t('library.progress', { done: number(doc.pages_done), total: number(doc.page_count) })} tone="accent" /> : null}
      {problem ? <Notice tone={doc.status === 'failed' ? 'error' : 'warning'}>{problem}</Notice> : null}
      {d.doubtful?.length ? <Notice tone="warning">{t('library.doubtful', { pages: pages(d.doubtful, i18n) })}</Notice> : null}
      {d.similar_to ? <p className="text-small text-muted">{t('library.similar')}</p> : null}
      <Confirm open={asking} onClose={() => setAsking(false)} onConfirm={() => remove.mutate()} busy={remove.isPending} title={`${t('library.removeFile')}: ${doc.title}`} body={t('library.removeFileHint')} action={t('library.removeFile')} />
    </li>
  );
}

/** The three shelves that a subject's files belong to. */
const GROUPS = [{ kind: 'study_guide', title: 'library.kindGuides', thing: 'book' }, { kind: 'exam', title: 'library.kindExams', thing: 'hourglass' }, { kind: 'exam_solution', title: 'library.kindSolutions', thing: 'key' }] as const;

export function Files() {
  const { t } = useI18n();
  const { subject, manage } = useSubject();
  const client = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  // Google's page sends the person back here, to the subject they started from.
  const [returned] = useState(() => params.get('drive'));
  const [uploading, setUploading] = useState(returned === 'connected');
  useEffect(() => {
    if (!returned) return;
    toast(t(returned === 'connected' ? 'library.driveDone' : 'library.driveFailed'), returned === 'connected' ? 'success' : 'error');
    setParams((now) => { now.delete('drive'); return now; }, { replace: true });
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const wasBusy = useRef(false);
  const docs = useQuery({
    queryKey: ['documents', subject.id],
    queryFn: async () => {
      const list = await api.get<Doc[]>(`/subjects/${subject.id}/documents`);
      const now = list.some(busy);
      // Reading just ended: concepts, lessons and suggestions are new.
      if (wasBusy.current && !now) { void client.invalidateQueries({ queryKey: keys.subjects }); void client.invalidateQueries({ queryKey: keys.home }); }
      wasBusy.current = now;
      return list;
    },
    refetchInterval: (query) => (query.state.data?.some(busy) ? 1500 : false),
  });
  const add = <Button className="w-fit" icon={<Upload size={20} aria-hidden />} onClick={() => setUploading(true)}>{t('library.upload')}</Button>;
  return (
    <div className="grid gap-6">
      {docs.data?.some((d) => d.status === 'ready' || d.status === 'needs_attention') ? <SearchBox subjectId={subject.id} /> : null}
      {docs.isPending ? <LoadingBlock /> : docs.isError ? <ErrorState error={docs.error} onRetry={() => void docs.refetch()} /> : docs.data.length === 0 ? <EmptyState drawing={<Sketch name="drawer" show />} title={t('library.noFiles')} hint={t('library.noFilesHint')} action={manage ? add : null} /> : (
        <>
          <div className="bento @4xl/page:grid-cols-2">
            {GROUPS.map(({ kind, title, thing }) => {
              const own = docs.data.filter((d) => d.kind === kind);
              return own.length === 0 ? null : (
                <Tile key={kind} className={cx('grid content-start px-5 pt-3 pb-1 @3xl/page:px-6', kind === 'study_guide' && '@4xl/page:row-span-2')}>
                  <header className="flex items-center gap-2"><Thing name={thing} sizes="4rem" className="-ms-1 w-14" /><h2 className="flex-1 text-heading">{t(title)}</h2><span className="text-small text-muted">{t('library.files', { count: own.length })}</span></header>
                  <ul className="rule">{own.map((d) => <FileRow key={d.id} doc={d} manage={manage} />)}</ul>
                </Tile>
              );
            })}
          </div>
          {manage ? add : null}
        </>
      )}
      <UploadDialog open={uploading} onClose={() => setUploading(false)} subjectId={subject.id} fromDrive={returned === 'connected'} />
    </div>
  );
}
