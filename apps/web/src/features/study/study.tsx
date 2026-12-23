import { useQueries } from '@tanstack/react-query';
import { api } from '@/api/client';
import { keys, useStartLesson, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { Button, LinkButton } from '@/ui/button';
import { EmptyState, ErrorState, LoadingBlock } from '@/ui/feedback';
import { PageTitle, Section } from '@/ui/text';
import { LessonRow } from './lesson-row';

type Lesson = Schemas['LessonOut'];

function LeadLesson({ lesson, subject }: { lesson: Lesson; subject: string }) {
  const { t, minutes } = useI18n();
  const start = useStartLesson();
  const active = lesson.status === 'active';
  const place = active ? t('home.continueHint', { part: Math.min(lesson.concepts.length, lesson.done + lesson.parked + 1), total: lesson.concepts.length, subject }) : `${subject}، ${t('study.about', { time: minutes(lesson.minutes) })}`;
  return (
    <section className="grid gap-4 rounded-panel bg-linear-160 from-feature to-feature-deep px-6 py-7 text-on-feature sm:grid-cols-[1fr_auto] sm:items-center sm:px-9">
      <div className="grid gap-1"><h2 className="text-title"><bdi>{lesson.title}</bdi></h2><p className="text-on-feature-muted">{place}</p></div>
      <Button look="feature" busy={start.isPending} onClick={() => start.mutate({ lessonId: lesson.id })}>{t(active ? 'study.continue' : 'study.start')}</Button>
    </section>
  );
}

export function Study() {
  const { t } = useI18n();
  const subjects = useSubjects();
  const lessons = useQueries({ queries: (subjects.data ?? []).map((s) => ({ queryKey: keys.lessons(s.id), queryFn: () => api.get<Lesson[]>(`/subjects/${s.id}/lessons`) })) });
  if (subjects.isPending || lessons.some((l) => l.isPending)) return <LoadingBlock lines={5} />;
  if (subjects.isError) return <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} />;
  const all = lessons.flatMap((l) => l.data ?? []);
  const title = <PageTitle title={t('study.title')} hint={t('study.hint')} />;
  if (all.length === 0) return <div className="grid gap-6">{title}<EmptyState title={t('study.empty')} hint={t('study.emptyHint')} action={<LinkButton to="/library">{t('today.emptyAction')}</LinkButton>} /></div>;
  const studied = all.some((l) => l.status === 'completed');
  // One clear thing to do: the lesson left open, otherwise the next new one.
  const lead = all.find((l) => l.status === 'active') ?? all.find((l) => l.status === 'new');
  return (
    <div className="grid gap-9">
      {title}
      {lead ? <LeadLesson lesson={lead} subject={subjects.data.find((s) => s.id === lead.subject_id)?.title ?? ''} /> : null}
      {studied ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-tile bg-accent-soft px-6 py-5 text-on-accent-soft">
          <div><h2 className="text-heading">{t('study.practice')}</h2><p className="text-small">{t('study.practiceHint')}</p></div>
          <LinkButton to="/practice" look="quiet">{t('study.practiceStart')}</LinkButton>
        </section>
      ) : null}
      {subjects.data.map((subject, i) => {
        const own = lessons[i]?.data ?? [];
        // Two at most. The rest, and what is finished, live on the subject page.
        const open = own.filter((l) => l.id !== lead?.id && (l.status !== 'completed' || l.parked > 0)).sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active'));
        if (open.length === 0) return null;
        return (
          <Section key={subject.id} title={<bdi>{subject.title}</bdi>} action={<LinkButton to={`/library/${subject.id}/lessons`} look="plain" className="font-normal">{t('library.tabLessons')}</LinkButton>}>
            <div className="rule border-y border-line">{open.slice(0, 2).map((l) => <LessonRow key={l.id} lesson={l} />)}</div>
          </Section>
        );
      })}
    </div>
  );
}
