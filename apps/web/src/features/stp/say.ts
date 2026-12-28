import { words } from '@/i18n/words';
import type { Question, View } from './net';
import { SWITCHES, look } from './net';
import { question, viewOf, type Lab } from './state';

/** The words of the lab. They travel with it, like every other part of a lesson that is fetched when it is opened. */
export const SAY = words({
  lab: 'معمل شجرة الامتداد', table: 'حالة الشبكة دلوقتي', asTable: 'اقرا الشبكة كجدول', switch: 'السويتش', ports: 'المنافذ', to: 'ناحية {other}', cutPort: 'الكابل مقطوع',
  root: 'الجذر', stopped: 'متوقف', cut: 'مقطوع', rolePort: { root: 'Root Port', designated: 'Designated', blocked: 'متوقف' },
  stages: 'خطوات بناء الشجرة', stage: { root: 'الجذر', way: 'Root Port', stop: 'المنفذ المتوقف' }, play: 'شغّل الخطوات', pause: 'وقّف', again: 'من الأول',
  priority: 'أولوية {id}', more: 'زوّد أولوية {id} بـ 4096', less: 'قلّل أولوية {id} بـ 4096',
  hint: 'المس سويتش تختاره، أو كابل تقطعه', hintRing: 'المس سويتش عشان يبعت منه', resting: 'المعمل مستنيك لحد ما تجاوب',
  cable: 'كابل {link}', cableCut: 'كابل {link}، مقطوع', cutIt: 'اقطعه', joinIt: 'وصّله',
  send: 'ابعت بث من {id}', turnOn: 'شغّل STP', turnOff: 'اقفل STP', show: 'ورّيني',
  askRoot: 'أولوية {id} بقت {n}. مين هيبقى الجذر؟', askCut: 'قطعت {link}. هيفضل فيه منفذ متوقف؟', askJoin: 'رجّعت {link}. هيبقى فيه منفذ متوقف؟', yes: 'أيوه، منفذ واحد', no: 'لأ، ولا واحد',
  right: 'توقّعك صح.', wrong: 'لأ، بص:',
  ring: 'تلات سويتشات في حلقة، وSTP مقفول. ابعت إطار بث وشوف هيقف إمتى.',
  storm: { one: 'الإطار بيلف ومش بيقف: نسخة في كل اتجاه.', two: 'إطارين بيلفوا، وكل واحد منهم نسختين. مفيش حاجة بتشيلهم.', few: '{count} إطارات بتلف، وكل واحد نسختين. كده الشبكة بتغرق.', many: '{count} إطار بيلفوا، وكل واحد نسختين. كده الشبكة وقعت.', other: '{count} إطار بيلفوا، وكل واحد نسختين. كده الشبكة وقعت.' },
  rootLow: '{root} هو الجذر: أولويته {n}، وهي الأقل.', rootTie: '{root} هو الجذر: أولويته زي {others}، بس عنوان MAC بتاعه أقل.',
  way: 'كل سويتش تاني بيختار أقرب منفذ للجذر. ده الـ Root Port، وواحد بس على كل سويتش.',
  stop: 'وصلة {link} زيادة، فالمنفذ عند {at} وقف. كده مفيش حلقة، والوصلة احتياطي.', open: 'وصلة {link} مقطوعة، فمفيش حلقة، وكل المنافذ الباقية شغالة.',
  flood: 'البث وصل كل سويتش مرة واحدة. النسخة اللي راحت للمنفذ المتوقف عند {at} اترمت، فمحدش بيلف.', floodCut: 'البث وصل كل سويتش مرة واحدة، ووقف عند آخر واحد.',
}, {
  lab: 'Spanning tree lab', table: 'The network now', asTable: 'Read the network as a table', switch: 'Switch', ports: 'Ports', to: 'to {other}', cutPort: 'cable cut',
  root: 'Root', stopped: 'Blocked', cut: 'Cut', rolePort: { root: 'Root Port', designated: 'Designated', blocked: 'Blocked' },
  stages: 'How the tree is built', stage: { root: 'Root', way: 'Root Port', stop: 'Blocked port' }, play: 'Play the steps', pause: 'Pause', again: 'From the start',
  priority: '{id} priority', more: 'Raise the priority of {id} by 4096', less: 'Lower the priority of {id} by 4096',
  hint: 'Touch a switch to choose it, or a cable to cut it', hintRing: 'Touch a switch to send from it', resting: 'The lab waits until you have answered',
  cable: 'Cable {link}', cableCut: 'Cable {link}, cut', cutIt: 'Cut it', joinIt: 'Join it',
  send: 'Broadcast from {id}', turnOn: 'Turn STP on', turnOff: 'Turn STP off', show: 'Show me',
  askRoot: '{id} now has priority {n}. Which switch will be the root?', askCut: 'You cut {link}. Will a port still be blocked?', askJoin: 'You joined {link} again. Will a port be blocked?', yes: 'Yes, one port', no: 'No, none',
  right: 'You guessed right.', wrong: 'No. Look:',
  ring: 'Three switches in a ring, and STP is off. Send a broadcast frame and see when it stops.',
  storm: { one: 'The frame goes round and does not stop: one copy each way.', other: '{count} frames go round, two copies of each. Nothing takes them away.' },
  rootLow: '{root} is the root: its priority, {n}, is the lowest.', rootTie: '{root} is the root: its priority equals that of {others}, and its MAC address is lower.',
  way: 'Every other switch chooses the port nearest to the root. That is its Root Port, and each switch has one.',
  stop: 'The link {link} is spare, so the port at {at} is blocked. There is no loop, and the link stays ready.', open: 'The link {link} is cut, so there is no loop and every other port works.',
  flood: 'The broadcast reached every switch once. The copy that came to the blocked port at {at} was thrown away, so nothing goes round.', floodCut: 'The broadcast reached every switch once and ended at the last one.',
});

type Key = 'ring' | 'storm' | 'rootLow' | 'rootTie' | 'way' | 'stop' | 'open' | 'flood' | 'floodCut' | 'askRoot' | 'askCut' | 'askJoin';
export interface Told { key: Key; values?: Record<string, string | number> }

const rootOf = (lab: Lab, view: View): Told => {
  const root = view.root!;
  const n = lab.net.priority[root];
  const others = SWITCHES.filter((id) => id !== root && lab.net.priority[id] === n);
  return others.length > 0 ? { key: 'rootTie', values: { root, others: others.join(', ') } } : { key: 'rootLow', values: { root, n: String(n) } };
};
const stopOf = ({ net }: Lab, { blocked }: View): Told => (blocked ? { key: 'stop', values: { link: blocked.link, at: blocked.at } } : { key: 'open', values: { link: net.cut! } });

/** What is to be seen now, in one sentence. */
export function tell(lab: Lab): Told {
  const view = viewOf(lab);
  if (!view.root) return lab.sent ? { key: 'storm', values: { count: lab.sent.n } } : { key: 'ring' };
  if (lab.sent) return view.blocked ? { key: 'flood', values: { at: view.blocked.at } } : { key: 'floodCut' };
  if (lab.said) return lab.said.question.kind === 'root' ? rootOf(lab, view) : stopOf(lab, view);
  return lab.stage === 0 ? rootOf(lab, view) : lab.stage === 1 ? { key: 'way' } : stopOf(lab, view);
}

/** The question about a change that has not been shown yet. */
export function tellAsked(lab: Lab): (Told & { question: Question }) | null {
  const asked = question(lab);
  if (!asked || !lab.next) return null;
  if (asked.kind === 'root') return { question: asked, key: 'askRoot', values: { id: lab.chosen, n: String(lab.next.priority[lab.chosen]) } };
  return { question: asked, ...(lab.next.cut ? { key: 'askCut' as const, values: { link: lab.next.cut } } : { key: 'askJoin' as const, values: { link: lab.net.cut! } }) };
}

/** What the table says of one switch: read from the same tree as the picture. */
export const rowsOf = (lab: Lab) => {
  const view = look(lab.net);
  return SWITCHES.map((id) => ({ id, root: view.root === id, ports: SWITCHES.filter((other) => other !== id).map((other) => ({ other, role: view.ports.find((p) => p.at === id && p.to === other)?.role ?? null })) }));
};
