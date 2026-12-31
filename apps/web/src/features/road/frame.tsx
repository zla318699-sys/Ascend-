import { Link, useLocation } from 'react-router';
import '@/ade/worlds.css';
import { Frame } from '@/app/shell';
import { useWords } from '@/i18n/words';
import { useSystemBar } from '@/ui/system-bar';
import { useWide } from '@/ui/use-wide';
import './letters';
import { Bar, Side } from './places';
import './road.css';
import { roadWords } from './road-words';
import { Icon } from './signs';

/** The road and the page of the learner are worlds from edge to edge. Every other page stands inside as it always did, until its own turn comes. */
const WORLDS = { '/': 'switching', '/me': 'switching', '/students': 'switching', '/students/new': 'switching' };

export function RoadShell() {
  const wide = useWide();
  const { pathname } = useLocation();
  const say = useWords(roadWords);
  const world = pathname in WORLDS;
  useSystemBar(() => (world ? document.querySelector<HTMLElement>('.road') : null), '--sky-top', pathname);
  // The palace had its place behind "more". It is a way to review, so it stands after the review.
  const palace = pathname === '/review' ? <Link to="/review/palace" data-world="switching" className="road-palace"><Icon name="door" /><span className="grid"><span className="road-title">{say('palace')}</span><span className="road-under">{say('palaceHint')}</span></span><Icon name="next" size={20} width={2.6} /></Link> : null;
  return <Frame worlds={WORLDS} rail={wide ? <Side /> : null} dock={wide ? null : <Bar />} after={palace} />;
}

export { MePage } from './me';
export { Road } from './road';
