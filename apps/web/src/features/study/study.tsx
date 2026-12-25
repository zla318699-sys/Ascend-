import { useQueries } from '@tanstack/react-query';
import { api } from '@/api/client';
import { keys, useStartLesson, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { ErrorState, Skeleton } from '@/ui/feedback';
import { Stage } from '@/ui/stage';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { LinkTile, Tile } from '@/ui/tile';
import { CycleDemo } from './cycle-demo';
import { LessonRow } from './lesson-row';

type Lesson = Schemas['LessonOut'];

const own = words({ title: 'استوديو التعلّم', hint: 'غيّر، وتوقّع، وشوف القاعدة بتشتغل خطوة خطوة: سويتشات، معالجات، SQL، Visual Basic وغيرها.' }, { title: 'Learning Studio', hint: 'Change something, guess, and watch the rule at work: switches, processors, SQL, Visual Basic and more.' });

/** The way into the simulations. It is open from the first day, because they need no file of the learner's. */
function StudioTile() {
  const say = useWords(own);
  return (
    <LinkTile to="/studio" tone="velvet" petal className="grid min-h-44 grid-cols-[1fr_auto] items-center overflow-hidden ps-6 @3xl/page:ps-8">
      <span className="grid gap-1 py-6"><span className="font-title text-title">{say('title')}</span><span className="measure text-muted">{say('hint')}</span></span>
      <Thing name="processor" sizes="14rem" className="w-40 self-end @3xl/page:w-52" />
    </LinkTile>
  );
}

export function Study() {
  const { comma, t, minutes } = useI18n();
  const subjects = useSubjects();
  const start = useStartLesson();
  const lessons = useQueries({ queries: (subjects.data ?? []).map((s) => ({ queryKey: keys.lessons(s.id), queryFn: () => api.get<Lesson[]>(`/subjects/${s.id}/lessons`) })) });
  if (subjects.isPending || lessons.some((l) => l.isPending)) return <div role="status" className="grid grid-cols-1 gap-(--gap)"><Skeleton className="h-[clamp(23rem,54dvh,29rem)] rounded-panel" /><Skeleton className="h-40 rounded-tile" /></div>;
  if (subjects.isError) return <ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} />;
  const all = lessons.flatMap((l) => l.data ?? []);
  if (all.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-(--gap)">
        <Stage thing="book" word="Learn" name={t('study.title')} title={t('study.empty')} hint={t('study.emptyHint')} action={<LinkButton size="large" to="/library">{t('today.emptyAction')}</LinkButton>} />
        <StudioTile />
        <CycleDemo />
      </div>
    );
  }
  const studied = all.some((l) => l.status === 'completed');
  // One clear thing to do: the lesson left open, otherwise the next new one.
  const lead = all.find((l) => l.status === 'active') ?? all.find((l) => l.status === 'new');
  const home = subjects.data.find((s) => s.id === lead?.subject_id);
  const active = lead?.status === 'active';
  const place = !lead ? t('study.hint') : active
    ? t('home.continueHint', { part: Math.min(lead.concepts.length, lead.done + lead.parked + 1), total: lead.concepts.length, subject: home?.title ?? '' })
    : `${home?.title ?? ''}${comma}${t('study.about', { time: minutes(lead.minutes) })}`;
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      <Stage thing={home ? thingFor(home.title) : 'book'} {...(home && /^[\x20-\x7e]+$/.test(home.title) ? { word: home.title.split(' ')[0]! } : {})} name={t('study.title')} title={lead ? <bdi>{lead.title}</bdi> : t('study.allDone')} hint={place}
        action={lead ? <Button size="large" busy={start.isPending} onClick={() => start.mutate({ lessonId: lead.id })}>{t(active ? 'study.continue' : 'study.start')}</Button> : <LinkButton size="large" to="/practice">{t('study.practiceStart')}</LinkButton>} />
      <StudioTile />
      {studied ? (
        <div className="bento @3xl/page:grid-cols-2">
          <LinkTile to="/practice" tone="accent" className="grid min-h-40 grid-cols-[1fr_auto] items-center overflow-hidden ps-6">
            <span className="grid gap-1 py-5"><span className="font-title text-heading">{t('study.practice')}</span><span className="text-small">{t('study.practiceHint')}</span></span>
            <Thing name="cards" sizes="10rem" className="w-36 self-end" />
          </LinkTile>
          <LinkTile to="/mistakes" className="grid min-h-40 grid-cols-[1fr_auto] items-center overflow-hidden ps-6">
            <span className="grid gap-1 py-5"><span className="font-title text-heading">{t('mistakes.title')}</span><span className="text-small text-muted">{t('mistakes.hint')}</span></span>
            <Thing name="lens" sizes="10rem" className="w-36 self-end" />
          </LinkTile>
        </div>
      ) : null}
      <div className="bento @4xl/page:grid-cols-2">
        {subjects.data.map((subject, i) => {
          const own = lessons[i]?.data ?? [];
          // Three at most. The rest, and what is finished, live on the subject page.
          const open = own.filter((l) => l.id !== lead?.id && (l.status !== 'completed' || l.parked > 0)).sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active'));
          if (open.length === 0) return null;
          return (
            <Tile key={subject.id} className="grid content-start gap-1 p-5 @3xl/page:p-6">
              <header className="flex flex-wrap items-center gap-3">
                <Thing name={thingFor(subject.title)} sizes="5rem" className="-ms-1 w-16" />
                <h2 className="min-w-0 flex-[1_1_6rem] text-heading"><bdi>{subject.title}</bdi></h2>
                <LinkButton to={`/library/${subject.id}/lessons`} look="plain" className="-me-3 text-small" aria-label={`${t('library.tabLessons')}: ${subject.title}`}>{t('library.tabLessons')}</LinkButton>
              </header>
              <div className="rule">{open.slice(0, 3).map((l) => <LessonRow key={l.id} lesson={l} />)}</div>
            </Tile>
          );
        })}
      </div>
    </div>
  );
}
