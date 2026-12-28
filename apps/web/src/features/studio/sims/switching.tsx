import * as m from 'motion/react-m';
import { useMemo, useState } from 'react';
import { MOTION } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented, Switch as Toggle } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { SelectField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { frameOf, HOSTS, PORT, portLife, receivers, sendFrame, type Field, type Host, type MacTable, type PortState, type Sent, type Vlans } from './models';
import { DataTable, Lamp, PICK, term, useSay } from './parts';
import { LINKS, spanningTree, type Bridge } from './spanning-tree';

const PLACE: Record<Host, [number, number]> = { A: [62, 46], B: [298, 46], C: [62, 194], D: [298, 194] };

/**
 * What the movement teaches: one frame goes in, and either one copy or several come out.
 * The coloured lines say the same without it, so nothing is lost when motion is off.
 */
function Journey({ from, out }: { from: Host; out: number[] }) {
  const leg = MOTION.teach.trace / 1000;
  const [x, y] = PLACE[from];
  const frame = <rect x={-9} y={-6} width={18} height={12} rx={2.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />;
  return (
    <g aria-hidden>
      <m.g initial={{ x, y, opacity: 1 }} animate={{ x: 180, y: 120, opacity: [1, 1, 0] }} transition={{ duration: leg, times: [0, 0.92, 1], ease: [...MOTION.ease.move] }}>{frame}</m.g>
      {out.map((port) => {
        const [toX, toY] = PLACE[HOSTS[port - 1]!];
        return <m.g key={port} initial={{ x: 180, y: 120, opacity: 0 }} animate={{ x: toX, y: toY, opacity: [0, 1, 1, 0] }} transition={{ duration: leg, delay: leg, times: [0, 0.05, 0.85, 1], ease: [...MOTION.ease.move] }}>{frame}</m.g>;
      })}
    </g>
  );
}

function Switchboard({ from, out, label, tag, run, still }: { from: Host | null; out: number[]; label: string; tag?: (h: Host) => string; run: string; still: boolean }) {
  return (
    <svg viewBox="0 0 360 240" role="img" aria-label={label} className="mx-auto block w-full max-w-md" style={{ direction: 'ltr' }}>
      {HOSTS.map((h) => {
        const [x, y] = PLACE[h];
        const active = from === h || out.includes(PORT[h]);
        return <line key={h} x1={x} y1={y} x2={180} y2={120} stroke={active ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={active ? 4 : 1.5} strokeDasharray={from === h ? '6 5' : undefined} />;
      })}
      {from && !still ? <Journey key={run} from={from} out={out} /> : null}
      <rect x={128} y={96} width={104} height={48} rx={10} fill="var(--feature)" />
      <text x={180} y={126} textAnchor="middle" fill="var(--on-feature)" fontSize={16} fontWeight={600}>Switch</text>
      {HOSTS.map((h) => {
        const [x, y] = PLACE[h];
        const gets = out.includes(PORT[h]);
        return (
          <g key={h}>
            <rect x={x - 34} y={y - 22} width={68} height={44} rx={9} fill={gets ? 'var(--accent-soft)' : 'var(--surface-raised)'} stroke={from === h ? 'var(--primary)' : gets ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={from === h || gets ? 2.5 : 1} />
            <text x={x} y={y - 1} textAnchor="middle" fill={gets ? 'var(--on-accent-soft)' : 'var(--text)'} fontSize={16} fontWeight={600}>{h}</text>
            <text x={x} y={y + 15} textAnchor="middle" fill={gets ? 'var(--on-accent-soft)' : 'var(--text-muted)'} fontSize={11}>{tag ? tag(h) : `port ${PORT[h]}`}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Two VLANs on one switch: what comes in on one never leaves on the other. */
const SPLIT: Vlans = { A: 10, B: 10, C: 20, D: 20 };
export function MacLearning() {
  const say = useSay();
  const [frames, setFrames] = useState<[Host, Host][]>([['A', 'B'], ['B', 'A'], ['A', 'B']]);
  const [step, setStep] = useState(0);
  const [from, setFrom] = useState<Host>('C');
  const [to, setTo] = useState<Host>('A');
  const [split, setSplit] = useState(false);
  const history = useMemo(() => frames.reduce<Sent[]>((list, [a, b]) => [...list, sendFrame(list.at(-1)?.table ?? {}, a, b, split ? SPLIT : undefined)], []), [frames, split]);
  // Before the first frame the table is empty, and that is a step of its own: the first guess is about the first frame.
  const caption = (i: number) => {
    if (i === 0) return say('جدول MAC فاضي: السويتش لسه ما شافش أي إطار.', 'The MAC table is empty: the switch has not seen a frame yet.');
    const now = history[i - 1]!;
    const [a, b] = frames[i - 1]!;
    const learned = now.learned ? say(`السويتش قرا عنوان المصدر واتعلّم إن ${term(a)} على المنفذ ${PORT[a]}.`, `The switch read the source address and learned that ${a} is on port ${PORT[a]}.`) : say(`مكان ${term(a)} معروف من قبل كده.`, `It already knew where ${a} is.`);
    const apart = split && SPLIT[a] !== SPLIT[b];
    const sent = apart ? say(`${term(b)} في VLAN تانية، فالإطار ما خرجش غير جوه ${term(`VLAN ${SPLIT[a]}`)}، ومش هيوصل من غير راوتر.`, `${b} is in another VLAN, so the frame stays inside VLAN ${SPLIT[a]} and does not arrive without a router.`)
      : now.flooded && split ? say(`عنوان ${term(b)} مش في الجدول، فبعت الإطار لباقي منافذ ${term(`VLAN ${SPLIT[a]}`)} بس.`, `${b} is not in the table, so the frame goes to the other ports of VLAN ${SPLIT[a]} only.`)
      : now.flooded ? say(`عنوان ${term(b)} مش في الجدول، فبعت الإطار لكل المنافذ ما عدا اللي جه منه.`, `${b} is not in the table, so the frame goes to every port except the one it came from.`) : say(`عنوان ${term(b)} في الجدول، فالإطار خرج من المنفذ ${now.out[0]} بس.`, `${b} is in the table, so the frame leaves through port ${now.out[0]} only.`);
    return `${say(`${term(a)} بيبعت لـ ${term(b)}.`, `${a} sends to ${b}.`)} ${learned} ${sent}`;
  };
  const guess = (i: number): Guess | null => {
    const next = frames[i];
    if (!next) return null;
    const [a, b] = next;
    const then = sendFrame(history[i - 1]?.table ?? {}, a, b, split ? SPLIT : undefined);
    if (split) { const names = then.out.map((p) => HOSTS[p - 1]!); const all = HOSTS.filter((h) => h !== a).join(', '); return { ask: say(`دلوقتي ${term(a)} هيبعت لـ ${term(b)}. مين هيوصله الإطار؟`, `Now ${a} sends to ${b}. Who gets the frame?`), options: i % 2 ? [names.join(', '), all] : [all, names.join(', ')], right: i % 2 ? 0 : 1 }; }
    const known = !then.flooded;
    return { ask: say(`دلوقتي ${term(a)} هيبعت لـ ${term(b)}. الإطار هيخرج منين؟`, `Now ${a} sends to ${b}. Where does the frame leave?`), options: [say(`من المنفذ ${PORT[b]} بس`, `Through port ${PORT[b]} only`), say(`من كل المنافذ ما عدا المنفذ ${PORT[a]}`, `Through every port except port ${PORT[a]}`), say('مش هيخرج', 'Nowhere')], right: known ? 0 : 1 };
  };
  return (
    <Player id="mac-learning" title={say('السويتش بيتعلّم', 'A switch learning')} step={step} total={frames.length + 1} onStep={setStep} caption={caption} guess={guess}
      mark={(i) => (i === 0 ? say('جدول فاضي', 'Empty table') : `${frames[i - 1]![0]} → ${frames[i - 1]![1]}`)} why={() => say('السويتش بيتعلّم من عنوان المصدر، وبيقرر بعنوان الوجهة. علشان كده الرد بيروح لمكانه على طول: أول إطار علّمه مكان المرسل.', 'A switch learns from the source address and decides by the destination. That is why the answer goes straight: the first frame taught it where the sender is.')}
      extra={(asks) => (
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setFrames((f) => [...f.slice(0, step), [from, to]]); if (!asks) setStep(step + 1); }}>
          <div className={PICK}><SelectField label={say('من', 'From')} value={from} onChange={(e) => { const next = e.target.value as Host; setFrom(next); if (next === to) setTo(HOSTS.find((h) => h !== next)!); }}>{HOSTS.map((h) => <option key={h}>{h}</option>)}</SelectField></div>
          <div className={PICK}><SelectField label={say('لـ', 'To')} value={to} onChange={(e) => setTo(e.target.value as Host)}>{HOSTS.filter((h) => h !== from).map((h) => <option key={h}>{h}</option>)}</SelectField></div>
          <Button type="submit" look="quiet">{say('ابعت', 'Send')}</Button>
          <div className="basis-full"><Toggle label={say('قسّمه VLANين: A وB في 10، وC وD في 20', 'Split it in two VLANs: A and B in 10, C and D in 20')} checked={split} onChange={(v) => { setSplit(v); setStep(0); }} /></div>
        </form>
      )}
      view={(i, still) => {
        const now = i === 0 ? { table: {} as MacTable, learned: false, out: [], flooded: false } : history[i - 1]!;
        const a = i === 0 ? null : frames[i - 1]![0];
        const known = HOSTS.filter((h) => now.table[h]);
        return (
          <>
            <Switchboard still={still} run={`${i}-${a}-${now.out.join()}`} from={a} out={now.out} label={a ? `${a} → ${now.out.map((p) => HOSTS[p - 1]).join(', ')}` : 'A, B, C, D'} {...(split ? { tag: (h: Host) => `VLAN ${SPLIT[h]}` } : {})} />
            <DataTable caption={say('جدول MAC دلوقتي', 'The MAC table now')} columns={[{ key: 'a', label: say('العنوان', 'Address') }, { key: 'p', label: say('المنفذ', 'Port') }]} rows={known.map((h) => [h, now.table[h]!])} hot={(r) => now.learned && known[r] === a} />
          </>
        );
      }} />
  );
}

export function VlanBroadcast() {
  const say = useSay();
  const { comma } = useI18n();
  const [vlans, setVlans] = useState<Vlans>({ A: 10, B: 10, C: 20, D: 20 });
  const [step, setStep] = useState(0);
  const caption = (i: number) => {
    if (i === 0) return say('أربع أجهزة على سويتش واحد، وكل واحد في VLAN. لسه محدش بعت حاجة.', 'Four devices on one switch, each in a VLAN. Nobody has sent anything yet.');
    const from = HOSTS[i - 1]!;
    const heard = receivers(vlans, from);
    return heard.length > 0 ? say(`${term(from)} في ${term(`VLAN ${vlans[from]}`)} بعت بث. وصل لـ ${heard.map(term).join(' و')} بس، لأنهم في نفس الـ VLAN.`, `${from} is in VLAN ${vlans[from]} and broadcasts. Only ${heard.join(' and ')} hear it, because they share the VLAN.`)
      : say(`${term(from)} لوحده في ${term(`VLAN ${vlans[from]}`)}، فالبث ما وصلش لحد.`, `${from} is alone in VLAN ${vlans[from]}, so nobody hears the broadcast.`);
  };
  return (
    <Player id="vlan" title={say('بث جوه VLAN', 'A broadcast inside a VLAN')} step={step} total={HOSTS.length + 1} onStep={setStep} caption={caption} mark={(i) => (i === 0 ? say('قبل الإرسال', 'Before') : HOSTS[i - 1]!)}
      why={() => say('كل VLAN بتتصرّف كأنها سويتش لوحده. البث ما بيعدّيش من واحدة للتانية إلا عن طريق راوتر.', 'Each VLAN acts like a switch of its own. A broadcast does not pass from one to another except through a router.')}
      guess={(i) => { const next = HOSTS[i]; if (!next) return null; const heard = receivers(vlans, next); const all = HOSTS.filter((h) => h !== next).join(comma); return { ask: say(`${term(next)} هيبعت بث. مين هيسمعه؟`, `${next} will broadcast. Who hears it?`), options: [heard.length ? heard.join(comma) : say('ولا حد', 'Nobody'), ...(heard.length === 3 ? [say('ولا حد', 'Nobody')] : [all])], right: 0 }; }}
      extra={(
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {HOSTS.map((h) => <Segmented key={h} label={h} value={String(vlans[h])} onChange={(v) => setVlans((x) => ({ ...x, [h]: Number(v) }))} options={[{ value: '10', label: '10' }, { value: '20', label: '20' }]} />)}
        </div>
      )}
      view={(i, still) => { const from = i === 0 ? null : HOSTS[i - 1]!; const heard = from ? receivers(vlans, from) : []; return <Switchboard still={still} run={`${i}-${heard.join()}`} from={from} out={heard.map((h) => PORT[h])} tag={(h) => `VLAN ${vlans[h]}`} label={from ? `${from} → ${heard.join(', ') || '∅'}` : HOSTS.map((h) => `${h} VLAN ${vlans[h]}`).join(', ')} />; }} />
  );
}

const TRIANGLE: Record<string, [number, number]> = { SW1: [180, 40], SW2: [300, 190], SW3: [60, 190] };
const MARK = { root: 'R', designated: 'D', blocked: '✕' } as const;
/** A priority is a multiple of 4096. 32768 is what a switch has when nobody has set one. */
const PRIORITIES = [4096, 24576, 28672, 32768, 36864];
export function SpanningTree() {
  const say = useSay();
  const [switches, setSwitches] = useState<Bridge[]>([{ id: 'SW1', priority: 32768, mac: '0A' }, { id: 'SW2', priority: 32768, mac: '0B' }, { id: 'SW3', priority: 32768, mac: '0C' }]);
  const [broken, setBroken] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const tree = spanningTree(switches, broken);
  const root = switches.find((s) => s.id === tree.root)!;
  const tied = switches.filter((s) => s.priority === root.priority).length > 1;
  // One tree is worked out from what is chosen, and everything below reads it: the drawing, the words, the marks and the answers.
  const captions = [
    say('تلات سويتشات في حلقة. كل واحد له Bridge ID: الأولوية، وبعدها عنوان MAC. لسه ما اختاروش جذر.', 'Three switches in a ring. Each has a Bridge ID: the priority, then the MAC address. They have not chosen a root yet.'),
    say(`${term(tree.root)} هو الجذر: ${tied ? 'الأولوية متساوية، فكسب بأقل عنوان MAC' : `أولويته ${term(root.priority)} هي الأقل`}.`, `${tree.root} is the root: ${tied ? 'priorities are equal, so the lowest MAC wins' : `its priority, ${root.priority}, is the lowest`}.`),
    say('كل سويتش تاني اختار منفذ واحد هو أقرب طريق للجذر. ده الـ Root Port.', 'Each other switch chose one port as its shortest way to the root. That is its Root Port.'),
    tree.blocked ? say(`وصلة ${term(tree.blocked.link)} زيادة، فالمنفذ عند ${term(tree.blocked.at)} وقف. كده مفيش حلقة، والوصلة احتياطي.`, `The link ${tree.blocked.link} is spare, so the port at ${tree.blocked.at} is blocked. No loop, and the link stays in reserve.`) : say('مفيش وصلة زيادة: المسار الاحتياطي اشتغل بدل المقطوع.', 'No link is spare: the reserve path took over from the broken one.'),
  ];
  return (
    <Player id="stp" title={say('شجرة الامتداد', 'Spanning tree')} step={step} total={4} onStep={setStep} caption={(i) => captions[i]!} mark={(i) => [say('قبل الاختيار', 'Before'), say('الجذر', 'Root'), 'Root Port', say('المنفذ المتوقف', 'Blocked port')][i]!}
      why={(i) => [say('من غير شجرة، أي بث هيلف في الحلقة دي للأبد. عشان كده السويتشات بتتفق على جذر واحد الأول.', 'Without a tree a broadcast would go round this ring for ever. That is why the switches agree on one root first.'), say('الـ Bridge ID هو الأولوية وبعدها عنوان MAC. الأقل هو اللي يكسب.', 'The Bridge ID is the priority followed by the MAC address. The lowest wins.'), say('أقصر طريق يعني أقل تكلفة. لو اتساووا، الجار صاحب الـ Bridge ID الأقل.', 'Shortest means the lowest cost. On a tie, the neighbour with the lower Bridge ID.'), say('الحلقة بتخلّي البث يلف للأبد. وقف منفذ واحد بيكسرها من غير ما نشيل الكابل.', 'A loop makes a broadcast go round for ever. Blocking one port breaks it without removing the cable.')][i]}
      guess={(i) => {
        if (i === 0) return { ask: say('مين هيبقى الجذر؟', 'Which one becomes the root?'), options: switches.map((s) => s.id), right: switches.findIndex((s) => s.id === tree.root) };
        if (i === 1) return { ask: say('كام Root Port هيبقى في الشبكة كلها؟', 'How many root ports will the whole network have?'), options: ['1', String(switches.length - 1), String(switches.length)], right: 1 };
        const none = say('ولا واحدة', 'None');
        return { ask: say('أنهي وصلة هتقف احتياطي؟', 'Which link is kept in reserve?'), options: [...LINKS, none], right: tree.blocked ? LINKS.findIndex((l) => l === tree.blocked!.link) : LINKS.length };
      }}
      extra={(
        <div className="grid grid-cols-1 gap-3">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(6rem,100%),1fr))] gap-2 sm:gap-3">
            {switches.map((s) => <SelectField key={s.id} label={`${s.id} priority`} value={s.priority} onChange={(e) => setSwitches((list) => list.map((x) => (x.id === s.id ? { ...x, priority: Number(e.target.value) } : x)))}>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</SelectField>)}
          </div>
          <fieldset className="flex flex-wrap gap-x-5 gap-y-1"><legend className="mb-1 text-small font-semibold">{say('اقطع كابل', 'Cut a cable')}</legend>
            {LINKS.map((l) => <label key={l} className="tap inline-flex items-center gap-2 text-small"><input type="checkbox" className="size-5 accent-(--primary)" checked={broken.includes(l)} onChange={() => setBroken((b) => (b.includes(l) ? [] : [l]))} /><bdi>{l}</bdi></label>)}
          </fieldset>
          <p className="text-micro text-muted">{say('ده STP الكلاسيكي (802.1D)، والوصلات كلها بنفس التكلفة. RSTP أسرع، وليه أدوار منافذ زيادة مش مرسومة هنا.', 'This is classic STP (802.1D) with links of equal cost. RSTP is faster and has further port roles that are not drawn here.')}</p>
        </div>
      )}
      view={(i) => (
        <>
          <svg viewBox="0 0 360 236" role="img" aria-label={i === 0 ? `no root yet: ${switches.map((s) => `${s.id} ${s.priority}:${s.mac}`).join(', ')}` : `root ${tree.root}${i === 3 && tree.blocked ? `, blocked ${tree.blocked.link} at ${tree.blocked.at}` : ''}`} className="mx-auto block w-full max-w-md" style={{ direction: 'ltr' }}>
            {LINKS.map((l) => {
              const [a, b] = l.split('-') as [string, string];
              const [x1, y1] = TRIANGLE[a]!;
              const [x2, y2] = TRIANGLE[b]!;
              const cut = broken.includes(l);
              const spare = i === 3 && tree.blocked?.link === l;
              return (
                <g key={l}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={cut ? 'var(--error)' : spare ? 'var(--border-strong)' : i > 1 ? 'var(--primary)' : 'var(--text-muted)'} strokeWidth={spare || cut ? 2 : 4} strokeDasharray={spare ? '3 8' : cut ? '2 12' : undefined} className="transition-[stroke,stroke-width] duration-(--motion-calm)" />
                  {!cut && i > 1 ? [a, b].map((end) => {
                    const role = tree.ports[l]?.[end];
                    if (!role || (i === 2 && role !== 'root')) return null;
                    const [ex, ey] = TRIANGLE[end]!;
                    const [ox, oy] = TRIANGLE[end === a ? b : a]!;
                    const cx1 = ex + (ox - ex) * 0.31;
                    const cy1 = ey + (oy - ey) * 0.31;
                    return <g key={end} className="appear"><circle cx={cx1} cy={cy1} r={13} fill={role === 'blocked' ? 'var(--error-soft)' : 'var(--surface-raised)'} stroke={role === 'blocked' ? 'var(--error)' : 'var(--primary)'} strokeWidth={2} /><text x={cx1} y={cy1 + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={role === 'blocked' ? 'var(--error-text)' : 'var(--primary-text)'}>{MARK[role]}</text></g>;
                  }) : null}
                </g>
              );
            })}
            {switches.map((s) => {
              const [x, y] = TRIANGLE[s.id]!;
              const top = i > 0 && s.id === tree.root;
              return <g key={s.id}><rect x={x - 48} y={y - 26} width={96} height={52} rx={10} fill={top ? 'var(--feature)' : 'var(--surface-raised)'} stroke={top ? 'var(--feature)' : 'var(--border-strong)'} /><text x={x} y={y - 4} textAnchor="middle" fontSize={15} fontWeight={700} fill={top ? 'var(--on-feature)' : 'var(--text)'}>{s.id}{top ? ' ★' : ''}</text><text x={x} y={y + 14} textAnchor="middle" fontSize={11} fill={top ? 'var(--on-feature-muted)' : 'var(--text-muted)'}>{s.priority}:{s.mac}</text></g>;
            })}
          </svg>
          <p className="text-micro text-muted">{say('R منفذ الجذر، D المنفذ المعيّن، ✕ متوقف، ★ الجذر.', 'R root port, D designated port, ✕ blocked, ★ root.')}</p>
        </>
      )} />
  );
}

const FIELD: Record<Field['id'], { name: string; ar: string; en: string }> = {
  preamble: { name: 'Preamble', ar: 'بتات ثابتة بتصحّي كارت الشبكة وتظبط توقيته.', en: 'Fixed bits that wake the receiver and set its timing.' },
  sfd: { name: 'SFD', ar: 'علامة إن الإطار نفسه بيبدأ من هنا.', en: 'The sign that the frame itself starts here.' },
  to: { name: 'Destination MAC', ar: 'عنوان المستلم. السويتش بيقرر بيه هيبعت لأنهي منفذ.', en: 'Who receives it. A switch decides the port by this.' },
  from: { name: 'Source MAC', ar: 'عنوان المرسل. السويتش بيتعلّم منه.', en: 'Who sent it. A switch learns from this.' },
  tag: { name: '802.1Q Tag', ar: 'رقم الـ VLAN والأولوية. بيتحط على وصلة Trunk وبيتشال قبل منفذ Access.', en: 'The VLAN number and a priority. Added on a trunk link, removed before an access port.' },
  type: { name: 'EtherType', ar: 'نوع البيانات اللي جوه، زي IPv4.', en: 'What the data is, such as IPv4.' },
  data: { name: 'Data', ar: 'الحزمة نفسها، لحد ١٥٠٠ بايت.', en: 'The packet itself, up to 1500 bytes.' },
  pad: { name: 'Pad', ar: 'حشو لو البيانات أقل من ٤٦ بايت، عشان الإطار ما يقلّش عن ٦٤.', en: 'Filling when the data is under 46 bytes, so the frame is never shorter than 64.' },
  fcs: { name: 'FCS', ar: 'رقم بيتحسب من الإطار كله. لو ما طابقش عند المستلم، الإطار بيترمي.', en: 'A number worked out from the whole frame. If it does not match at the receiver, the frame is dropped.' },
};

/** The parts of a frame at their own width. The learner sets the data and the tag, and the size is worked out. */
export function FrameAnatomy() {
  const say = useSay();
  const { comma, locale, number } = useI18n();
  const [data, setData] = useState(20);
  const [tagged, setTagged] = useState(false);
  const [step, setStep] = useState(0);
  const { fields, size, fits } = frameOf(data, tagged);
  const at = Math.min(step, fields.length - 1);
  return (
    <Player id="frame" title={say('جوه الإطار', 'Inside a frame')} step={at} total={fields.length} onStep={setStep} mark={(i) => FIELD[fields[i]!.id].name}
      caption={(i) => { const f = fields[i]!; return <><strong><bdi>{FIELD[f.id].name}</bdi></strong>{comma}{say(`${number(f.bytes)} بايت.`, `${f.bytes} bytes.`)} {FIELD[f.id][locale]}</>; }}
      why={() => say('الـ Preamble والـ SFD مش محسوبين في حجم الإطار. أقل حجم ٦٤ بايت، وأكبر حجم ١٥١٨، أو ١٥٢٢ بالوسم.', 'The preamble and SFD are not counted in the size. The smallest frame is 64 bytes and the largest 1518, or 1522 with a tag.')}
      extra={(
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-small font-semibold">{say(`حجم البيانات: ${number(data)} بايت`, `Data: ${data} bytes`)}<input type="range" min={0} max={1600} step={data < 100 ? 2 : 20} value={data} onChange={(e) => setData(Number(e.target.value))} className="h-11 w-full accent-(--primary)" /></label>
          <Toggle label={say('معدّي على وصلة Trunk', 'Crossing a trunk link')} checked={tagged} onChange={setTagged} />
        </div>
      )}
      view={(i) => (
        <div className="grid grid-cols-1 gap-3">
          <ol dir="ltr" className="flex h-24 w-full gap-1 tiny:h-auto tiny:flex-wrap">
            {fields.map((f, n) => (
              <li key={f.id} className={cx('relative grid min-w-0 place-items-end tiny:h-14 rounded-[0.6rem] border-2 p-1 transition-[flex-grow,background-color,border-color] duration-(--time-object) ease-object', n === i ? 'border-accent bg-accent text-on-accent' : f.id === 'data' ? 'border-primary bg-primary text-on-primary' : f.id === 'tag' ? 'border-secondary bg-secondary-soft' : 'border-line-strong bg-raised')} style={{ flexGrow: Math.sqrt(f.bytes), flexBasis: 0, minWidth: '1.15rem' }}>
                <button type="button" onClick={() => setStep(n)} aria-label={`${FIELD[f.id].name}, ${f.bytes}`} aria-pressed={n === i} className="absolute inset-0 rounded-[0.5rem]" />
                <span aria-hidden className="pointer-events-none w-full text-center text-micro tabular-nums">{f.bytes}</span>
              </li>
            ))}
          </ol>
          <p className={cx('text-center', fits ? 'text-muted' : 'font-semibold text-error-text')}>{fits ? say(`حجم الإطار: ${number(size)} بايت`, `Frame size: ${size} bytes`) : say('أكبر من ١٥٠٠: لازم الطبقة الثالثة تقسّم البيانات الأول.', 'Over 1500: layer 3 has to split the data first.')}</p>
        </div>
      )} />
  );
}

const STATE: Record<PortState, { name: string; ar: string; en: string }> = {
  down: { name: 'Down', ar: 'الكابل لسه بيتوصّل.', en: 'The cable is only now going in.' },
  blocking: { name: 'Blocking', ar: 'المنفذ متوقف وبيسمع الـ BPDU بس. الطريق للجذر ضاع، فبيستنى لحد ما يتأكد.', en: 'The port is blocked and only hears BPDUs. The way to the root is gone, so it waits to be sure.' },
  listening: { name: 'Listening', ar: 'بيشارك في اختيار الجذر وأدوار المنافذ. لسه ما بيعدّيش بيانات ولا بيتعلّم عناوين.', en: 'It takes part in choosing the root and the port roles. No data passes and no address is learned.' },
  learning: { name: 'Learning', ar: 'بيقرا عناوين المصدر ويملا جدول MAC، من غير ما يعدّي بيانات. كده مش هيغرق الشبكة أول ما يفتح.', en: 'It reads source addresses and fills the MAC table without passing data, so it will not flood the network when it opens.' },
  forwarding: { name: 'Forwarding', ar: 'المنفذ شغّال: بيتعلّم وبيعدّي البيانات.', en: 'The port works: it learns and it carries data.' },
};

/** From the moment a cable goes in until data passes. The wait is the point, so the clock is the picture. */
export function PortLife() {
  const say = useSay();
  const { comma, locale, number } = useI18n();
  const [kind, setKind] = useState<'new' | 'lost' | 'fast'>('new');
  const [step, setStep] = useState(0);
  const life = portLife({ lost: kind === 'lost', fast: kind === 'fast' });
  const at = Math.min(step, life.length - 1);
  const end = life.at(-1)!.at;
  return (
    <Player id="port-states" title={say('حياة منفذ مع STP', 'The life of a port under STP')} step={at} total={life.length} onStep={setStep} mark={(i) => STATE[life[i]!.state].name}
      caption={(i) => <><strong><bdi>{STATE[life[i]!.state].name}</bdi></strong>{comma}{say(`عند الثانية ${number(life[i]!.at)}.`, `at second ${life[i]!.at}.`)} {STATE[life[i]!.state][locale]}</>}
      why={() => (kind === 'fast' ? say('PortFast بيعدّي الانتظار، ومكانه منافذ الأجهزة بس. لو اتوصّل بيه سويتش ممكن تحصل حلقة.', 'PortFast skips the wait. It belongs on ports with end devices only: with a switch behind it, a loop can form.') : say('الانتظار مقصود: Forward Delay ١٥ ثانية لكل من Listening وLearning، وMax Age ٢٠ ثانية قبل ما المنفذ المتوقف يتحرك.', 'The wait is on purpose: a forward delay of 15 seconds for listening and again for learning, and a max age of 20 before a blocked port moves.'))}
      guess={(i) => (life[i]!.state === 'listening' ? { ask: say('بعد Listening، المنفذ هيعمل إيه؟', 'What will the port do after listening?'), options: [say('يعدّي البيانات على طول', 'Carry data at once'), say('يتعلّم العناوين من غير ما يعدّي بيانات', 'Learn addresses without carrying data')], right: 1 } : null)}
      extra={<Segmented label={say('إيه اللي حصل؟', 'What happened?')} value={kind} onChange={(v) => { setKind(v); setStep(0); }} options={[{ value: 'new', label: say('كابل جديد', 'New cable') }, { value: 'lost', label: say('الطريق للجذر ضاع', 'Root path lost') }, { value: 'fast', label: <bdi>PortFast</bdi> }]} />}
      view={(i) => {
        const now = life[i]!;
        const share = end ? now.at / end : 1;
        return (
          <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
            <svg viewBox="-60 -60 120 120" role="img" aria-label={`${now.at} s`} className="mx-auto w-40">
              <circle r={50} fill="none" stroke="var(--border-strong)" strokeWidth={9} /><circle r={50} fill="none" stroke={now.forwards ? 'var(--success)' : 'var(--accent)'} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={`${share} 1`} transform="rotate(-90)" className="transition-[stroke-dasharray,stroke] duration-(--time-object) ease-object" />
              <text textAnchor="middle" y={7} fontSize={26} fontWeight={700} fill="var(--text)">{number(now.at)}</text><text textAnchor="middle" y={24} fontSize={11} fill="var(--text-muted)">{say('ثانية', 'seconds')}</text>
            </svg>
            <div className="grid gap-2"><p className="font-title text-heading"><bdi>{STATE[now.state].name}</bdi></p><Lamp on={now.hears}>{say('بيسمع BPDU', 'Hears BPDUs')}</Lamp><Lamp on={now.learns}>{say('بيتعلّم عناوين MAC', 'Learns MAC addresses')}</Lamp><Lamp on={now.forwards}>{say('بيعدّي البيانات', 'Carries data')}</Lamp></div>
          </div>
        );
      }} />
  );
}
