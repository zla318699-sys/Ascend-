import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Outlet, useNavigate, useOutletContext, useParams } from 'react-router';
import { api } from '@/api/client';
import { keys, useLessons, usePlant, useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { practiceLink } from '@/features/advice/advice';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, IconButton, LinkButton } from '@/ui/button';
import { Tabs } from '@/ui/choice';
import { Confirm } from '@/ui/dialog';
import { ErrorState, Held, LoadingBlock } from '@/ui/feedback';
import { PageHead } from '@/ui/stage';
import { thingFor } from '@/ui/things';

export interface SubjectContext { subject: Schemas['SubjectOut']; manage: boolean }
export const useSubject = () => useOutletContext<SubjectContext>();
const own = words({ practise: 'اتدرّب على المادة' }, { practise: 'Practise this subject' });

/** What to do, and with what: under each other where the page is narrow, so the button is as tall for a short title as for a long one. */
const Onward = ({ what, children }: { what: string; children: ReactNode }) => <span className="grid justify-items-center gap-x-1.5 @2xl/stage:flex"><span>{what}:</span><bdi className="max-w-[18ch] truncate">{children}</bdi></span>;

export function SubjectPage() {
  const { subjectId = '' } = useParams();
  const { comma, t, percent, relativeDay } = useI18n();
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
  const say = useWords(own);
  const learns = permissions.includes('learn');
  const next = learns ? lessons.data?.find((l) => l.status === 'active') ?? lessons.data?.find((l) => l.status === 'new') : undefined;
  const milestones = useQuery({ queryKey: [...keys.plan, 'milestones'], queryFn: () => api.get<Schemas['MilestoneOut'][]>('/milestones') });
  const remove = useMutation({ mutationFn: () => api.delete<void>(`/subjects/${subjectId}`), onSuccess: () => { client.removeQueries({ queryKey: keys.subject(subjectId) }); void client.invalidateQueries(); void navigate('/library', { replace: true }); } });
  if (subject.isPending) return <LoadingBlock lines={4} />;
  if (subject.isError) return <ErrorState error={subject.error} onRetry={() => void subject.refetch()} back="/library" />;
  const seen = (plant.data?.leaves ?? []).filter((l) => l.answers > 0);
  const mastery = seen.length > 0 ? seen.reduce((sum, l) => sum + l.mastery, 0) / (plant.data?.leaves.length ?? 1) : null;
  const exam = milestones.data?.find((m) => m.subject_id === subjectId);
  const hint = [mastery === null ? null : t('library.mastery', { value: percent(mastery) }), exam ? t('library.examIn', { title: exam.title, when: relativeDay(`${exam.day}T12:00`) }) : null].filter(Boolean).join(comma);
  const root = `/library/${subjectId}`;
  return (
    <div className="grid gap-6">
      <PageHead thing={thingFor(subject.data.title)} moving {...(/^[\x20-\x7e]+$/.test(subject.data.title) ? { word: subject.data.title.split(' ')[0]! } : {})} title={<bdi className="names-subject">{subject.data.title}</bdi>} hint={<Held known={!plant.isLoading && !milestones.isLoading} lines={[2, 1]}>{hint || subject.data.description}</Held>}
        action={next ? <Button busy={start.isPending} onClick={() => start.mutate({ lessonId: next.id })}><Onward what={t(next.status === 'active' ? 'study.continue' : 'study.start')}>{next.title}</Onward></Button>
          : learns && lessons.isLoading && subject.data.concepts > 0 ? <Button className="invisible"><Onward what={t('study.start')}>{subject.data.title}</Onward></Button>
            : learns && lessons.data?.length ? <LinkButton look="quiet" to={practiceLink(subjectId, [])}>{say('practise')}</LinkButton> : null}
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
