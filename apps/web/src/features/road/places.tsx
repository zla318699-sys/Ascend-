import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { useLook } from '@/ade/theme';
import type { Me } from '@/api/types';
import { useAccount } from '@/app/guard';
import { useWriting } from '@/app/writing';
import { NoticeBell } from '@/features/today/notices';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import { staysBelow } from '@/ui/stays';
import { queueQuery } from './data';
import { roadWords } from './road-words';
import { Icon, type IconName } from './signs';
import { dueIn } from './state';

interface Place { to: string; key: 'road' | 'review' | 'subjects' | 'me'; icon: IconName; needs?: string; /** The pages that belong to it, by how their address begins. */ holds: RegExp }
/** Four places, and everything else is inside one of them. A place that is not built yet does not stand here empty. */
const PLACES: Place[] = [
  { to: '/', key: 'road', icon: 'road', holds: /^\/(study)?$/ },
  { to: '/review', key: 'review', icon: 'lamp', needs: 'learn', holds: /^\/review/ },
  { to: '/library', key: 'subjects', icon: 'books', needs: 'library.read', holds: /^\/(library|map)/ },
  { to: '/me', key: 'me', icon: 'me', holds: /./ },
];
const may = (me: Me, needs?: string) => !needs || me.permissions.includes(needs);

function usePlaces() {
  const me = useAccount();
  const { pathname } = useLocation();
  const say = useWords(roadWords);
  const { number, comma } = useI18n();
  const { still } = useLook();
  const queue = useQuery({ ...queueQuery, enabled: may(me, 'learn') });
  const waiting = dueIn(queue.data, new Date());
  const here = PLACES.find((p) => p.holds.test(pathname))?.to;
  return PLACES.filter((p) => may(me, p.needs)).map((p) => {
    const count = p.key === 'review' ? waiting : 0;
    const name = say(p.key);
    return { ...p, name: count > 0 ? <>{name}<span className="sr-only">{`${comma}${say('waiting', { count })}`}</span></> : name, count: count > 0 ? number(count) : null, open: p.to === here, link: { to: p.to, viewTransition: !still, ...(p.to === here ? { 'aria-current': 'page' as const } : {}), } };
  });
}

/** Under the thumb, in the colours of the place that is shown. */
export function Bar({ world }: { world: string }) {
  useWriting();
  const { t } = useI18n();
  return (
    <nav ref={staysBelow} aria-label={t('nav.main')} data-world={world} data-chrome data-dock data-floor className="road-bar">
      {usePlaces().map((p) => (
        <Link key={p.to} {...p.link}><span className="road-pill"><Icon name={p.icon} size={23} width={2.4} />{p.count ? <span aria-hidden className="road-count">{p.count}</span> : null}</span>{p.name}</Link>
      ))}
    </nav>
  );
}

/** Beside a wide page, with the notices at its foot. */
export function Side({ world }: { world: string }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t('nav.main')} data-world={world} data-chrome className="road-side">
      <Link to="/" className="road-mark">ASCEND</Link>
      {usePlaces().map((p) => <Link key={p.to} {...p.link} className="road-place"><Icon name={p.icon} size={24} width={2.4} /><span className="min-w-0 flex-1">{p.name}</span>{p.count ? <span aria-hidden className="road-count">{p.count}</span> : null}</Link>)}
      <span className="flex-1" />
      <NoticeBell named className="road-place" sheet="road-sheet" />
    </nav>
  );
}
