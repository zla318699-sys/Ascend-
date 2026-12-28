import { X } from 'lucide-react';
import { useEffect, useReducer, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { FullScreen } from '@/app/focus';
import { OfflineBanner } from '@/app/backdrop';
import { useWords } from '@/i18n/words';
import { IconButton } from '@/ui/button';
import { PageBox } from '@/ui/page-box';
import { staysOnTop } from '@/ui/stays';
import { Dock, Table } from './dock';
import { LabHands } from './place';
import { SAY } from './say';
import { Scene } from './scene';
import { act, begin } from './state';
import { topicOf } from './topic';
import './room.css';

/** The same question that room.css asks: whether the sheet stands beside the scene, and what can be done lies on it. */
const BESIDE = '(min-width: 75rem) and (min-aspect-ratio: 157/100)';
const watch = (changed: () => void) => { const media = matchMedia(BESIDE); media.addEventListener('change', changed); return () => media.removeEventListener('change', changed); };
const useBeside = () => useSyncExternalStore(watch, () => matchMedia(BESIDE).matches, () => false);

export interface RoomProps {
  onLeave: () => void;
  leaveLabel: string;
  progress: ReactNode;
  end: ReactNode;
  side: ReactNode;
  /** The step of the lesson. The lab can be used where something is explained, and rests while a question is open. */
  at: string | undefined;
  /** The name of the part that is being explained. */
  part: string | undefined;
  /** Changes with every step, so that each one begins at its top. */
  moment: number | undefined;
  children: ReactNode;
}

/**
 * A lesson that happens in its lab. The lab fills the window; what is explained and asked lies on one sheet beside it,
 * or under it where there is no room beside. The steps of the lesson are the ones that every other lesson has.
 */
export default function Room({ onLeave, leaveLabel, progress, end, side, at, part, moment, children }: RoomProps) {
  const say = useWords(SAY);
  const topic = topicOf(part);
  const [lab, does] = useReducer(act, topic ?? 'tree', begin);
  const [asTable, setAsTable] = useState(false);
  const beside = useBeside();
  const sheet = useRef<HTMLElement>(null);
  // A question hides the name of its part. The lab stays with the last one that was explained.
  useEffect(() => { if (topic) does({ do: 'topic', is: topic }); }, [topic]);
  useEffect(() => { if (sheet.current) sheet.current.scrollTop = 0; }, [moment]);
  const open = at === 'explain' || at === 'repair';
  const hands = open ? <><Dock lab={lab} act={does} /><Table lab={lab} open={asTable} onToggle={setAsTable} /></> : null;
  return (
    <div className="stp-page">
      <OfflineBanner />
      <div className="stp-room" data-clear data-open={open || undefined}>
        <header ref={staysOnTop} data-chrome className="stp-bar pane ink-room">
          <IconButton label={leaveLabel} onClick={onLeave}><X size={24} aria-hidden /></IconButton>
          {progress}
          <div className="flex items-center gap-1">{end}<FullScreen /></div>
        </header>
        <Scene lab={lab} act={does} resting={!open} />
        {beside ? hands : null}
        {at === 'recall' ? <p className="stp-resting">{say('resting')}</p> : null}
        <main ref={sheet} id="main" tabIndex={-1} className="stp-sheet ink-room"><PageBox className="flex flex-1 flex-col"><LabHands value={beside ? null : hands}>{children}</LabHands></PageBox></main>
        {side ? <div className="stp-side">{side}</div> : null}
      </div>
    </div>
  );
}
