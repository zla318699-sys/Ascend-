import { useQueries, useQuery } from '@tanstack/react-query';
import { ClipboardCheck, FlaskConical, NotebookText, RotateCcw, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/client';
import { homeQuery, keys, useStartLesson, useSubjects } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { Introductions } from '@/features/library/subject-tile';
import { fits } from '@/features/search/arabic';
import { simsFor } from '@/features/studio/registry';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { ErrorState, Skeleton } from '@/ui/feedback';
import { Pieces } from '@/ui/progress';
import { SearchField } from '@/ui/search-field';
import { PageHead } from '@/ui/stage';
import { Section } from '@/ui/text';
import { Thing } from '@/ui/thing';
import { thingFor } from '@/ui/things';
import { Tile, TileHead } from '@/ui/tile';
import { Way } from '@/ui/way';
import { CycleDemo } from './cycle-demo';
import { nextPart } from './pieces';

type Lesson = Schemas['LessonOut'];
type Home = Schemas['HomeOut'];

const own = words({
  ways: 'شغل تاني دلوقتي', review: { one: 'راجع بطاقة واحدة', two: 'راجع بطاقتين', few: 'راجع {count} بطاقات', many: 'راجع {count} بطاقة', other: 'راجع {count} بطاقة' }, reviewWhy: 'معادهم جه، وحوالي {time}. اللي بيتراجع في وقته بيثبت.',
  exam: 'جرّب امتحان تجريبي', examWhy: '{title} {when}.', practice: 'أسئلة مخلوطة', weak: { one: 'مفهوم واحد محتاج شغل منك', two: 'مفهومين محتاجين شغل منك', few: '{count} مفاهيم محتاجة شغل منك', many: '{count} مفهوم محتاج شغل منك', other: '{count} مفهوم محتاج شغل منك' },
  lab: 'محاكاة تجرّبها بإيدك', labWhy: '{title}، من «{concept}» اللي بتذاكره', labAny: 'غيّر وتوقّع، وشوف القاعدة بتشتغل خطوة خطوة.',
  needs: 'مبني على «{title}»', needsNew: 'لسه ما ذاكرتوش', needsWeak: 'ومحتاج شغل منك', needsFirst: 'ابدأ بيه', subjects: 'موادك', find: 'دوّر في موادك', none: 'مفيش مادة أو درس بالاسم ده', done: 'خلّصت {done} من {total}', count: { one: 'درس واحد', two: 'درسين', few: '{count} دروس', many: '{count} درس', other: '{count} درس' }, next: 'الجاي: {title}', over: 'خلّصت دروسها كلها', lessons: 'كل الدروس', begin: 'ابدأ منين؟', beginHint: 'المواد دي كتب دروسها فريق ASCEND، وكل درس مكتوب عليه جه منين. ضيف واحدة وابدأ، أو ارفع ملف مادتك.',
}, {
  ways: 'Something else to do now', review: { one: 'Review one card', other: 'Review {count} cards' }, reviewWhy: 'They are due, and take about {time}. What is reviewed on time stays.',
  exam: 'Try a practice exam', examWhy: '{title} {when}.', practice: 'Mixed questions', weak: { one: 'One idea needs work', other: '{count} ideas need work' },
  lab: 'A simulation to try', labWhy: '{title}, from “{concept}” that you are studying', labAny: 'Change something, guess, and watch the rule at work step by step.',
  needs: 'Built on “{title}”', needsNew: 'not studied yet', needsWeak: 'which needs work', needsFirst: 'Start with it', subjects: 'Your subjects', find: 'Search your subjects', none: 'No subject or lesson by that name', done: '{done} of {total} done', count: { one: '1 lesson', other: '{count} lessons' }, next: 'Next: {title}', over: 'All its lessons are done', lessons: 'All lessons', begin: 'Where to start?', beginHint: 'The lessons of these subjects are written by the ASCEND team, and each says where it came from. Add one and start, or upload a file of your own.',
});

/** The one sitting to go on with, or the lesson that comes next: how far it is, what it is built on, and one button. */
function Now({ lesson, subject }: { lesson: Lesson; subject: Schemas['SubjectOut'] }) {
  const { comma, t, minutes, number } = useI18n();
  const say = useWords(own);
  const start = useStartLesson();
  const active = lesson.status === 'active';
  const total = lesson.concepts.length;
  const [need] = lesson.needs;
  const label = t(active ? 'study.continue' : 'study.start');
  return (
    <Tile tone="velvet" petal className="grid content-between gap-5 p-5 @3xl/page:p-7">
      <div className="grid gap-4">
        <Link to={`/library/${subject.id}/lessons`} className="flex min-h-11 w-fit items-center gap-2 text-small text-muted no-underline hover:underline"><Thing name={thingFor(subject.title)} sizes="3rem" className="-ms-1 w-10" /><bdi>{subject.title}</bdi></Link>
        <div className="grid gap-2">
          <h2 className="max-w-[26ch] text-title text-balance"><bdi>{lesson.title}</bdi></h2>
          <p className="text-muted">{active ? `${t('study.part', { current: (nextPart(lesson) ?? 0) + 1, total })}${comma}` : ''}{t('study.about', { time: minutes(lesson.minutes) })}</p>
          <Pieces pieces={lesson.states} label={t('study.progress', { done: number(lesson.done), total: number(total) })} className="mt-1 max-w-sm" />
        </div>
      </div>
      <div className="grid gap-3">
        {need ? (
          <p className="flex flex-wrap items-center gap-x-2 text-small"><span>{say('needs', { title: need.title })}{comma}{say(need.level === 'new' ? 'needsNew' : 'needsWeak')}.</span>
            {need.lesson_id ? <Button look="plain" className="text-small" busy={start.isPending && start.variables.lessonId === need.lesson_id} aria-label={`${say('needsFirst')}: ${need.title}`} onClick={() => start.mutate({ lessonId: need.lesson_id! })}>{say('needsFirst')}</Button> : null}
          </p>
        ) : null}
        <Button size="large" className="max-sm:w-full sm:w-fit" busy={start.isPending && start.variables.lessonId === lesson.id} aria-label={`${label}: ${lesson.title}`} onClick={() => start.mutate({ lessonId: lesson.id })}>{label}</Button>
      </div>
    </Tile>
  );
}

/** What else there is to do, the one that cannot wait first. Each says why it is here, and none of them closes the lesson. */
function Ways({ home, lead, studied }: { home: Home | undefined; lead: Lesson | undefined; studied: boolean }) {
  const { t, locale, minutes, relativeDay } = useI18n();
  const say = useWords(own);
  const due = home?.due ?? 0;
  const exam = home?.next_exam;
  const weak = (home?.overview.weak ?? 0);
  const ideas = [...(lead?.concepts ?? []), ...(home?.plant?.leaves ?? []).filter((l) => l.level === 'weak').map((l) => l.title)];
  const concept = ideas.find((title) => simsFor(title).length > 0);
  const sim = concept ? simsFor(concept)[0]! : null;
  return (
    <Tile className="grid content-start gap-1 p-3 @3xl/page:p-4">
      <h2 className="px-3 pt-2 pb-1 text-lead font-semibold">{say('ways')}</h2>
      <ul aria-label={say('ways')}>
        {due > 0 ? <li><Way to="/review" icon={RotateCcw} urgent title={say('review', { count: due })} why={say('reviewWhy', { time: minutes(Math.max(1, Math.round(due * 0.75))) })} /></li> : null}
        {exam && studied && exam.days_left <= 10 ? <li><Way to={`/exams?new&subject=${exam.subject_id}`} icon={ClipboardCheck} title={say('exam')} why={say('examWhy', { title: exam.title, when: relativeDay(`${exam.day}T12:00`) })} /></li> : null}
        {studied ? <li><Way to="/practice" icon={Shuffle} title={say('practice')} why={weak > 0 ? say('weak', { count: weak }) : t('study.practiceHint')} /></li> : null}
        <li><Way to={sim ? `/studio/${sim.id}` : '/studio'} icon={FlaskConical} title={say('lab')} why={sim ? say('labWhy', { title: sim.title[locale === 'ar' ? 0 : 1], concept: concept! }) : say('labAny')} /></li>
        {studied ? <li><Way to="/mistakes" icon={NotebookText} title={t('mistakes.title')} why={t('mistakes.hint')} /></li> : null}
      </ul>
    </Tile>
  );
}

/** Every subject in one line: how far it is, what comes next in it, and the way there. */
function Shelf({ subjects, lessons, lead }: { subjects: Schemas['SubjectOut'][]; lessons: Lesson[][]; lead: Lesson | undefined }) {
  const { comma, number, t } = useI18n();
  const say = useWords(own);
  const start = useStartLesson();
  const [query, setQuery] = useState('');
  const fit = fits(query);
  const shown = subjects.map((s, i) => ({ s, all: lessons[i] ?? [] })).filter(({ s, all }) => all.length > 0 && fit(s.title, ...all.map((l) => l.title)));
  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1"><h2 className="text-heading">{say('subjects')}</h2><SearchField label={say('find')} value={query} onChange={setQuery} className="w-full sm:w-72" /></div>
      <Tile className="px-4 @3xl/page:px-6">
        <ul aria-label={say('subjects')} className="rule">
          {shown.map(({ s, all }) => {
            const next = all.find((l) => l.status === 'active') ?? all.find((l) => l.status === 'new');
            const label = t(next?.status === 'active' ? 'study.continue' : 'study.start');
            return (
              <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-4 tiny:grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                <Thing name={thingFor(s.title)} sizes="4rem" className="w-13 tiny:hidden" />
                <div className="min-w-0">
                  <Link to={`/library/${s.id}/lessons`} className="font-title text-lead text-ink no-underline hover:underline"><bdi>{s.title}</bdi></Link>
                  <p className="text-small text-muted">{say('done', { done: number(all.filter((l) => l.status === 'completed').length), total: say('count', { count: all.length }) })}{comma}{next ? say('next', { title: next.title }) : say('over')}</p>
                </div>
                {/* The lesson above has its button already. One of a kind is enough. */}
                {next && next.id !== lead?.id ? <Button look="quiet" className="max-sm:col-span-2 tiny:col-span-1" busy={start.isPending && start.variables.lessonId === next.id} aria-label={`${label}: ${next.title}`} onClick={() => start.mutate({ lessonId: next.id })}>{label}</Button>
                  : <LinkButton look="quiet" className="max-sm:col-span-2 tiny:col-span-1" to={`/library/${s.id}/lessons`} aria-label={`${say('lessons')}: ${s.title}`}>{say('lessons')}</LinkButton>}
              </li>
            );
          })}
        </ul>
        {shown.length === 0 ? <p role="status" className="py-5 text-muted">{say('none')}</p> : null}
      </Tile>
    </section>
  );
}

export function Study() {
  const { t } = useI18n();
  const say = useWords(own);
  const { permissions } = useAccount();
  const subjects = useSubjects();
  const home = useQuery(homeQuery);
  const lessons = useQueries({ queries: (subjects.data ?? []).map((s) => ({ queryKey: keys.lessons(s.id), queryFn: () => api.get<Lesson[]>(`/subjects/${s.id}/lessons`) })) });
  const head = <PageHead thing="book" title={t('study.title')} hint={t('study.hint')} />;
  // Which lesson was open last, and what else waits, come with Today. Without them another lesson would stand here first and change under the hand.
  if (subjects.isPending || home.isPending || lessons.some((l) => l.isPending)) return <div role="status" className="grid grid-cols-1 gap-(--gap)">{head}<div className="bento @4xl/page:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"><Skeleton className="h-80 rounded-tile" /><Skeleton className="h-80 rounded-tile" /></div></div>;
  if (subjects.isError) return <div className="grid grid-cols-1 gap-(--gap)">{head}<ErrorState error={subjects.error} onRetry={() => void subjects.refetch()} /></div>;
  const all = lessons.flatMap((l) => l.data ?? []);
  if (all.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-(--gap)">
        {head}
        {permissions.includes('library.manage') ? <Section title={say('begin')} hint={say('beginHint')} action={<LinkButton look="quiet" to="/library">{t('today.emptyAction')}</LinkButton>}><Introductions /></Section> : <Tile className="p-6"><TileHead title={t('study.empty')} /><p className="text-muted">{t('study.emptyHint')}</p></Tile>}
        <CycleDemo />
        <Ways home={home.data} lead={undefined} studied={false} />
      </div>
    );
  }
  // One clear thing to do: the lesson left open last, otherwise the next new one.
  const lead = all.find((l) => l.id === home.data?.continue_lesson?.lesson_id) ?? all.find((l) => l.status === 'active') ?? all.find((l) => l.status === 'new');
  const place = subjects.data.find((s) => s.id === lead?.subject_id);
  return (
    <div className="grid grid-cols-1 gap-(--gap)">
      {head}
      <div className="bento @4xl/page:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {lead && place ? <Now lesson={lead} subject={place} /> : <Tile tone="velvet" petal className="grid content-center justify-items-start gap-4 p-6"><h2 className="text-title">{t('study.allDone')}</h2><LinkButton size="large" to="/practice">{t('study.practiceStart')}</LinkButton></Tile>}
        <Ways home={home.data} lead={lead} studied={all.some((l) => l.status === 'completed')} />
      </div>
      <Shelf subjects={subjects.data} lessons={lessons.map((l) => l.data ?? [])} lead={lead} />
    </div>
  );
}
