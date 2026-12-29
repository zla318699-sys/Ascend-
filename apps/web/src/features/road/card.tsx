import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useStartLesson } from '@/api/queries';
import { practiceLink } from '@/features/practice/links';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Button, LinkButton } from '@/ui/button';
import { useErrorText } from '@/ui/feedback';
import { Named } from './named';
import { roadWords } from './road-words';
import { Icon, Sign } from './signs';
import { cardOf, type Line, type Road } from './state';

/** The page of the review, beginning with one idea. */
export const reviewLink = (idea?: string) => `/review${idea ? `?idea=${idea}` : ''}`;

function Under({ line }: { line: Line }) {
  const say = useWords(roadWords);
  const go = (to: string, what: ReactNode, count: number) => (
    <Link to={to} className="road-line"><Sign of="fading" /><span className="road-title min-w-0 flex-1">{what}</span><span className="shrink-0">{say('cards', { count })}</span><Icon name="next" size={20} width={2.6} /></Link>
  );
  if (line.kind === 'idea') return go(reviewLink(line.station.idea), <Named say={say} of="reviewIt" title={line.station.title} />, line.station.cards);
  if (line.kind === 'due') return go(reviewLink(), say('reviewRest'), line.count);
  return <p className="road-line"><Icon name="lamp" size={22} width={2.2} /><span className="min-w-0 flex-1">{line.kind === 'none' ? say('none') : say(line.kind, { count: line.days })}</span></p>;
}

/** The one thing to do, with the one gold button of the page, and under it the review whose turn it is. */
export function Next({ road, subject, line, onLesson }: { road: Road; subject: { id: string; title: string }; line: Line; onLesson: (id: string) => void }) {
  const say = useWords(roadWords);
  const { minutes } = useI18n();
  const wrong = useErrorText();
  const id = useId();
  const start = useStartLesson();
  const card = cardOf(road);
  const about = say('about', { time: minutes(card.kind === 'lesson' ? card.next.minutes : road.minutes) });
  const begin = () => start.mutate({ lessonId: road.lesson.id, ...(road.here?.was === 'parked' ? { onlyParked: true } : {}) });
  const go = (label: string, press: () => void) => <Button className="road-gold" busy={start.isPending} onClick={press}>{label}</Button>;
  const [why, name, button, first] = card.kind === 'part' ? [say(`card.${card.lead}`, { about }), <bdi key="n">{card.station.title}</bdi>, go(say('start'), begin)]
    : card.kind === 'lit' ? [say('card.next', { about }), card.lit.length === 1 ? <Named key="n" say={say} of="lit" title={card.lit[0]!.title} /> : say('litMany', { count: card.lit.length }), go(say('goOn'), begin), true]
      : card.kind === 'lesson' ? [say('card.lesson', { about }), <bdi key="n">{card.next.title}</bdi>, go(say('goOn'), () => onLesson(card.next.id))]
        : [<Named key="w" say={say} of="card.all" title={subject.title} />, say('card.try'), <LinkButton key="b" className="road-gold" to={practiceLink(subject.id)}>{say('start')}</LinkButton>];
  return (
    <section aria-labelledby={id} className="road-card" data-measure="card">
      <div className="road-now">
        <div className="grid min-w-0" data-first={first || undefined}><p className="road-why">{why}</p><h2 id={id} className="road-title">{name}</h2></div>
        {button}
      </div>
      {start.isError ? <p role="alert" className="road-line">{wrong(start.error)}</p> : <Under line={line} />}
    </section>
  );
}
