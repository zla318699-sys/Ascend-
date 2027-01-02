import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { api } from '@/api/client';
import { homeQuery, keys } from '@/api/queries';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { openPalette } from '@/features/search/open';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { Skeleton } from '@/ui/feedback';
import { lessonsQuery, queueQuery } from './data';
import { turnRoad } from './key';
import { lastSubject, useLastWorld } from './last';
import { Named } from './named';
import { roadWords } from './road-words';
import { Icon, Sign, type IconName } from './signs';
import { levelOf, subjectOn, type Home } from './state';

/** What is understood, what fades and what is still to come in the subject. Counted from answers and reviews, and never a mark. */
function Level({ subject }: { subject: { id: string; title: string } }) {
  const say = useWords(roadWords);
  const { number } = useI18n();
  const lessons = useQuery(lessonsQuery(subject.id));
  const queue = useQuery(queueQuery);
  const level = lessons.data && !queue.isPending ? levelOf(lessons.data, queue.data, new Date()) : null;
  return (
    <Link to={`/insights?subject=${subject.id}`} className="road-tile road-level">
      <span className="road-tile-head"><Icon name="level" size={23} width={2.4} /><span className="road-title min-w-0 flex-1"><Named say={say} of="level" title={subject.title} /></span><Icon name="next" size={20} width={2.6} /></span>
      <span className="road-counts">{(['understood', 'fading', 'not-yet'] as const).map((k) => <span key={k}><Sign of={k} />{level ? <b>{number(level[k])}</b> : <Skeleton className="road-hold h-5 w-4" />}<span>{say(`count.${k}`)}</span></span>)}</span>
    </Link>
  );
}

const Tile = ({ to, icon, name, hint }: { to: string; icon: IconName; name: string; hint: string }) => (
  <li><Link to={to} className="road-tile"><span className="road-tile-head"><Icon name={icon} size={23} /><span className="road-title min-w-0">{name}</span></span><span className="road-under">{hint}</span></Link></li>
);
const Group = ({ title, children }: { title: string; children: ReactNode }) => <section aria-label={title}><h2 className="road-group">{title}</h2><ul className="road-tiles">{children}</ul></section>;

/** Whatever has no place in the bar has one here: the plan, the exams, what went wrong, the notes, and the tools. */
export function MePage() {
  const say = useWords(roadWords);
  const world = useLastWorld();
  const { minutes } = useI18n();
  const { permissions: may, organization, memberships } = useAccount();
  const learns = may.includes('learn');
  const home = useQuery(homeQuery).data;
  // The same answer that the notebook opens with.
  const book = useQuery({ queryKey: [...keys.mistakes, '', null], queryFn: () => api.get<Schemas['MistakesOut']>('/mistakes'), enabled: learns });
  const subject = home && subjectOn(home, lastSubject());
  const planned = (h: Home) => h.blocks.filter((b) => b.status === 'planned').reduce((all, b) => all + b.minutes, 0);
  return (
    <div className="road" data-world={world} data-way="page">
      <div aria-hidden className="road-sky" />
      <div className="road-page">
        <h1>{say('me')}</h1>
        <button type="button" className="road-search" aria-haspopup="dialog" onClick={() => openPalette()}><Icon name="search" size={21} width={2.4} />{say('search')}</button>
        {learns && subject ? <Level subject={subject} /> : null}
        {learns ? (
          <Group title={say('studying')}>
            <Tile to="/plan" icon="plan" name={say('plan')} hint={!home ? '…' : planned(home) > 0 ? say('planned', { time: minutes(planned(home)) }) : say('free')} />
            <Tile to="/exams" icon="exam" name={say('exams')} hint={!home ? '…' : home.next_exam ? say('nextExam', { when: say('inDays', { count: home.next_exam.days_left }) }) : say('noExam')} />
            <Tile to="/mistakes" icon="wrong" name={say('mistakes')} hint={book.data && !book.data.locked ? say('open', { count: book.data.open }) : say('mistakesHint')} />
            <Tile to="/notes" icon="note" name={say('notes')} hint={say('notesHint')} />
          </Group>
        ) : null}
        <Group title={say('tools')}>
          {learns ? <><Tile to="/ask" icon="ask" name={say('askTool')} hint={say('askHint')} /><Tile to="/studio" icon="flask" name={say('labs')} hint={say('labsHint')} /><Tile to="/focus" icon="timer" name={say('focus')} hint={say('focusHint')} /></> : null}
          <Tile to="/settings" icon="sliders" name={say('settings')} hint={say('settingsHint')} />
        </Group>
        {may.includes('codes.manage') || may.includes('classes.manage') || may.includes('members.manage') || organization.kind !== 'personal' || memberships.length > 1 ? (
          <Group title={say('places')}>
            {may.includes('codes.manage') ? <Tile to="/students" icon="people" name={say('learners')} hint={say('learnersHint')} /> : null}
            <Tile to="/classes" icon="people" name={say('classes')} hint={say('classesHint')} />
            {may.includes('members.manage') ? <Tile to="/institute" icon="people" name={say('institute')} hint={say('instituteHint')} /> : null}
          </Group>
        ) : null}
        <button type="button" className="road-back" onClick={() => turnRoad(false)}>{say('back')}</button>
      </div>
    </div>
  );
}
