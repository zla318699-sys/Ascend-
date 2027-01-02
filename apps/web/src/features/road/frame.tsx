import { Link, useLocation } from 'react-router';
import '@/ade/worlds.css';
import { Frame } from '@/app/shell';
import { useWords } from '@/i18n/words';
import { useSystemBar } from '@/ui/system-bar';
import { useWide } from '@/ui/use-wide';
import { useLastWorld } from './last';
import './letters';
import { Bar, Side } from './places';
import './road.css';
import { roadWords } from './road-words';
import { Icon } from './signs';

/** The road and the page of the learner are worlds from edge to edge. Every other page stands inside as it always did, until its own turn comes. */
const WORLDS = ['/', '/me', '/students', '/students/new'];

export function RoadShell() {
  const wide = useWide();
  const { pathname } = useLocation();
  const say = useWords(roadWords);
  // Two of them have the place of the subject that was studied last, and those of whoever runs the app have the first night.
  const last = useLastWorld(), place = pathname.startsWith('/students') ? 'switching' : last;
  const world = WORLDS.includes(pathname) ? place : undefined;
  useSystemBar(() => (world ? document.querySelector<HTMLElement>('.road') : null), '--sky-top', `${pathname} ${place}`);
  // The palace had its place behind "more". It is a way to review, so it stands after the review.
  const palace = pathname === '/review' ? <Link to="/review/palace" data-world={place} className="road-palace"><Icon name="door" /><span className="grid"><span className="road-title">{say('palace')}</span><span className="road-under">{say('palaceHint')}</span></span><Icon name="next" size={20} width={2.6} /></Link> : null;
  return <Frame world={world} rail={wide ? <Side world={place} /> : null} dock={wide ? null : <Bar world={place} />} after={palace} />;
}

export { MePage } from './me';
export { Road } from './road';
