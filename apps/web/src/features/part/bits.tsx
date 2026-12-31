import { createContext, Fragment, useContext, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Schemas } from '@/api/types';
import { useAccount } from '@/app/guard';
import { daysUntil } from '@/i18n/days';
import { Icon, Sign, type IconName } from '@/features/road/signs';
import { SourceLine } from '@/features/study/source';
import { useWords } from '@/i18n/words';
import { Button } from '@/ui/button';
import { staysBelow } from '@/ui/stays';
import { dirOf } from '@/ui/direction';
import { Flame } from './net';
import { partWords } from './part-words';
import { piece } from './pieces';
import type { Session } from './state';

export type Send = (kind: Schemas['ActionIn']['kind'], more?: Partial<Schemas['ActionIn']>) => void;
export interface StepProps { session: Session; send: Send; busy: boolean }

/** What opens beside a lesson or over it. The lab is there where something is explained. */
export interface Ways { lab: () => void; ask: () => void; notes: () => void }
export const PartWays = createContext<Ways>({ lab: () => undefined, ask: () => undefined, notes: () => undefined });
/** Whether what is read stands beside what is drawn. It is chosen in code, so that the keyboard goes the way the eye does. */
export const Beside = createContext(false);
export const useBeside = () => useContext(Beside);

export const Two = ({ words, scene }: { words: ReactNode; scene: ReactNode }) => <div className="part-two"><div className="part-column">{words}</div><div className="part-column">{scene}</div></div>;

/** The one gold button of the page. On a phone it stays under the thumb, and beside a wide drawing it ends the words that it answers. */
export const End = ({ children }: { children: ReactNode }) => <div ref={staysBelow} data-floor className="part-end">{children}</div>;
export const Gold = ({ className, ...rest }: Parameters<typeof Button>[0]) => <Button {...rest} className={`part-gold ${className ?? ''}`} />;
export const Quiet = ({ className, ...rest }: Parameters<typeof Button>[0]) => <Button look="quiet" {...rest} className={`part-quiet ${className ?? ''}`} />;

export const Line = ({ icon, children }: { icon: IconName; children: ReactNode }) => <div className="part-line"><Icon name={icon} size={20} width={2.2} />{children}</div>;
export const Source = ({ of }: { of: Schemas['SourceRef'] | undefined }) => <Line icon="books"><SourceLine source={of} /></Line>;

/** When it comes back. A card that is there already says its own day, and the first one opens after the learner's first step. */
export function Review({ session }: { session: Session }) {
  const say = useWords(partWords);
  const { ladder = [1] } = useAccount().user.preferences;
  if (session.outcome !== 'passed') return null;
  return <Line icon="lamp"><p>{session.due_at ? say('due', { count: Math.max(0, daysUntil(new Date(session.due_at), new Date())) }) : say('first', { count: ladder[0] ?? 1 })}</p></Line>;
}

export function Tools({ lab, onOther }: { lab: boolean; onOther: () => void }) {
  const say = useWords(partWords);
  const ways = useContext(PartWays);
  const all: [IconName, string, () => void][] = [...(lab ? [['flask', say('tryLab'), ways.lab] as [IconName, string, () => void]] : []), ['again', say('otherWay'), onOther], ['ask', say('ask'), ways.ask], ['note', say('notes'), ways.notes]];
  return <div className="part-tools" data-many={all.length > 3 || undefined}>{all.map(([icon, name, press]) => <Button key={icon} look="quiet" className="part-tool" icon={<Icon name={icon} size={19} width={2.2} />} onClick={press}>{name}</Button>)}</div>;
}

export const Points = ({ of, is, note }: { of: Schemas['PointOut'][]; is: 'said' | 'missing'; note?: string }) => (
  <ul className="part-points">
    {of.map((p) => <li key={p.id} className="part-got" data-is={is}>{is === 'said' ? <Sign of="understood" /> : <Flame is="spark" size={34} />}<div><span dir={dirOf(p.text)}>{p.text}</span>{note ? <small>{note}</small> : null}</div></li>)}
  </ul>
);

/** The way to the notebook of mistakes, open at this very idea. It is the same notebook, and not another list. */
export function Notebook({ session: { subject_id, mistake } }: { session: Session }) {
  const say = useWords(partWords);
  if (!mistake) return null;
  return (
    <Link to={`/mistakes?subject=${subject_id}&idea=${mistake.concept_id}`} className="part-book">
      <img src={piece.notebook} alt="" width={50} height={47} /><span className="min-w-0 flex-1"><span className="part-book-is">{say(`book.${mistake.state}`)}</span> <span className="part-book-how">{say(`bookHint.${mistake.state}`)}</span></span><Icon name="next" size={20} width={2.6} />
    </Link>
  );
}

/** A sentence with names in it. Each is a piece of its own, so English inside Arabic keeps its order. */
const HERE = ['\uE000', '\uE001'] as const;
export const Filled = ({ text, names }: { text: (first: string, second: string) => string; names: [ReactNode, ReactNode?] }) => <>{text(...HERE).split(/([\uE000\uE001])/).map((piece, i) => <Fragment key={i}>{piece === HERE[0] ? names[0] : piece === HERE[1] ? names[1] : piece}</Fragment>)}</>;
export function WithNames({ text, names }: { text: (name: string) => string; names: string[] }) {
  const say = useWords(partWords);
  return <Filled text={text} names={[names.map((n, i) => <span key={n}>{i ? say('and') : ''}<bdi>{n}</bdi></span>)]} />;
}
