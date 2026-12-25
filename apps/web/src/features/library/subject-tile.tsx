import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useViewTransitionState } from 'react-router';
import { useLook } from '@/ade/theme';
import { api } from '@/api/client';
import { keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { Ring } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Chip, ErrorState, LoadingBlock } from '@/ui/feedback';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { LinkTile, Tile } from '@/ui/tile';
import type { FileState } from './file-words';

export type Subject = Schemas['SubjectOut'];
export type Growth = Schemas['SubjectGrowth'];
export type Shape = 'grid' | 'list';
const own = words({
  holds: 'فيها: {list}', reading: { one: 'ملف بيتقري', two: 'ملفين بيتقروا', few: '{count} ملفات بتتقري', many: '{count} ملف بيتقري', other: '{count} ملف بيتقري' },
  unclear: { one: 'ملف محتاج نظرة', two: 'ملفين محتاجين نظرة', few: '{count} ملفات محتاجة نظرة', many: '{count} ملف محتاج نظرة', other: '{count} ملف محتاج نظرة' }, failed: { one: 'ملف ما اتقراش', two: 'ملفين ما اتقروش', few: '{count} ملفات ما اتقرتش', many: '{count} ملف ما اتقراش', other: '{count} ملف ما اتقراش' },
}, {
  holds: 'Holds: {list}', reading: { one: '1 file is being read', other: '{count} files are being read' }, unclear: { one: '1 file needs a look', other: '{count} files need a look' }, failed: { one: '1 file could not be read', other: '{count} files could not be read' },
});
export type States = Partial<Record<FileState, number>>;

const FRAME = 'grid h-full items-center gap-x-3.5';
/** The same three things in both shapes: the object, the name with its facts, and how much of it is held. */
const frame = (shape: Shape) => (shape === 'grid' ? cx(FRAME, 'grid-cols-[4.75rem_minmax(0,1fr)_auto] p-3.5 tiny:grid-cols-1 tiny:gap-y-2 @3xl/page:grid-cols-[5.5rem_minmax(0,1fr)_auto]') : cx(FRAME, 'grid-cols-[2.75rem_minmax(0,1fr)_auto] px-4 py-2.5 tiny:grid-cols-1 tiny:gap-y-2 @3xl/page:px-5'));

/** One subject: a small object, its name, and how much of it is held, in words and as a ring. Every one is the same size. */
export function SubjectTile({ subject: s, growth, shape = 'grid', holds, states }: { subject: Subject; growth: Growth | undefined; shape?: Shape; /** The ideas in it that a search was for. */ holds?: string[] | undefined; /** Its files that are not simply ready. */ states?: States | undefined }) {
  const { comma, t, percent } = useI18n();
  const say = useWords(own);
  const { still } = useLook();
  const to = `/library/${s.id}${s.origin === 'starter' ? '/lessons' : ''}`;
  // True only while this very tile is on its way to its page, or back from it.
  const moving = useViewTransitionState(to);
  const started = growth !== undefined && growth.seen > 0;
  const facts = [s.origin === 'starter' ? null : t('library.files', { count: s.documents }), s.concepts > 0 ? t('study.concepts', { count: s.concepts }) : null, started ? t('library.mastery', { value: percent(growth.mastery) }) : t('home.notStarted'), started && growth.fading > 0 ? t('library.fading', { count: growth.fading }) : null].filter(Boolean).join(comma);
  const body = (
    <>
      <Thing name={thingFor(s.title)} sizes={shape === 'grid' ? '6rem' : '3rem'} className={cx('w-full tiny:hidden', moving && 'names-thing')} />
      <span className="grid min-w-0 gap-0.5">
        <h3 className={shape === 'grid' ? 'font-title text-lead leading-snug' : 'font-semibold'}><bdi className={moving ? 'names-subject' : undefined}>{s.title}</bdi></h3>
        <span className="text-small text-muted">{facts}</span>
        {holds?.length ? <span className="text-small">{say('holds', { list: holds.join(comma) })}</span> : null}
        {states ? <span className="flex flex-wrap gap-1.5 empty:hidden">{states.reading ? <Chip tone="due">{say('reading', { count: states.reading })}</Chip> : null}{states.unclear ? <Chip tone="warning">{say('unclear', { count: states.unclear })}</Chip> : null}{states.failed ? <Chip tone="error">{say('failed', { count: states.failed })}</Chip> : null}</span> : null}
      </span>
      {started ? <Ring value={growth.mastery} label={t('library.mastery', { value: percent(growth.mastery) })}>{percent(growth.mastery).replace(/[%٪]/, '')}</Ring> : <ChevronLeft size={18} aria-hidden className="text-icon-muted tiny:hidden ltr:rotate-180" />}
    </>
  );
  return shape === 'grid' ? <LinkTile to={to} viewTransition={!still} className={frame(shape)}>{body}</LinkTile>
    : <Link to={to} viewTransition={!still} className={cx(frame(shape), 'no-underline transition-colors duration-(--motion-quick) hover:bg-sunken focus-visible:-outline-offset-4')}>{body}</Link>;
}

/** Introductions written by ASCEND, the ones that were taken and the ones that were not. Nothing here enters the library until the learner asks for it. */
export function Introductions({ subjects = [], growth, shape = 'grid', only, holds }: { subjects?: Subject[]; growth?: Map<string, Growth>; shape?: Shape; only?: (title: string, description: string, subjectId: string | null) => boolean; holds?: (subjectId: string) => string[] | undefined }) {
  const { comma, t } = useI18n();
  const client = useQueryClient();
  const starters = useQuery({ queryKey: ['starters'], queryFn: () => api.get<Schemas['StarterOut'][]>('/starters') });
  const add = useMutation({
    mutationFn: (slug: string) => api.post<Subject>(`/starters/${slug}`),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['starters'] }); void client.invalidateQueries({ queryKey: keys.subjects }); void client.invalidateQueries({ queryKey: keys.home }); },
  });
  if (!starters.data) return starters.isError ? <ErrorState error={starters.error} onRetry={() => void starters.refetch()} /> : <LoadingBlock />;
  const taken = new Map(subjects.map((s) => [s.id, s]));
  const rows = starters.data.filter((s) => !only || only(s.title, s.description, s.subject_id));
  return (
    <Shelf shape={shape}>
      {rows.map((s) => {
        const subject = s.subject_id ? taken.get(s.subject_id) ?? { id: s.subject_id, title: s.title, description: s.description, origin: 'starter' as const, archived_at: null, documents: 0, concepts: s.concepts } : null;
        if (subject) return <li key={s.slug}><SubjectTile subject={subject} growth={growth?.get(subject.id)} shape={shape} holds={holds?.(subject.id)} /></li>;
        const Frame = shape === 'grid' ? Tile : 'div';
        return (
          <li key={s.slug}><Frame className={frame(shape)}>
            <Thing name={thingFor(s.title)} sizes={shape === 'grid' ? '6rem' : '3rem'} className="w-full tiny:hidden" />
            <span className="grid min-w-0 gap-0.5"><h3 className={shape === 'grid' ? 'font-title text-lead leading-snug' : 'font-semibold'}><bdi>{s.title}</bdi></h3><span className="text-small text-muted">{s.description}{comma}{t('study.concepts', { count: s.concepts })}</span></span>
            <Button look="quiet" className="px-3 text-small" icon={<Plus size={16} aria-hidden />} aria-label={`${t('library.starterAdd')}: ${s.title}`} busy={add.isPending && add.variables === s.slug} onClick={() => add.mutate(s.slug)}><span className="@max-md/page:sr-only">{t('library.starterAdd')}</span></Button>
          </Frame></li>
        );
      })}
    </Shelf>
  );
}

/** Tiles beside each other, or lines in one tile. */
export const Shelf = ({ shape, children }: { shape: Shape; children: ReactNode }) => (shape === 'grid'
  ? <ul className="bento @3xl/page:grid-cols-2 @6xl/page:grid-cols-3">{children}</ul>
  : <ul className="rule tile ink-room overflow-clip">{children}</ul>);
