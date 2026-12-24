import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useViewTransitionState } from 'react-router';
import { useLook } from '@/ade/theme';
import { api } from '@/api/client';
import { homeQuery, keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { Ring } from '@/features/today/parts';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { ErrorState, LoadingBlock, Skeleton } from '@/ui/feedback';
import { TextField } from '@/ui/field';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { LinkTile, Tile } from '@/ui/tile';

type Subject = Schemas['SubjectOut'];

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

/** Introductions written by ASCEND. Nothing here enters the library until the learner asks for it. */
export function Starters() {
  const { comma, t } = useI18n();
  const client = useQueryClient();
  const starters = useQuery({ queryKey: ['starters'], queryFn: () => api.get<Schemas['StarterOut'][]>('/starters') });
  const add = useMutation({
    mutationFn: (slug: string) => api.post<Subject>(`/starters/${slug}`),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['starters'] }); void client.invalidateQueries({ queryKey: keys.subjects }); void client.invalidateQueries({ queryKey: keys.home }); },
  });
  if (!starters.data) return starters.isError ? <ErrorState error={starters.error} /> : <LoadingBlock />;
  return (
    <ul className="bento @2xl/page:grid-cols-2 @5xl/page:grid-cols-3">
      {starters.data.map((s) => (
        <li key={s.slug} className="flex">
          <Tile className="grid w-full grid-cols-[minmax(0,6rem)_minmax(min-content,1fr)] items-center gap-x-3 py-3 ps-2 pe-4">
            <Thing name={thingFor(s.title)} sizes="7rem" className="w-full" />
            <div className="grid min-w-0 justify-items-start gap-0.5">
              <p className="font-semibold"><bdi>{s.title}</bdi></p>
              <p className="text-small text-muted">{s.description}{comma}{t('study.concepts', { count: s.concepts })}</p>
              {s.subject_id ? <LinkButton look="plain" className="-ms-3 text-small" to={`/library/${s.subject_id}/lessons`} aria-label={`${t('library.starterOpen')}: ${s.title}`}>{t('library.starterOpen')}</LinkButton>
                : <Button look="plain" className="-ms-3 text-small" icon={<Plus size={16} aria-hidden />} aria-label={`${t('library.starterAdd')}: ${s.title}`} busy={add.isPending && add.variables === s.slug} onClick={() => add.mutate(s.slug)}>{t('library.starterAdd')}</Button>}
            </div>
          </Tile>
        </li>
      ))}
    </ul>
  );
}

/** One subject as its object. The first one, which was studied last, is larger. On a narrow page the others are rows, so that a shelf of six is one look and not six. */
export function SubjectCard({ subject: s, growth, lead }: { subject: Subject; growth: Schemas['SubjectGrowth'] | undefined; lead: boolean }) {
  const { comma, t, percent } = useI18n();
  const { still } = useLook();
  const to = `/library/${s.id}${s.origin === 'starter' ? '/lessons' : ''}`;
  // True only while this very card is on its way to its page, or back from it.
  const moving = useViewTransitionState(to);
  const started = growth !== undefined && growth.seen > 0;
  return (
    <LinkTile to={to} viewTransition={!still} {...(lead ? { tone: 'velvet' as const, petal: true } : {})} className={cx('relative grid h-full overflow-hidden', lead ? '@2xl/page:grid-cols-[1fr_auto]' : 'grid-cols-[minmax(0,7rem)_minmax(min-content,1fr)] items-center @2xl/page:grid-cols-1 @2xl/page:content-between')}>
      {/* The name comes first for whoever listens; the object stands above it on the card. */}
      <div className={cx('grid content-between gap-3', lead ? 'p-5 @2xl/page:p-7' : 'order-2 py-4 pe-5 @2xl/page:px-5 @2xl/page:pt-0 @2xl/page:pb-5')}>
        <div className="grid gap-1">
          <h2 className={lead ? 'text-title' : 'text-heading'}><bdi className={moving ? 'names-subject' : undefined}>{s.title}</bdi></h2>
          <p className="text-small text-muted">{s.origin === 'starter' ? `${t('library.starterTag')}${comma}` : `${t('library.files', { count: s.documents })}${comma}`}{t('study.concepts', { count: s.concepts })}</p>
        </div>
        <div className="flex items-center gap-3">
          <Ring value={growth?.mastery ?? 0} label={started ? t('library.mastery', { value: percent(growth.mastery) }) : t('home.notStarted')}>{started ? percent(growth.mastery).replace(/[%٪]/, '') : ''}</Ring>
          <span aria-hidden className="text-small text-muted">{started ? t('library.mastery', { value: percent(growth.mastery) }) : t('home.notStarted')}{started && growth.fading > 0 ? <><br />{t('library.fading', { count: growth.fading })}</> : null}</span>
        </div>
      </div>
      <Thing name={thingFor(s.title)} first={lead} sizes={lead ? '18rem' : '12rem'} className={cx(lead ? 'mx-auto w-52 self-end @2xl/page:w-72' : 'order-1 ms-2 w-26 max-w-full @2xl/page:mx-auto @2xl/page:w-44', moving && 'names-thing')} />
    </LinkTile>
  );
}

export function Library() {
  const { t } = useI18n();
  const { permissions } = useAccount();
  const manage = permissions.includes('library.manage');
  const subjects = useSubjects();
  // Home knows how far each subject has grown, and which was studied last. The shelf waits for neither.
  const home = useQuery({ ...homeQuery, enabled: permissions.includes('learn') });
  const [adding, setAdding] = useState(false);
  const growth = new Map((home.data?.subjects ?? []).map((g, i) => [g.id, { ...g, i }]));
  const own = [...(subjects.data ?? [])].sort((a, b) => (growth.get(a.id)?.i ?? 99) - (growth.get(b.id)?.i ?? 99));
  return (
    <div className="grid gap-8">
      <PageHead thing="cabinet" word="Library" title={t('library.title')} hint={own.length > 0 || subjects.isPending ? t('library.hint') : t('library.emptyHint')}
        action={manage ? <Button icon={<Plus size={18} aria-hidden />} onClick={() => setAdding(true)}>{t('library.addSubject')}</Button> : null} />
      {subjects.isPending ? <div role="status" className="bento @2xl/page:grid-cols-2 @5xl/page:grid-cols-4"><Skeleton className="h-64 rounded-tile @2xl/page:col-span-2" /><Skeleton className="h-64 rounded-tile" /><Skeleton className="h-64 rounded-tile" /></div>
        : subjects.isError ? <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} /> : own.length === 0 ? null : (
          <ul className="bento @2xl/page:grid-cols-2 @5xl/page:grid-cols-4">
            {own.map((s, i) => <li key={s.id} className={cx(i === 0 && '@2xl/page:col-span-2', i === 0 && own.length > 3 && '@5xl/page:row-span-2')}><SubjectCard subject={s} growth={growth.get(s.id)} lead={i === 0} /></li>)}
            {/* Fills the grid where it would have a hole, and says what the hole is for. */}
            {manage && [1, 2, 4].includes(own.length) ? <li className="flex"><button type="button" onClick={() => setAdding(true)} className="well flex min-h-20 w-full flex-wrap items-center justify-center gap-2 @2xl/page:min-h-44 @2xl/page:flex-col rounded-tile border-2 border-dashed border-line-strong text-muted transition-colors duration-(--motion-quick) hover:border-primary hover:text-ink"><Plus size={26} aria-hidden />{t('library.another')}</button></li> : null}
          </ul>
        )}
      {/* After the subjects, so that nothing below them jumps when they arrive. */}
      {manage && !subjects.isPending ? <Section title={t('library.starters')} hint={t('library.startersHint')}><Starters /></Section> : null}
      <AddSubject open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
