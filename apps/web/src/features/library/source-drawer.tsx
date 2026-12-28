import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpenText, ChevronLeft, ChevronRight, RotateCw, Trash2 } from 'lucide-react';
import { lazy, Suspense, useCallback, useState } from 'react';
import { Link } from 'react-router';
import { api, url } from '@/api/client';
import { keys, useLessons } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useShelf } from '@/features/notes/live';
import { refreshCatalogue } from '@/features/search/catalogue';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { Confirm, Dialog } from '@/ui/dialog';
import { dirOf } from '@/ui/direction';
import { Chip, ErrorState, LoadingBlock, Meter, Notice, Skeleton } from '@/ui/feedback';
import { PageText } from './page-peek';
import { busy, kindKey, listed, tone, type Doc } from './file-words';
import { useSource } from './use-source';

const PdfPage = lazy(() => import('./pdf-page'));
const own = words({
  added: 'اتضاف {when}', page: 'صفحة {page} من {total}', shape: 'شكل الصفحة', image: 'الصفحة', text: 'الكلام', quote: 'الجملة اللي بتدوّر عليها', whole: 'اقراه كامل',
  how: { text: 'الكلام متاخد من الملف نفسه.', ocr: 'الكلام اتقرا من صورة. لو فيه حاجة غريبة، الصفحة هي الأصل.', unreadable: 'الصفحة دي ما اتقرتش، فمفيش منها دروس ولا أسئلة.' },
  lessons: 'الدروس اللي طلعت منه', none: 'مفيش دروس طلعت منه.', at: 'صفحة {page}', span: 'صفحات {from} لـ {to}', gone: 'الملف ده اتمسح أو مش بتاعك.',
}, {
  added: 'Added {when}', page: 'Page {page} of {total}', shape: 'How the page is shown', image: 'Page', text: 'Words', quote: 'The sentence you looked for', whole: 'Read all of it',
  how: { text: 'The words come from the file itself.', ocr: 'The words were read from a picture. Where something looks odd, the page is right.', unreadable: 'This page could not be read, so no lesson or question comes from it.' },
  lessons: 'Lessons made from it', none: 'No lesson was made from it.', at: 'page {page}', span: 'pages {from} to {to}', gone: 'This file was deleted or is not yours.',
});

function Page({ doc, page, quote, onTurn }: { doc: Doc; page: number; quote: string; onTurn: (page: number) => void }) {
  const { number, dir } = useI18n();
  const say = useWords(own);
  const { t } = useI18n();
  const [shape, setShape] = useState<'image' | 'text'>('image');
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => { setFailed(true); setShape('text'); }, []);
  const read = useQuery({ queryKey: ['page', doc.id, page], queryFn: () => api.get<Schemas['PageOut']>(`/documents/${doc.id}/pages/${page}`), staleTime: Infinity });
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const Back = dir === 'rtl' ? ChevronRight : ChevronLeft;
  return (
    <section className="grid grid-cols-1 gap-3">
      {quote ? <blockquote className="well grid gap-1 px-4 py-3"><p className="text-small text-muted">{say('quote')}</p><p dir={dirOf(quote)}>{quote}</p></blockquote> : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center"><IconButton label={t('library.readerPrev')} disabled={page <= 1} onClick={() => onTurn(page - 1)}><Back size={22} aria-hidden /></IconButton><span aria-live="polite" className="min-w-28 text-center text-small tabular-nums">{say('page', { page: number(page), total: number(doc.page_count) })}</span><IconButton label={t('library.readerNext')} disabled={page >= doc.page_count} onClick={() => onTurn(page + 1)}><Next size={22} aria-hidden /></IconButton></span>
        <div className="w-44"><Segmented label={say('shape')} hideLabel value={shape} onChange={setShape} options={[{ value: 'image', label: say('image') }, { value: 'text', label: say('text') }]} /></div>
      </div>
      {read.data ? <p className="text-small text-muted">{say(`how.${read.data.method}`)}</p> : null}
      {shape === 'text' ? <>{failed ? <Notice tone="warning">{t('library.problem.damaged')}</Notice> : null}<PageText documentId={doc.id} page={page} /></>
        : <Suspense fallback={<Skeleton className="h-[60dvh]" />}><div className="min-h-[50dvh] overflow-auto rounded-control border border-line bg-sunken"><PdfPage url={url(`/documents/${doc.id}/file`)} page={page} zoom={1} label={t('library.readerImage', { page: number(page), title: doc.title })} onError={fail} /></div></Suspense>}
    </section>
  );
}

/** One file of the learner, opened beside what named it: how it was read, the page itself, and what was made of it. */
export default function SourceDrawer({ manage, subject }: { manage: boolean; subject?: string | undefined }) {
  const i18n = useI18n();
  const { t, tx, comma, number, relativeDay } = i18n;
  const say = useWords(own);
  const client = useQueryClient();
  const shelf = useShelf();
  const { file, page, quote, turn, close } = useSource();
  // While it leaves, it still shows the one it had.
  const [last, setLast] = useState(file);
  if (file && file !== last) setLast(file);
  const id = file ?? last;
  const [asking, setAsking] = useState(false);
  const found = useQuery({ queryKey: ['document', id], queryFn: () => api.get<Doc>(`/documents/${id}`), enabled: Boolean(id), refetchInterval: (q) => (q.state.data && busy(q.state.data) ? 1500 : false) });
  const doc = found.data;
  const lessons = useLessons(doc?.subject_id);
  const refresh = () => { for (const queryKey of [['documents'], ['document', id], ['search'], keys.subjects, keys.home]) void client.invalidateQueries({ queryKey }); void refreshCatalogue(shelf).catch(() => undefined); };
  const again = useMutation({ mutationFn: () => api.post<Doc>(`/documents/${id}/reprocess`), onSuccess: refresh });
  const remove = useMutation({ mutationFn: () => api.delete<void>(`/documents/${id}`), onSuccess: () => { setAsking(false); close(); refresh(); } });
  const d = (doc?.details ?? {}) as { unreadable?: number[]; doubtful?: number[]; similar_to?: string | null };
  const made = (lessons.data ?? []).filter((l) => l.document_id === id);
  const at = doc ? Math.min(Math.max(1, doc.page_count), page) : page;
  return (
    <Dialog side open={Boolean(file)} onClose={() => { if (file) close(); }} title={doc?.title ?? ''} footer={doc ? <>
      {doc.page_count > 0 ? <LinkButton to={`/read/${doc.id}?page=${at}`} icon={<BookOpenText size={18} aria-hidden />}>{say('whole')}</LinkButton> : null}
      {manage && !busy(doc) ? <><Button look="quiet" icon={<RotateCw size={18} aria-hidden />} busy={again.isPending} onClick={() => again.mutate()}>{t('library.readAgain')}</Button><Button look="plain" icon={<Trash2 size={18} aria-hidden />} onClick={() => setAsking(true)}>{t('library.removeFile')}</Button></> : null}
    </> : undefined}>
      {found.isError ? <Notice tone="warning">{say('gone')}</Notice> : !doc ? <LoadingBlock lines={6} /> : <>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted">
          <span>{[t(kindKey[doc.kind]), subject, say('added', { when: relativeDay(doc.created_at) })].filter(Boolean).join(comma)}</span>
          <Chip tone={tone[doc.status]}>{t(`library.status.${doc.status}`)}</Chip>
        </p>
        {busy(doc) && doc.page_count > 0 ? <Meter value={doc.pages_done / doc.page_count} label={t('library.progress', { done: number(doc.pages_done), total: number(doc.page_count) })} tone="accent" /> : null}
        {doc.problem ? <Notice tone={doc.status === 'failed' ? 'error' : 'warning'}>{tx('library.problem', doc.problem).replace('{pages}', listed(d.unreadable, i18n))}</Notice> : null}
        {d.doubtful?.length ? <Notice tone="warning">{t('library.doubtful', { pages: listed(d.doubtful, i18n) })}</Notice> : null}
        {d.similar_to ? <p className="text-small text-muted">{t('library.similar')}</p> : null}
        {doc.page_count > 0 && !busy(doc) ? <Page key={doc.id} doc={doc} page={at} quote={quote} onTurn={turn} /> : null}
        {busy(doc) || doc.status === 'failed' ? null : (
          <section className="grid gap-1"><h3 className="font-semibold">{say('lessons')}</h3>
            {lessons.isPending ? <LoadingBlock lines={2} /> : made.length === 0 ? <p className="text-small text-muted">{say('none')}</p> : (
              <ul aria-label={say('lessons')} className="rule">{made.map((l) => { const { first_page: from, last_page: to } = l.source ?? {}; return (
                <li key={l.id}><Link to={`/library/${doc.subject_id}/lessons`} className="tap flex flex-wrap items-center justify-between gap-x-3 py-1.5 no-underline hover:underline"><bdi className="font-semibold">{l.title}</bdi>{from ? <span className="text-small text-muted">{from === to ? say('at', { page: number(from) }) : say('span', { from: number(from), to: number(to ?? from) })}</span> : null}</Link></li>
              ); })}</ul>
            )}
          </section>
        )}
        {again.isError || remove.isError ? <ErrorState error={again.error ?? remove.error} /> : null}
        <Confirm open={asking} onClose={() => setAsking(false)} onConfirm={() => remove.mutate()} busy={remove.isPending} title={`${t('library.removeFile')}: ${doc.title}`} body={t('library.removeFileHint')} action={t('library.removeFile')} />
      </>}
    </Dialog>
  );
}
