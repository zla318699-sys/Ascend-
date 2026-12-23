import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { TextField } from '@/ui/field';

type Subject = Schemas['SubjectOut'];

export function Library() {
  const { t } = useI18n();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const subjects = useQuery({ queryKey: ['subjects'], queryFn: () => api.get<Subject[]>('/subjects') });
  const add = useMutation({ mutationFn: () => api.post<Subject>('/subjects', { title: title.trim() }), onSuccess: () => { setTitle(''); void client.invalidateQueries({ queryKey: ['subjects'] }); } });
  return (
    <div className="grid gap-6">
      <h1 className="text-title">{t('nav.library')}</h1>
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (title.trim()) add.mutate(); }}>
        <div className="min-w-56 flex-1"><TextField label={t('onboarding.subjectName')} value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" maxLength={120} /></div>
        <Button type="submit" busy={add.isPending} disabled={!title.trim()}>{t('common.add')}</Button>
      </form>
      {add.isError ? <ErrorState error={add.error} /> : null}
      {subjects.isPending ? <LoadingBlock /> : subjects.isError ? <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} /> : subjects.data.length === 0 ? <EmptyState title={t('today.emptyTitle')} hint={t('today.emptyHint')} /> : (
        <ul className="rule">{subjects.data.map((s) => <li key={s.id} className="py-4 font-title text-heading"><bdi>{s.title}</bdi></li>)}</ul>
      )}
    </div>
  );
}
