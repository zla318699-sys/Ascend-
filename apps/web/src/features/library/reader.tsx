import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { api, url } from '@/api/client';
import type { Schemas } from '@/api/types';
import { Backdrop, OfflineBanner } from '@/app/backdrop';
import { FocusFrame } from '@/app/focus';
import { PageProblem } from '@/app/problem';
import { useI18n } from '@/i18n';
import { IconButton } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { LoadingBlock, Notice, Skeleton } from '@/ui/feedback';
import { PageText } from './page-peek';
import { staysBelow, staysOnTop } from '@/ui/stays';

const PdfPage = lazy(() => import('./pdf-page'));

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
  if (doc.isError) return <FocusFrame onLeave={() => void navigate('/library')} leaveLabel={t('library.back')}><PageProblem error={doc.error} onRetry={() => void doc.refetch()} /></FocusFrame>;
  const Next = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const Back = dir === 'rtl' ? ChevronRight : ChevronLeft;
  return (
    <div className="relative flex min-h-dvh flex-col">
      <Backdrop />
      <OfflineBanner />
      <header ref={staysOnTop} data-chrome className="pane ink-room sticky top-2 z-20 mx-2 grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-tile px-2 py-1.5 sm:mx-auto sm:w-[min(60rem,calc(100%-2rem))] sm:px-3">
        <IconButton label={t('library.back')} onClick={() => void navigate(doc.data ? `/library/${doc.data.subject_id}` : '/library')}><X size={24} aria-hidden /></IconButton>
        <h1 className="truncate font-title text-lead"><bdi>{doc.data?.title}</bdi></h1>
        <div className="w-44 sm:w-52"><Segmented label={t('library.readerText')} hideLabel value={view} onChange={setView} options={[{ value: 'page', label: t('library.page', { page: number(page) }) }, { value: 'text', label: t('visual.asText') }]} /></div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 px-3 pt-5 pb-28 outline-none sm:px-6">
        {doc.isPending ? <LoadingBlock lines={6} /> : view === 'text' ? <>{failed ? <div className="mx-auto mb-3 max-w-3xl"><Notice tone="warning">{t('library.problem.damaged')}</Notice></div> : null}<PageText documentId={documentId} page={page} /></> : (
          <Suspense fallback={<Skeleton className="mx-auto h-[70dvh] max-w-3xl" />}><div className="leaf-over" data-leaf={page % 2}><PdfPage url={url(`/documents/${documentId}/file`)} page={page} zoom={zoom} label={t('library.readerImage', { page: number(page), title: doc.data.title })} onError={fail} /></div></Suspense>
        )}
      </main>
      <nav aria-label={t('library.readerPage', { page: number(page), total: number(total) })} data-chrome ref={staysBelow} className="pane ink-room fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto flex w-fit items-center justify-center gap-1 rounded-full px-2 py-1">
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
