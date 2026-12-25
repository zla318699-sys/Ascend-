import { ChevronLeft, ClipboardCheck, FileText } from 'lucide-react';
import { url } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { cx } from '@/ui/cx';
import { dirOf } from '@/ui/direction';
import { Chip } from '@/ui/feedback';
import { Working } from '@/ui/working';
import { busy, kindKey, tone, type Doc } from './file-words';

const own = words({ inside: 'جوه الملفات', open: 'افتح {title}، صفحة {page}' }, { inside: 'Inside the files', open: 'Open {title}, page {page}' });
const row = 'group grid w-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-4 py-3 text-start transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @3xl/page:px-5';
const Go = () => <ChevronLeft size={18} aria-hidden className="text-icon-muted transition-transform duration-(--motion-quick) group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5" />;

/** One file in one line. It opens beside the list, where everything else about it is. */
export function FileLine({ doc, subject, showKind, onOpen, leaving }: { doc: Doc; subject?: string | undefined; showKind?: boolean; onOpen: () => void; leaving?: string | undefined }) {
  const { comma, t, number } = useI18n();
  const d = doc.details as { concepts?: number; questions?: unknown[] };
  const facts = [subject, showKind ? t(kindKey[doc.kind]) : null, doc.status === 'ready' ? t('library.status.ready') : null, doc.page_count > 0 ? t('library.pages', { count: doc.page_count }) : null, d.concepts ? t('study.concepts', { count: d.concepts }) : null, d.questions?.length ? t('exam.questions', { count: d.questions.length }) : null].filter(Boolean).join(comma);
  const Icon = doc.kind === 'study_guide' ? FileText : ClipboardCheck;
  return (
    <li className={cx(leaving)}>
      <button type="button" onClick={onOpen} className={row}>
        {doc.has_cover ? <span className="block h-15 w-11 overflow-hidden rounded-[0.3rem] border border-line bg-white shadow-high"><img src={url(`/documents/${doc.id}/cover`)} alt="" width={44} height={60} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" /></span>
          : <span className="grid h-15 w-11 place-items-center rounded-[0.3rem] border border-line bg-sunken text-icon"><Icon size={20} strokeWidth={1.75} aria-hidden /></span>}
        <span className="grid min-w-0 gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><h3 className="font-semibold"><bdi>{doc.title}</bdi></h3>{doc.status === 'ready' ? null : <Chip tone={tone[doc.status]}>{t(`library.status.${doc.status}`)}</Chip>}</span>
          {busy(doc) ? <span className="flex items-center gap-2 text-small text-muted"><Working doing="weaving" />{doc.page_count > 0 ? <span className="sheen">{t('library.progress', { done: number(doc.pages_done), total: number(doc.page_count) })}</span> : null}</span> : <span className="text-small text-muted">{facts}</span>}
        </span>
        <Go />
      </button>
    </li>
  );
}

/** The places in the files that say what was typed. Each opens at its page, beside the list. */
export function Passages({ hits, onOpen, subjectOf }: { hits: Schemas['HitOut'][]; onOpen: (hit: Schemas['HitOut']) => void; subjectOf?: (documentId: string) => string | undefined }) {
  const { comma, t, number } = useI18n();
  const say = useWords(own);
  return (
    <section aria-label={say('inside')} className="tile ink-room overflow-clip">
      <h2 className="px-4 pt-4 pb-1 text-heading @3xl/page:px-5">{say('inside')}</h2>
      <ol aria-live="polite" className="rule">
        {hits.map((h) => (
          <li key={h.chunk_id}>
            <button type="button" onClick={() => onOpen(h)} aria-label={say('open', { title: h.document_title, page: t('library.page', { page: number(h.page) }) }).replace('، صفحة صفحة', '، صفحة')} className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3 text-start transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4 @3xl/page:px-5">
              <span className="grid min-w-0 gap-0.5">
                <span className="text-small text-muted">{[h.document_title, subjectOf?.(h.document_id), t('library.page', { page: number(h.page) })].filter(Boolean).map((x, i) => <span key={i}>{i > 0 ? comma : ''}<bdi>{x}</bdi></span>)}</span>
                {h.heading ? <strong><bdi>{h.heading}</bdi></strong> : null}
                <span dir={dirOf(h.snippet)} className="line-clamp-3">{h.snippet}</span>
              </span>
              <Go />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
