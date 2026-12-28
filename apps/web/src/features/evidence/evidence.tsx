import { useQuery } from '@tanstack/react-query';
import { CircleCheck, CircleDashed, CircleDot, CircleX, type LucideIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { api } from '@/api/client';
import { useStartLesson } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { practiceLink } from '@/features/practice/links';
import { SourceLine } from '@/features/study/source';
import { useI18n } from '@/i18n';
import { useWords, words } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { cx } from '@/ui/cx';
import { dirOf } from '@/ui/direction';
import { ErrorState, LoadingBlock } from '@/ui/feedback';
import { levelIcon, levelInk } from '@/features/progress/progress';

type Found = Schemas['EvidenceOut'];
type Answer = Schemas['AnswerSeen'];
const marks: Record<Answer['verdict'], LucideIcon> = { correct: CircleCheck, partial: CircleDot, incorrect: CircleX, blank: CircleDashed };
const ink: Record<Answer['verdict'], string> = { correct: 'text-success-text', partial: 'text-warning-text', incorrect: 'text-error-text', blank: 'text-icon-muted' };
const FEW = 5;

const own = words({
  rests: 'إتقانك {value}، محسوب من {answers} ({right}).', answers: { one: 'إجابة واحدة', two: 'إجابتين', few: '{count} إجابات', many: '{count} إجابة', other: '{count} إجابة' }, right: { zero: 'ولا واحدة صح', one: 'واحدة منهم صح', two: 'اتنين منهم صح', few: '{count} منهم صح', many: '{count} منهم صح', other: '{count} منهم صح' },
  weigh: 'إجابة الامتحان وزنها أكبر، والقديمة وزنها بيقل.', none: 'لسه ما جاوبتش عليه، فمفيش رقم.', fading: 'احتمال نسيانه {value} لو ما راجعتوش.', due: 'ميعاد مراجعته {when}.',
  last: 'آخر الإجابات', correct: 'صح', partial: 'ناقصة', incorrect: 'غلط', blank: 'من غير إجابة', guessed: 'بالتخمين', card: 'بطاقة المراجعة', lesson: 'في الدرس', practice: 'في التدريب', exam: 'في امتحان', review: 'في المراجعة', more: 'وكمان {count}',
  taught: 'بيتشرح في', from: 'ابدأ من الجزء {part} في {title}', source: 'مصدره', links: 'علاقاته', needs: 'مبني على', opens: 'بيتبني عليه', related: 'له علاقة بـ', contrasts: 'بيتقارن بـ', part_of: 'جزء من', holds: 'جواه',
  first: 'ابدأ بـ {title} الأول، لأنه مبني عليه وإتقانك فيه لسه قليل.', practise: 'اتدرّب عليه', practiseOther: 'اتدرّب على {title}', map: 'شوفه في الخريطة', noQuestions: 'مفيش أسئلة عليه لسه.',
}, {
  rests: 'Your mastery is {value}, from {answers} ({right}).', answers: { one: '1 answer', other: '{count} answers' }, right: { zero: 'none of them right', one: '1 of them right', other: '{count} of them right' },
  weigh: 'An answer in an exam weighs more, and old ones weigh less with time.', none: 'You have not answered on it yet, so there is no number.', fading: '{value} chance of being forgotten without a review.', due: 'Its review is due {when}.',
  last: 'Last answers', correct: 'Right', partial: 'Partly', incorrect: 'Wrong', blank: 'No answer', guessed: 'a guess', card: 'Review card', lesson: 'in the lesson', practice: 'in practice', exam: 'in an exam', review: 'in review', more: 'And {count} more',
  taught: 'Explained in', from: 'Start at part {part} of {title}', source: 'Its source', links: 'What it is tied to', needs: 'Stands on', opens: 'Leads to', related: 'Related to', contrasts: 'Compared with', part_of: 'Part of', holds: 'Holds',
  first: 'Begin with {title}: this stands on it, and your mastery of it is still low.', practise: 'Practise it', practiseOther: 'Practise {title}', map: 'See it on the map', noQuestions: 'There are no questions on it yet.',
});

function Answers({ answers, label }: { answers: Answer[]; label: string }) {
  const say = useWords(own);
  const { comma, relativeDay, tx } = useI18n();
  const [all, setAll] = useState(false);
  return (
    <div className="grid gap-1">
      <h4 className="text-small font-semibold">{label}</h4>
      <ul aria-label={label} className="grid gap-1.5">
        {answers.slice(0, all ? undefined : FEW).map((a, i) => {
          const Icon = marks[a.verdict];
          return (
            <li key={i} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2 text-small">
              <Icon size={18} aria-hidden className={cx('mt-0.5', ink[a.verdict])} />
              <span><strong className="font-semibold">{say(a.verdict)}{a.guessed ? ` (${say('guessed')})` : ''}</strong>{comma}{say(a.context)}{comma}{relativeDay(a.at)}{a.cause && a.verdict !== 'correct' && a.cause !== 'blank' ? `${comma}${tx('mistake', a.cause)}` : ''}
                <span dir={a.stem ? dirOf(a.stem) : undefined} className="line-clamp-2 text-muted">{a.stem || say('card')}</span></span>
            </li>
          );
        })}
      </ul>
      {!all && answers.length > FEW ? <Button look="plain" className="-ms-2 w-fit text-small" onClick={() => setAll(true)}>{say('more', { count: answers.length - FEW })}</Button> : null}
    </div>
  );
}

/** What the level of an idea rests on, where it is explained, what it stands on, and the step that helps. `onGo` moves to another idea without leaving the page. */
export function Evidence({ concept, onGo, onMap }: { concept: string; onGo?: ((concept: string) => void) | undefined; onMap?: boolean }) {
  const say = useWords(own);
  const { comma, t, percent, number, relativeDay } = useI18n();
  const start = useStartLesson();
  const id = useId();
  const found = useQuery({ queryKey: ['concepts', concept, 'evidence'], queryFn: () => api.get<Found>(`/concepts/${concept}/evidence`) });
  if (found.isPending) return <LoadingBlock lines={2} />;
  if (found.isError) return <ErrorState error={found.error} onRetry={() => void found.refetch()} />;
  const { leaf, answers, correct, lessons, links, sources, subject, questions } = found.data;
  // Something it stands on that is weaker than this: mending that comes first.
  const below = leaf.level === 'mastered' ? undefined : links.find((l) => l.role === 'needs' && (l.level === 'weak' || l.level === 'new'));
  const roles = (['needs', 'opens', 'part_of', 'holds', 'contrasts', 'related'] as const).map((role) => ({ role, all: links.filter((l) => l.role === role) })).filter((x) => x.all.length > 0);
  return (
    <div className="grid gap-4">
      <div className="grid gap-1 text-small">
        {leaf.answers > 0 ? <p><strong className="font-semibold">{say('rests', { value: percent(leaf.mastery), answers: say('answers', { count: leaf.answers }), right: say('right', { count: correct }) })}</strong> <span className="text-muted">{say('weigh')}</span></p> : <p>{say('none')}</p>}
        {leaf.answers > 0 && leaf.risk > 0.25 ? <p>{say('fading', { value: percent(leaf.risk) })}{leaf.due_at ? ` ${say('due', { when: relativeDay(leaf.due_at) })}` : ''}</p> : null}
      </div>
      {answers.length > 0 ? <Answers answers={answers} label={say('last')} /> : null}
      {below ? <p className="rounded-control bg-warning-soft px-3.5 py-2.5 text-small text-warning-text">{say('first', { title: below.concept.title })}</p> : null}
      <div className="flex flex-wrap gap-2">
        {questions > 0 ? <LinkButton to={practiceLink(subject.id, [below ? below.concept.id : concept])}>{below ? say('practiseOther', { title: below.concept.title }) : say('practise')}</LinkButton> : <p className="text-small text-muted">{say('noQuestions')}</p>}
        {below && questions > 0 ? <LinkButton look="quiet" to={practiceLink(subject.id, [concept])}>{say('practise')}</LinkButton> : null}
        {onMap ? null : <LinkButton look="plain" to={`/library/${subject.id}/map?concept=${concept}`}>{say('map')}</LinkButton>}
      </div>
      <dl className="grid gap-x-6 gap-y-3 text-small @2xl/page:grid-cols-2">
        {lessons.length > 0 ? <div><dt className="font-semibold">{say('taught')}</dt>{lessons.map((l) => <dd key={`${l.id}-${l.part}`}><Button look="plain" className="-ms-2 h-auto text-start text-small" busy={start.isPending && start.variables.lessonId === l.id} onClick={() => start.mutate({ lessonId: l.id, at: l.part - 1 })}>{say('from', { part: number(l.part), title: l.title })}</Button></dd>)}</div> : null}
        <div><dt className="font-semibold">{say('source')}</dt><dd><SourceLine source={sources[0]} /></dd></div>
        {roles.length > 0 ? (
          <div className="@2xl/page:col-span-2"><dt id={id} className="font-semibold">{say('links')}</dt>
            {roles.map(({ role, all }) => (
              <dd key={role} className="flex flex-wrap items-center gap-x-1.5"><span className="text-muted">{say(role)}:</span>
                {all.map((l) => {
                  const Icon = levelIcon[l.level];
                  const inside = <><Icon size={15} aria-hidden className={levelInk[l.level]} /><bdi>{l.concept.title}</bdi><span className="sr-only">{comma}{t(`insights.level.${l.level}`)}</span></>;
                  return onGo ? <button key={l.concept.id} type="button" onClick={() => onGo(l.concept.id)} className="tap inline-flex items-center gap-1 px-1 underline decoration-line-strong underline-offset-4 hover:text-ink">{inside}</button> : <span key={l.concept.id} className="inline-flex items-center gap-1 px-1 py-1">{inside}</span>;
                })}</dd>
            ))}</div>
        ) : null}
      </dl>
    </div>
  );
}
