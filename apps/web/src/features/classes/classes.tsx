import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '@/api/client';
import { keys, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Chip, EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { SelectField, TextField } from '@/ui/field';
import { PageTitle, Section } from '@/ui/text';
import { JoinDialog, Spaces } from './join';
import { WorkList } from './work';

type Room = Schemas['ClassOut'];

function CreateClass({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const client = useQueryClient();
  const navigate = useNavigate();
  const subjects = useSubjects();
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const create = useMutation({ mutationFn: () => api.post<Room>('/classes', { name: name.trim(), subject_id: subject || null }), onSuccess: (room) => { void client.invalidateQueries({ queryKey: keys.classes }); void navigate(`/classes/${room.id}`); } });
  return (
    <Dialog open={open} onClose={onClose} title={t('classes.create')}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (name.trim()) create.mutate(); }}>
        {create.isError ? <ErrorState error={create.error} /> : null}
        <TextField label={t('classes.name')} dir="auto" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <SelectField label={t('classes.subject')} hint={t('classes.subjectHint')} value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">{t('classes.subjectNone')}</option>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</SelectField>
        <Button type="submit" className="w-fit" busy={create.isPending} disabled={!name.trim()}>{t('classes.create')}</Button>
      </form>
    </Dialog>
  );
}

export function Classes() {
  const { t } = useI18n();
  const me = useAccount();
  const teach = me.permissions.includes('classes.manage');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const rooms = useQuery({ queryKey: keys.classes, queryFn: () => api.get<Room[]>('/classes') });
  const work = useQuery({ queryKey: [...keys.classes, 'work'], queryFn: () => api.get<Schemas['AssignmentOut'][]>('/assignments') });
  const join = <Button look={teach ? 'quiet' : 'primary'} onClick={() => setJoining(true)}>{t('classes.join')}</Button>;
  const open = (work.data ?? []).filter((w) => !w.mine);
  const done = (work.data ?? []).filter((w) => w.mine);
  return (
    <div className="grid gap-9">
      <PageTitle title={t('classes.title')} action={<div className="flex flex-wrap gap-2">{teach ? <Button onClick={() => setCreating(true)}>{t('classes.create')}</Button> : null}{join}</div>} />
      {open.length > 0 ? <Section title={t('classes.work')}><WorkList items={open} showClass /></Section> : null}
      {rooms.isPending ? <LoadingBlock /> : rooms.isError ? <ErrorState error={rooms.error} onRetry={() => void rooms.refetch()} /> : rooms.data.length === 0 ? <EmptyState title={t('classes.none')} hint={t(teach ? 'classes.noneHint' : 'classes.noneStudent')} /> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rooms.data.map((r) => (
            <li key={r.id}>
              <Link to={`/classes/${r.id}`} className="grid h-full content-start gap-1 rounded-tile border border-line bg-surface px-5 py-5 no-underline transition-colors duration-(--motion-quick) hover:border-line-strong hover:bg-raised">
                <h2 className="flex items-start justify-between gap-3 text-heading"><bdi>{r.name}</bdi>{r.archived_at ? <Chip>{t('classes.archived')}</Chip> : null}</h2>
                <p className="text-small text-muted">{r.subject ? <><bdi>{r.subject}</bdi>، </> : null}{teach ? t('classes.students', { count: r.students }) : t('classes.teacher', { name: r.teacher })}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 ? <Section title={t('classes.done')}><WorkList items={done} showClass /></Section> : null}
      {me.memberships.length > 1 ? <Section title={t('institute.switchSpace')} hint={t('institute.spacesHint')}><Spaces /></Section> : null}
      <CreateClass open={creating} onClose={() => setCreating(false)} />
      <JoinDialog open={joining} onClose={() => setJoining(false)} />
    </div>
  );
}
