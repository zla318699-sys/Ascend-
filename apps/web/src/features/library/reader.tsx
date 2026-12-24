import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { api, url } from '@/api/client';
import type { Schemas } from '@/api/types';
import { OfflineBanner } from '@/app/shell';
import { useI18n } from '@/i18n';
import { IconButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { ErrorState, LoadingBlock, Notice, Skeleton } from '@/ui/feedback';
import { blocksOf } from '@/ui/text';

const PdfPage = lazy(() => import('./pdf-page'));

function PageText({ documentId, page }: { documentId: string; page: number }) {
  const { t } = useI18n();
  const text = useQuery({ queryKey: ['page', documentId, page], queryFn: () => api.get<Schemas['PageOut']>(`/documents/${documentId}/pages/${page}`), staleTime: Infinity });
  if (text.isPending) return <LoadingBlock lines={5} />;
  if (text.isError) return <ErrorState error={text.error} onRetry={() => void text.refetch()} />;
  if (text.data.method === 'unreadable') return <Notice tone="warning">{t('library.readerUnreadable')}</Notice>;
  return (
    <article className="mx-auto grid max-w-3xl gap-3 rounded-tile border border-line bg-surface px-6 py-7">
      {text.data.method === 'ocr' ? <Notice tone="warning">{t('library.readerOcr')}</Notice> : null}
      {blocksOf(text.data.text).map((b, i) => (b.list ? <ul key={i} className="list-inside list-disc">{b.items.map((x, n) => <li key={n} dir="auto">{x}</li>)}</ul> : b.text.startsWith('## ') ? <h2 key={i} dir="auto" className="pt-2 text-heading">{b.text.slice(3)}</h2> : <p key={i} dir="auto" className="measure">{b.text}</p>))}
    </article>
  );
}

/** One page at a time, as printed or as text. The address keeps the page, so a citation is a link. */
export function Reader() {
  const { documentId = '' } = useParams();
  const { t, number, dir } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState<'page' | 'text'>('page');
  const [failed, setFailed] = useState(false);
  const doc = useQuery({ queryKey: ['document', documentId], queryFn: () => api.get<Schemas['DocumentOut']>(`/documents/${documentId}`) });
  const total = Math.max(1, doc.data?.page_count ?? 1);
  const page = Math.min(total, Math.max(1, Number(params.get('page')) || 1));
  const go = useCallback((next: number) => { if (next >= 1 && next <= total) { setParams({ page: String(next) }, { replace: true }); window.scrollTo({ top: 0 }); } }, [setParams, total]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === forward || e.key === 'PageDown') go(page + 1);
      else if (e.key === back || e.key === 'PageUp') go(page - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [dir, go, page]);
  const fail = useCallback(() => { setFailed(true); setView('text'); }, []);
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const Back = dir === 'rtl' ? ChevronRight : ChevronLeft;
  return (
    <div className="flex min-h-dvh flex-col">
      <OfflineBanner />
      <header data-chrome className="sticky top-0 z-20 grid grid-cols-[auto_1fr_auto] items-center gap-2 border-b border-line bg-glass px-3 py-1.5 backdrop-blur-xl sm:px-5">
        <IconButton label={t('library.back')} onClick={() => void navigate(doc.data ? `/library/${doc.data.subject_id}` : '/library')}><X size={24} aria-hidden /></IconButton>
        <h1 className="truncate font-title text-lead"><bdi>{doc.data?.title}</bdi></h1>
        <div className="w-44 sm:w-52"><Segmented label={t('library.readerText')} hideLabel value={view} onChange={setView} options={[{ value: 'page', label: t('library.page', { page: number(page) }) }, { value: 'text', label: t('visual.asText') }]} /></div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 bg-sunken px-3 pt-4 pb-28 outline-none sm:px-6">
        {doc.isPending ? <LoadingBlock lines={6} /> : doc.isError ? <ErrorState error={doc.error} back="/library" /> : view === 'text' ? <>{failed ? <div className="mx-auto mb-3 max-w-3xl"><Notice tone="warning">{t('library.problem.damaged')}</Notice></div> : null}<PageText documentId={documentId} page={page} /></> : (
          <Suspense fallback={<Skeleton className="mx-auto h-[70dvh] max-w-3xl" />}><PdfPage url={url(`/documents/${documentId}/file`)} page={page} zoom={zoom} label={t('library.readerImage', { page: number(page), title: doc.data.title })} onError={fail} /></Suspense>
        )}
      </main>
      <nav aria-label={t('library.readerPage', { page: number(page), total: number(total) })} data-chrome className="safe-bottom fixed inset-x-0 bottom-0 z-20 flex items-center justify-center gap-2 border-t border-line bg-glass px-3 pt-1.5 backdrop-blur-xl">
        <IconButton label={t('library.readerPrev')} disabled={page <= 1} onClick={() => go(page - 1)}><Back size={24} aria-hidden /></IconButton>
        <span className="min-w-32 text-center text-small" aria-live="polite">{t('library.readerPage', { page: number(page), total: number(total) })}</span>
        <IconButton label={t('library.readerNext')} disabled={page >= total} onClick={() => go(page + 1)}><Next size={24} aria-hidden /></IconButton>
        {view === 'page' ? <>
          <IconButton label={t('library.readerZoomOut')} disabled={zoom <= 0.75} onClick={() => setZoom((z) => z - 0.25)}><ZoomOut size={20} aria-hidden /></IconButton>
          <IconButton label={t('library.readerZoomIn')} disabled={zoom >= 3} onClick={() => setZoom((z) => z + 0.25)}><ZoomIn size={20} aria-hidden /></IconButton>
        </> : null}
      </nav>
    </div>
  );
}
