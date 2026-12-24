import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useViewTransitionState } from 'react-router';
import { useLook } from '@/ade/theme';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { TextField } from '@/ui/field';
import { PageTitle, Section } from '@/ui/text';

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
  const { t } = useI18n();
  const client = useQueryClient();
  const starters = useQuery({ queryKey: ['starters'], queryFn: () => api.get<Schemas['StarterOut'][]>('/starters') });
  const add = useMutation({
    mutationFn: (slug: string) => api.post<Subject>(`/starters/${slug}`),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['starters'] }); void client.invalidateQueries({ queryKey: keys.subjects }); void client.invalidateQueries({ queryKey: keys.home }); },
  });
  if (!starters.data) return starters.isError ? <ErrorState error={starters.error} /> : <LoadingBlock />;
  return (
    <ul className="grid gap-x-10 sm:grid-cols-2">
      {starters.data.map((s) => (
        <li key={s.slug} className="flex items-center justify-between gap-4 border-b border-line py-4">
          <div className="min-w-0"><p className="font-semibold"><bdi>{s.title}</bdi></p><p className="text-small text-muted">{s.description}، {t('study.concepts', { count: s.concepts })}</p></div>
          {s.subject_id ? <LinkButton look="plain" to={`/library/${s.subject_id}/lessons`} aria-label={`${t('library.starterOpen')}: ${s.title}`}>{t('library.starterOpen')}</LinkButton>
            : <Button look="quiet" aria-label={`${t('library.starterAdd')}: ${s.title}`} busy={add.isPending && add.variables === s.slug} onClick={() => add.mutate(s.slug)}>{t('library.starterAdd')}</Button>}
        </li>
      ))}
    </ul>
  );
}

function SubjectCard({ subject: s }: { subject: Subject }) {
  const { t } = useI18n();
  const { still } = useLook();
  const to = `/library/${s.id}${s.origin === 'starter' ? '/lessons' : ''}`;
  // True only while this very card is on its way to its page, or back from it.
  const moving = useViewTransitionState(to);
  return (
    <Link to={to} viewTransition={!still} className="group flex h-full items-start justify-between gap-4 rounded-tile border border-line bg-surface px-5 py-5 no-underline transition-colors duration-(--motion-quick) hover:border-line-strong hover:bg-raised">
      <div className="grid min-w-0 gap-1"><h2 className="text-heading"><bdi className={moving ? 'names-subject' : undefined}>{s.title}</bdi></h2><p className="text-small text-muted">{s.origin === 'starter' ? '' : `${t('library.files', { count: s.documents })}، `}{t('study.concepts', { count: s.concepts })}</p></div>
      {s.origin === 'starter' ? <Chip>{t('library.starterTag')}</Chip> : null}
    </Link>
  );
}

export function Library() {
  const { t } = useI18n();
  const { permissions } = useAccount();
  const manage = permissions.includes('library.manage');
  const subjects = useSubjects();
  const [adding, setAdding] = useState(false);
  return (
    <div className="grid gap-10">
      <PageTitle title={t('library.title')} hint={t('library.hint')} action={manage ? <Button onClick={() => setAdding(true)}>{t('library.addSubject')}</Button> : null} />
      {subjects.isPending ? <LoadingBlock lines={4} /> : subjects.isError ? <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} /> : subjects.data.length === 0 ? <EmptyState title={t('library.empty')} hint={t('library.emptyHint')} /> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {subjects.data.map((s) => (
            <li key={s.id}><SubjectCard subject={s} /></li>
          ))}
        </ul>
      )}
      {/* After the subjects, so that nothing below them jumps when they arrive. */}
      {manage && !subjects.isPending ? <Section title={t('library.starters')} hint={t('library.startersHint')}><Starters /></Section> : null}
      <AddSubject open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
