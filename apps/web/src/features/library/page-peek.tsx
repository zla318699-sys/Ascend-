import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useCallback, useState } from 'react';
import { api, url } from '@/api/client';
import type { Schemas } from '@/api/types';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { ErrorState, LoadingBlock, Notice, Skeleton } from '@/ui/feedback';
import { blocksOf } from '@/ui/text';
import { dirOf } from '@/ui/direction';

const PdfPage = lazy(() => import('./pdf-page'));
const own = words({ quote: 'الجملة اللي الكلام ده جاي منها', gone: 'الملف ده مش عندك دلوقتي، فالصفحة مش هتفتح.' }, { quote: 'The sentence this rests on', gone: 'This file is not here any more, so its page cannot be opened.' });

/** The words of a page as they were read, with a word of care where a picture was read. */
export function PageText({ documentId, page }: { documentId: string; page: number }) {
  const { t } = useI18n();
  const text = useQuery({ queryKey: ['page', documentId, page], queryFn: () => api.get<Schemas['PageOut']>(`/documents/${documentId}/pages/${page}`), staleTime: Infinity });
  if (text.isPending) return <LoadingBlock lines={5} />;
  if (text.isError) return <ErrorState error={text.error} onRetry={() => void text.refetch()} />;
  if (text.data.method === 'unreadable') return <Notice tone="warning">{t('library.readerUnreadable')}</Notice>;
  return (
    <article className="mx-auto grid max-w-3xl gap-3 tile ink-room px-6 py-7">
      {text.data.method === 'ocr' ? <Notice tone="warning">{t('library.readerOcr')}</Notice> : null}
      {blocksOf(text.data.text).map((b, i) => (b.list ? <ul key={i} className="list-inside list-disc">{b.items.map((x, n) => <li key={n} dir={dirOf(x)}>{x}</li>)}</ul> : b.text.startsWith('## ') ? <h2 key={i} dir={dirOf(b.text.slice(3))} className="pt-2 text-heading">{b.text.slice(3)}</h2> : <p key={i} dir={dirOf(b.text)} className="measure">{b.text}</p>))}
    </article>
  );
}

/** One page of a file beside what was taken from it: the sentence first, then the page as it was printed. */
export default function PagePeek({ source }: { source: Schemas['SourceRef'] }) {
  const { t, number } = useI18n();
  const say = useWords(own);
  const id = source.document_id!;
  const page = source.page ?? 1;
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  const file = useQuery({ queryKey: ['document', id], queryFn: () => api.get<Schemas['DocumentOut']>(`/documents/${id}`) });
  if (file.isError) return <Notice tone="warning">{say('gone')}</Notice>;
  return (
    <div className="grid gap-3">
      {source.quote ? <blockquote className="tile ink-room grid gap-1 px-5 py-4"><p className="text-small text-muted">{say('quote')}</p><p dir={dirOf(source.quote)} className="measure">{source.quote}</p><footer><SourceLine source={source} /></footer></blockquote> : <SourceLine source={source} />}
      {file.isPending ? <Skeleton className="h-[60dvh]" /> : failed ? <PageText documentId={id} page={page} />
        : <Suspense fallback={<Skeleton className="h-[60dvh]" />}><div className="max-h-[70dvh] overflow-auto rounded-control border border-line"><PdfPage url={url(`/documents/${id}/file`)} page={page} zoom={1} label={t('library.readerImage', { page: number(page), title: file.data.title })} onError={fail} /></div></Suspense>}
    </div>
  );
}
