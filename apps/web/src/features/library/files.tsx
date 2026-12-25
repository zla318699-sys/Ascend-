import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { lazy, Suspense, useDeferredValue, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { api, ApiError } from '@/api/client';
import { keys } from '@/api/queries';
import { sendFile } from '@/api/send-file';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Dialog } from '@/ui/dialog';
import { EmptyState, ErrorState, LoadingBlock, Meter, useErrorText, useToast } from '@/ui/feedback';
import { SearchField } from '@/ui/search-field';
import { Sketch } from '@/ui/sketch';
import { cx } from '@/ui/cx';
import { Thing } from '@/ui/thing';
import { Tile } from '@/ui/tile';
import { Working } from '@/ui/working';
import { DrivePicker } from './drive';
import { FileLine, Passages } from './file-line';
import { busy, type Doc } from './file-words';
import { useSubject } from './subject';
import { useSource } from './use-source';

const SourceDrawer = lazy(() => import('./source-drawer'));
const MAX_MB = 60;

/** What the files say about what was typed: in one subject, or in all of them. */
export function usePassages(query: string, subjectId?: string) {
  const q = useDeferredValue(query.trim());
  return { q, found: useQuery({ queryKey: ['search', subjectId ?? 'all', q], queryFn: ({ signal }) => api.get<Schemas['SearchOut']>('/search', { q, ...(subjectId ? { subject_id: subjectId } : {}), limit: 12 }, signal), enabled: q.length > 1, placeholderData: (old) => old }) };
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
        void client.invalidateQueries({ queryKey: ['documents'] });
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
  const source = useSource();
  const [text, setText] = useState('');
  const { q, found } = usePassages(text, subject.id);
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
      {docs.data?.some((d) => d.status === 'ready' || d.status === 'needs_attention') ? <SearchField label={t('library.search')} value={text} onChange={setText} /> : null}
      {q.length < 2 ? null : found.isError ? <ErrorState error={found.error} /> : found.data?.hits.length === 0 ? <p role="status" className="text-muted">{t('library.searchNone', { query: q })}</p> : found.data ? <Passages hits={found.data.hits} onOpen={(h) => source.open(h.document_id, h.page, h.snippet)} /> : null}
      {docs.isPending ? <LoadingBlock /> : docs.isError ? <ErrorState error={docs.error} onRetry={() => void docs.refetch()} /> : docs.data.length === 0 ? <EmptyState drawing={<Sketch name="drawer" show />} title={t('library.noFiles')} hint={t('library.noFilesHint')} action={manage ? add : null} /> : (
        <>
          <div className="bento @4xl/page:grid-cols-2">
            {GROUPS.map(({ kind, title, thing }) => {
              const own = docs.data.filter((d) => d.kind === kind);
              return own.length === 0 ? null : (
                <Tile key={kind} className={cx('grid content-start overflow-clip', kind === 'study_guide' && '@4xl/page:row-span-2')}>
                  <header className="flex items-center gap-2 px-4 pt-3 pb-1 @3xl/page:px-5"><Thing name={thing} sizes="4rem" className="-ms-1 w-14" /><h2 className="flex-1 text-heading">{t(title)}</h2><span className="text-small text-muted">{t('library.files', { count: own.length })}</span></header>
                  <ul className="rule">{own.map((d) => <FileLine key={d.id} doc={d} onOpen={() => source.open(d.id)} />)}</ul>
                </Tile>
              );
            })}
          </div>
          {manage ? add : null}
        </>
      )}
      <Suspense fallback={null}><SourceDrawer manage={manage} /></Suspense>
      <UploadDialog open={uploading} onClose={() => setUploading(false)} subjectId={subject.id} fromDrive={returned === 'connected'} />
    </div>
  );
}
