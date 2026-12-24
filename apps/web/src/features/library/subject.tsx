import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Outlet, useNavigate, useOutletContext, useParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useLessons, usePlant, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useI18n } from '@/i18n';
import { Button, IconButton } from '@/ui/button';
import { Tabs } from '@/ui/choice';
import { Confirm } from '@/ui/dialog';
import { ErrorState, LoadingBlock } from '@/ui/feedback';
import { PageHead } from '@/ui/stage';
import { thingFor } from '@/ui/things';

export interface SubjectContext { subject: Schemas['SubjectOut']; manage: boolean }
export const useSubject = () => useOutletContext<SubjectContext>();

export function SubjectPage() {
  const { subjectId = '' } = useParams();
  const { t, percent, relativeDay } = useI18n();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { permissions } = useAccount();
  const manage = permissions.includes('library.manage');
  const [removing, setRemoving] = useState(false);
  const subject = useQuery({ queryKey: keys.subject(subjectId), queryFn: () => api.get<Schemas['SubjectOut']>(`/subjects/${subjectId}`),
    // The list the person came from already knows the name, so the page opens with it.
    placeholderData: () => client.getQueryData<Schemas['SubjectOut'][]>(keys.subjects)?.find((s) => s.id === subjectId) });
  const plant = usePlant(subjectId);
  const lessons = useLessons(subjectId);
  const start = useStartLesson();
  const next = permissions.includes('learn') ? lessons.data?.find((l) => l.status === 'active') ?? lessons.data?.find((l) => l.status === 'new') : undefined;
  const milestones = useQuery({ queryKey: [...keys.plan, 'milestones'], queryFn: () => api.get<Schemas['MilestoneOut'][]>('/milestones') });
  const remove = useMutation({ mutationFn: () => api.delete<void>(`/subjects/${subjectId}`), onSuccess: () => { client.removeQueries({ queryKey: keys.subject(subjectId) }); void client.invalidateQueries(); void navigate('/library', { replace: true }); } });
  if (subject.isPending) return <LoadingBlock lines={4} />;
  if (subject.isError) return <ErrorState error={subject.error} onRetry={() => void subject.refetch()} back="/library" />;
  const seen = (plant.data?.leaves ?? []).filter((l) => l.answers > 0);
  const mastery = seen.length > 0 ? seen.reduce((sum, l) => sum + l.mastery, 0) / (plant.data?.leaves.length ?? 1) : null;
  const exam = milestones.data?.find((m) => m.subject_id === subjectId);
  const hint = [mastery === null ? null : t('library.mastery', { value: percent(mastery) }), exam ? t('library.examIn', { title: exam.title, when: relativeDay(`${exam.day}T12:00`) }) : null].filter(Boolean).join('، ');
  const root = `/library/${subjectId}`;
  return (
    <div className="grid gap-6">
      <PageHead thing={thingFor(subject.data.title)} moving {...(/^[\x20-\x7e]+$/.test(subject.data.title) ? { word: subject.data.title.split(' ')[0]! } : {})} title={<bdi className="names-subject">{subject.data.title}</bdi>} hint={hint || subject.data.description}
        action={next ? <Button busy={start.isPending} onClick={() => start.mutate({ lessonId: next.id })}>{t(next.status === 'active' ? 'study.continue' : 'study.start')}: <bdi className="max-w-[16ch] truncate">{next.title}</bdi></Button> : null}
        corner={manage ? <IconButton label={t('library.removeSubject')} onClick={() => setRemoving(true)}><Trash2 size={20} aria-hidden /></IconButton> : null} />
      <Tabs label={subject.data.title} items={[
        ...(subject.data.origin === 'starter' ? [] : [{ to: root, label: t('library.tabFiles'), end: true }]),
        { to: `${root}/lessons`, label: t('library.tabLessons') }, { to: `${root}/exams`, label: t('library.tabExams') }, { to: `${root}/map`, label: t('library.tabMap') },
        ...(manage ? [{ to: `${root}/questions`, label: t('library.tabQuestions') }] : []),
      ]} />
      <Outlet context={{ subject: subject.data, manage } satisfies SubjectContext} />
      <Confirm open={removing} onClose={() => setRemoving(false)} onConfirm={() => remove.mutate()} busy={remove.isPending} title={t('library.removeSubject')} body={t('library.removeSubjectHint')} action={t('library.removeSubject')} />
    </div>
  );
}
