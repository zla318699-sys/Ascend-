/** What the learner does in the lab, and what follows. The picture, the table and the words are read from this and hold nothing of their own. */
import { START, ask, look, withCut, withPriority, type LinkId, type Net, type Question, type SwitchId, type View } from './net';

/** What a part of the lesson is about. It decides where the lab begins and what it puts in the hand. */
export type Topic = 'storm' | 'tree' | 'root' | 'ports';
/** The order in which the tree is made: the root, then the way to it, then what is left over. */
export const STAGES = ['root', 'way', 'stop'] as const;
export const LAST = STAGES.length - 1;

export interface Lab {
  topic: Topic;
  /** The network as it is shown. */
  net: Net;
  /** Changed by the learner, and not shown before they have said what they expect. */
  next: Net | null;
  stage: number;
  chosen: SwitchId;
  /** The last broadcast that was sent. `n` counts them, so that the same switch can send again. */
  sent: { from: SwitchId; n: number } | null;
  /** What came of the last guess. */
  said: { question: Question; right: boolean } | null;
}
export type Deed =
  | { do: 'priority'; by: 1 | -1 }
  | { do: 'cut'; link: LinkId }
  | { do: 'guess'; is: SwitchId | boolean }
  | { do: 'show' }
  | { do: 'stage'; to: number }
  | { do: 'choose'; id: SwitchId }
  | { do: 'send' }
  | { do: 'power' }
  | { do: 'topic'; is: Topic };

const same = (a: Net, b: Net) => a === b || (a.cut === b.cut && a.on === b.on && Object.entries(a.priority).every(([id, n]) => b.priority[id as SwitchId] === n));

export const begin = (topic: Topic): Lab => ({ topic, net: topic === 'storm' ? { ...START, on: false } : START, next: null, stage: topic === 'ports' ? LAST : 0, chosen: topic === 'root' ? 'SW3' : 'SW1', sent: null, said: null });
export const question = (lab: Lab): Question | null => (lab.next ? ask(lab.net, lab.next) : null);
export const viewOf = (lab: Lab): View => look(lab.net);

/** A change waits for the guess. One that is taken back leaves nothing to ask. */
const change = (lab: Lab, next: Net): Lab => (same(next, lab.next ?? lab.net) ? lab : { ...lab, next: same(next, lab.net) ? null : next, sent: null, said: null });
const shown = (lab: Lab, said: Lab['said']): Lab => (lab.next ? { ...lab, net: lab.next, next: null, stage: LAST, said } : lab);

export function act(lab: Lab, deed: Deed): Lab {
  const now = lab.next ?? lab.net;
  switch (deed.do) {
    case 'priority': return change(lab, withPriority(now, lab.chosen, deed.by));
    // Without the protocol there is nothing to foresee: the ring is the lesson, and it stays whole.
    case 'cut': return lab.net.on ? change(lab, withCut(now, deed.link)) : lab;
    case 'guess': { const asked = question(lab); return asked ? shown(lab, { question: asked, right: asked.right === deed.is }) : lab; }
    case 'show': return shown(lab, null);
    case 'stage': return { ...lab, stage: Math.min(LAST, Math.max(0, deed.to)), said: null };
    case 'choose': return { ...lab, chosen: deed.id };
    // A broadcast needs a tree that is ready, or none at all.
    case 'send': return lab.next ? lab : { ...lab, stage: LAST, said: null, sent: { from: lab.chosen, n: (lab.sent?.n ?? 0) + 1 } };
    case 'power': return { ...lab, net: { ...lab.net, on: !lab.net.on, cut: null }, next: null, sent: null, said: null, stage: LAST };
    case 'topic': return deed.is === lab.topic ? lab : begin(deed.is);
  }
}

/** Which of the pictures shows this. Before the last stage every whole cable is alike: nothing has been stopped yet. */
export function pictureOf(lab: Lab): string {
  const { root } = viewOf(lab);
  return `${root ?? 'none'}-${lab.net.cut ?? (root && lab.stage < LAST ? 'open' : 'whole')}`;
}
