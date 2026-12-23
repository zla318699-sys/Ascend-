import { domAnimation, LazyMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { useMemo, useState } from 'react';
import { useLook } from '@/ade/theme';
import { MOTION } from '@/ade/tokens';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Segmented } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { SelectField } from '@/ui/field';
import { HOSTS, join, LINKS, PORT, PROGRAM, receivers, sendFrame, spanningTree, startCpu, stepCpu, type Bridge, type Cpu, type Host, type Sent, type Vlans } from './models';
import { Stage } from './stage';

/** Captions live next to the simulation they explain. */
const useSay = () => {
  const { locale } = useI18n();
  return (ar: string, en: string) => (locale === 'ar' ? ar : en);
};
const LTR = '\u2066';
const POP = '\u2069';
const term = (text: string | number) => `${LTR}${text}${POP}`;

const box = 'grid place-items-center rounded-control border text-center transition-colors duration-(--motion-calm)';
const PLACE: Record<Host, [number, number]> = { A: [62, 46], B: [298, 46], C: [62, 194], D: [298, 194] };

/**
 * What the movement teaches: one frame goes in, and either one copy or several come out.
 * The coloured lines say the same without it, so nothing is lost when motion is off.
 */
function Journey({ from, out }: { from: Host; out: number[] }) {
  const { still } = useLook();
  if (still) return null;
  const leg = MOTION.teach.trace / 1000;
  const [x, y] = PLACE[from];
  const frame = <rect x={-9} y={-6} width={18} height={12} rx={2.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} />;
  return (
    <LazyMotion features={domAnimation} strict>
      <g aria-hidden>
        <m.g initial={{ x, y, opacity: 1 }} animate={{ x: 180, y: 120, opacity: [1, 1, 0] }} transition={{ duration: leg, times: [0, 0.92, 1], ease: [...MOTION.ease.move] }}>{frame}</m.g>
        {out.map((port) => {
          const [toX, toY] = PLACE[HOSTS[port - 1]!];
          return <m.g key={port} initial={{ x: 180, y: 120, opacity: 0 }} animate={{ x: toX, y: toY, opacity: [0, 1, 1, 0] }} transition={{ duration: leg, delay: leg, times: [0, 0.05, 0.85, 1], ease: [...MOTION.ease.move] }}>{frame}</m.g>;
        })}
      </g>
    </LazyMotion>
  );
}

function Switchboard({ from, out, label, tag, run }: { from: Host | null; out: number[]; label: string; tag?: (h: Host) => string; run: string }) {
  return (
    <svg viewBox="0 0 360 240" role="img" aria-label={label} className="mx-auto block w-full max-w-md" style={{ direction: 'ltr' }}>
      {HOSTS.map((h) => {
        const [x, y] = PLACE[h];
        const active = from === h || out.includes(PORT[h]);
        return <line key={h} x1={x} y1={y} x2={180} y2={120} stroke={active ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={active ? 4 : 1.5} strokeDasharray={from === h ? '6 5' : undefined} />;
      })}
      {from ? <Journey key={run} from={from} out={out} /> : null}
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

export function MacLearning() {
  const say = useSay();
  const [frames, setFrames] = useState<[Host, Host][]>([['A', 'B'], ['B', 'A'], ['A', 'B']]);
  const [step, setStep] = useState(0);
  const [from, setFrom] = useState<Host>('C');
  const [to, setTo] = useState<Host>('A');
  const history = useMemo(() => frames.reduce<Sent[]>((list, [a, b]) => [...list, sendFrame(list.at(-1)?.table ?? {}, a, b)], []), [frames]);
  const now = history[step]!;
  const [a, b] = frames[step]!;
  const learned = now.learned ? say(`السويتش قرا عنوان المصدر واتعلّم إن ${term(a)} على المنفذ ${PORT[a]}.`, `The switch read the source address and learned that ${a} is on port ${PORT[a]}.`) : say(`مكان ${term(a)} معروف من قبل كده.`, `It already knew where ${a} is.`);
  const sent = now.flooded ? say(`عنوان ${term(b)} مش في الجدول، فبعت الإطار لكل المنافذ ما عدا اللي جه منه.`, `${b} is not in the table, so the frame goes to every port except the one it came from.`) : say(`عنوان ${term(b)} في الجدول، فالإطار خرج من المنفذ ${now.out[0]} بس.`, `${b} is in the table, so the frame leaves through port ${now.out[0]} only.`);
  return (
    <Stage title={say('محاكاة: السويتش بيتعلّم', 'Simulation: a switch learning')} step={step} total={frames.length} onStep={setStep} caption={`${say(`${term(a)} بيبعت لـ ${term(b)}.`, `${a} sends to ${b}.`)} ${learned} ${sent}`}
      extra={(
        <form className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 border-t border-line pt-3" onSubmit={(e) => { e.preventDefault(); setFrames((f) => [...f.slice(0, step + 1), [from, to]]); setStep(step + 1); }}>
          <SelectField label={say('من', 'From')} value={from} onChange={(e) => { const next = e.target.value as Host; setFrom(next); if (next === to) setTo(HOSTS.find((h) => h !== next)!); }}>{HOSTS.map((h) => <option key={h}>{h}</option>)}</SelectField>
          <SelectField label={say('لـ', 'To')} value={to} onChange={(e) => setTo(e.target.value as Host)}>{HOSTS.filter((h) => h !== from).map((h) => <option key={h}>{h}</option>)}</SelectField>
          <Button type="submit" look="quiet">{say('ابعت', 'Send')}</Button>
        </form>
      )}>
      <Switchboard run={`${step}-${a}-${now.out.join()}`} from={a} out={now.out} label={`${a} → ${now.out.map((p) => HOSTS[p - 1]).join(', ')}`} />
      <table className="w-full text-small">
        <caption className="pb-1 text-start font-semibold">{say('جدول MAC دلوقتي', 'The MAC table now')}</caption>
        <thead><tr className="text-muted"><th scope="col" className="py-1 text-start font-normal">{say('العنوان', 'Address')}</th><th scope="col" className="py-1 text-start font-normal">{say('المنفذ', 'Port')}</th></tr></thead>
        <tbody>{HOSTS.filter((h) => now.table[h]).map((h) => <tr key={h} className={cx('border-t border-line', now.learned && h === a && 'bg-accent-soft text-on-accent-soft')}><td className="px-1 py-1.5"><bdi>{h}</bdi></td><td className="px-1 py-1.5">{now.table[h]}</td></tr>)}</tbody>
      </table>
    </Stage>
  );
}

export function VlanBroadcast() {
  const say = useSay();
  const [vlans, setVlans] = useState<Vlans>({ A: 10, B: 10, C: 20, D: 20 });
  const [step, setStep] = useState(0);
  const from = HOSTS[step]!;
  const heard = receivers(vlans, from);
  return (
    <Stage title={say('محاكاة: بث جوه VLAN', 'Simulation: a broadcast inside a VLAN')} step={step} total={HOSTS.length} onStep={setStep}
      caption={heard.length > 0 ? say(`${term(from)} في ${term(`VLAN ${vlans[from]}`)} بعت بث. وصل لـ ${heard.map(term).join(' و')} بس، لأنهم في نفس الـ VLAN.`, `${from} is in VLAN ${vlans[from]} and broadcasts. Only ${heard.join(' and ')} hear it, because they share the VLAN.`) : say(`${term(from)} لوحده في ${term(`VLAN ${vlans[from]}`)}، فالبث ما وصلش لحد.`, `${from} is alone in VLAN ${vlans[from]}, so nobody hears the broadcast.`)}
      extra={(
        <div className="grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-4">
          {HOSTS.map((h) => <Segmented key={h} label={h} value={String(vlans[h])} onChange={(v) => setVlans((x) => ({ ...x, [h]: Number(v) }))} options={[{ value: '10', label: '10' }, { value: '20', label: '20' }]} />)}
        </div>
      )}>
      <Switchboard run={`${step}-${heard.join()}`} from={from} out={heard.map((h) => PORT[h])} tag={(h) => `VLAN ${vlans[h]}`} label={`${from} → ${heard.join(', ') || '∅'}`} />
    </Stage>
  );
}

const TRIANGLE: Record<string, [number, number]> = { SW1: [180, 40], SW2: [300, 190], SW3: [60, 190] };
export function SpanningTree() {
  const say = useSay();
  const [switches, setSwitches] = useState<Bridge[]>([{ id: 'SW1', priority: 32768, mac: '0A' }, { id: 'SW2', priority: 32768, mac: '0B' }, { id: 'SW3', priority: 32768, mac: '0C' }]);
  const [broken, setBroken] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const tree = spanningTree(switches, broken);
  const root = switches.find((s) => s.id === tree.root)!;
  const tied = switches.filter((s) => s.priority === root.priority).length > 1;
  const captions = [
    say(`${term(tree.root)} هو الجذر: ${tied ? 'الأولوية متساوية، فكسب بأقل عنوان MAC' : `أولويته ${term(root.priority)} هي الأقل`}.`, `${tree.root} is the root: ${tied ? 'priorities are equal, so the lowest MAC wins' : `its priority, ${root.priority}, is the lowest`}.`),
    say('كل سويتش تاني اختار منفذ واحد هو أقرب طريق للجذر. ده الـ Root Port.', 'Each other switch chose one port as its shortest way to the root. That is its Root Port.'),
    tree.blocked ? say(`وصلة ${term(tree.blocked.link)} زيادة، فالمنفذ عند ${term(tree.blocked.at)} وقف. كده مفيش حلقة، والوصلة احتياطي.`, `The link ${tree.blocked.link} is spare, so the port at ${tree.blocked.at} is blocked. No loop, and the link stays in reserve.`) : say('مفيش وصلة زيادة: المسار الاحتياطي اشتغل بدل المقطوع.', 'No link is spare: the reserve path took over from the broken one.'),
  ];
  const mark = { root: 'R', designated: 'D', blocked: '✕' } as const;
  return (
    <Stage title={say('محاكاة: شجرة الامتداد', 'Simulation: spanning tree')} step={step} total={3} onStep={setStep} caption={captions[step]}
      extra={(
        <div className="grid gap-3 border-t border-line pt-3">
          <div className="grid gap-3 sm:grid-cols-3">
            {switches.map((s) => <SelectField key={s.id} label={`${s.id} priority`} value={s.priority} onChange={(e) => setSwitches((list) => list.map((x) => (x.id === s.id ? { ...x, priority: Number(e.target.value) } : x)))}>{[24576, 28672, 32768].map((p) => <option key={p} value={p}>{p}</option>)}</SelectField>)}
          </div>
          <fieldset className="flex flex-wrap gap-x-5 gap-y-1"><legend className="mb-1 text-small font-semibold">{say('اقطع كابل', 'Cut a cable')}</legend>
            {LINKS.map((l) => <label key={l} className="tap inline-flex items-center gap-2 text-small"><input type="checkbox" className="size-5 accent-(--primary)" checked={broken.includes(l)} onChange={() => setBroken((b) => (b.includes(l) ? [] : [l]))} /><bdi>{l}</bdi></label>)}
          </fieldset>
        </div>
      )}>
      <svg viewBox="0 0 360 236" role="img" aria-label={`root ${tree.root}${tree.blocked ? `, blocked ${tree.blocked.link} at ${tree.blocked.at}` : ''}`} className="mx-auto block w-full max-w-md" style={{ direction: 'ltr' }}>
        {LINKS.map((l) => {
          const [a, b] = l.split('-') as [string, string];
          const [x1, y1] = TRIANGLE[a]!;
          const [x2, y2] = TRIANGLE[b]!;
          const cut = broken.includes(l);
          const spare = step === 2 && tree.blocked?.link === l;
          return (
            <g key={l}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={cut ? 'var(--error)' : spare ? 'var(--border-strong)' : step > 0 ? 'var(--primary)' : 'var(--text-muted)'} strokeWidth={spare || cut ? 2 : 4} strokeDasharray={spare ? '3 8' : cut ? '2 12' : undefined} />
              {!cut && step > 0 ? [a, b].map((end) => {
                const role = tree.ports[l]?.[end];
                if (!role || (step === 1 && role !== 'root')) return null;
                const [ex, ey] = TRIANGLE[end]!;
                const [ox, oy] = TRIANGLE[end === a ? b : a]!;
                const cx1 = ex + (ox - ex) * 0.31;
                const cy1 = ey + (oy - ey) * 0.31;
                return <g key={end}><circle cx={cx1} cy={cy1} r={13} fill={role === 'blocked' ? 'var(--error-soft)' : 'var(--surface-raised)'} stroke={role === 'blocked' ? 'var(--error)' : 'var(--primary)'} strokeWidth={2} /><text x={cx1} y={cy1 + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={role === 'blocked' ? 'var(--error-text)' : 'var(--primary-text)'}>{mark[role]}</text></g>;
              }) : null}
            </g>
          );
        })}
        {switches.map((s) => {
          const [x, y] = TRIANGLE[s.id]!;
          const top = s.id === tree.root;
          return <g key={s.id}><rect x={x - 48} y={y - 26} width={96} height={52} rx={10} fill={top ? 'var(--feature)' : 'var(--surface-raised)'} stroke={top ? 'var(--feature)' : 'var(--border-strong)'} /><text x={x} y={y - 4} textAnchor="middle" fontSize={15} fontWeight={700} fill={top ? 'var(--on-feature)' : 'var(--text)'}>{s.id}{top ? ' ★' : ''}</text><text x={x} y={y + 14} textAnchor="middle" fontSize={11} fill={top ? 'var(--on-feature-muted)' : 'var(--text-muted)'}>{s.priority} / {s.mac}</text></g>;
        })}
      </svg>
      <p className="text-micro text-muted">{say('R منفذ الجذر، D المنفذ المعيّن، ✕ متوقف، ★ الجذر.', 'R root port, D designated port, ✕ blocked, ★ root.')}</p>
    </Stage>
  );
}

const Register = ({ name, children, hot }: { name: string; children: string | number; hot?: boolean }) => (
  <div className={cx(box, 'px-2 py-2', hot ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-line-strong bg-raised')}><span className={cx('text-micro', !hot && 'text-muted')}>{name}</span><code className="font-semibold">{children}</code></div>
);

export function CpuCycle() {
  const say = useSay();
  const [step, setStep] = useState(0);
  const states = useMemo(() => {
    const list: Cpu[] = [startCpu()];
    while (list.at(-1)!.phase !== 'done') list.push(stepCpu(list.at(-1)!));
    return list;
  }, []);
  const cpu = states[step]!;
  const [operation, value] = cpu.ir.split(' ');
  const captions: Record<Cpu['phase'], string> = {
    ready: say('عدّاد البرنامج واقف على أول تعليمة. دوس الخطوة اللي بعدها.', 'The program counter points at the first instruction. Press next.'),
    fetch: say(`الجلب: المعالج جاب ${term(cpu.ir)} من الذاكرة، والعدّاد انتقل للي بعدها.`, `Fetch: the processor brought ${cpu.ir} from memory, and the counter moved on.`),
    decode: say(`فك الشفرة: وحدة التحكم فهمت إن المطلوب ${operation === 'LOAD' ? `تحميل القيمة ${value}` : operation === 'ADD' ? `جمع ${value}` : 'حفظ الناتج في الذاكرة'}.`, `Decode: the control unit works out that it must ${operation === 'LOAD' ? `load ${value}` : operation === 'ADD' ? `add ${value}` : 'store the result in memory'}.`),
    execute: say(operation === 'STORE' ? `التنفيذ: الناتج ${cpu.out} اتحفظ في الذاكرة.` : `التنفيذ: المسجل بقى فيه ${cpu.acc}.`, operation === 'STORE' ? `Execute: the result, ${cpu.out}, is stored in memory.` : `Execute: the register now holds ${cpu.acc}.`),
    done: say('البرنامج خلص: 5 زائد 3 يساوي 8، والناتج في الذاكرة.', 'The program is done: 5 plus 3 is 8, and the result is in memory.'),
  };
  const phases = [['fetch', say('الجلب', 'Fetch')], ['decode', say('فك الشفرة', 'Decode')], ['execute', say('التنفيذ', 'Execute')]] as const;
  return (
    <Stage title={say('محاكاة: دورة التعليمة', 'Simulation: the instruction cycle')} step={step} total={states.length} onStep={setStep} caption={captions[cpu.phase]}>
      <ol className="grid grid-cols-3 gap-2">
        {phases.map(([id, name]) => <li key={id} aria-current={cpu.phase === id ? 'step' : undefined} className={cx(box, 'min-h-12 px-2 text-small', cpu.phase === id ? 'border-primary bg-primary font-semibold text-on-primary' : 'border-line-strong text-muted')}>{name}</li>)}
      </ol>
      <div className="grid gap-3 sm:grid-cols-2" dir="ltr">
        <div className="grid content-start gap-1.5 rounded-control bg-sunken p-3"><span className="text-micro text-muted">Memory</span>
          {PROGRAM.map((line, i) => <code key={line} className={cx('rounded-control px-2 py-1', cpu.ir === line && cpu.phase === 'fetch' ? 'bg-accent-soft text-on-accent-soft' : i === cpu.pc ? 'bg-raised' : '')}>{i}: {line}</code>)}
          <code className={cx('rounded-control px-2 py-1', cpu.out !== null && 'bg-accent-soft text-on-accent-soft')}>result: {cpu.out ?? 'empty'}</code>
        </div>
        <div className="grid grid-cols-3 content-start gap-2">
          <Register name="PC" hot={cpu.phase === 'fetch'}>{cpu.pc}</Register>
          <Register name="IR" hot={cpu.phase === 'fetch' || cpu.phase === 'decode'}>{cpu.ir || 'empty'}</Register>
          <Register name="ACC" hot={cpu.phase === 'execute' && operation !== 'STORE'}>{cpu.acc}</Register>
        </div>
      </div>
    </Stage>
  );
}

export function SqlJoin() {
  const say = useSay();
  const students = useMemo(() => [{ name: say('سارة', 'Sara'), dept: 1 }, { name: say('علي', 'Ali'), dept: 2 }, { name: say('منى', 'Mona'), dept: null }], [say]);
  const departments = useMemo(() => [{ id: 1, title: say('شبكات', 'Networks') }, { id: 2, title: say('برمجة', 'Programming') }, { id: 3, title: say('صيانة', 'Maintenance') }], [say]);
  const [kind, setKind] = useState<'inner' | 'left'>('inner');
  const [step, setStep] = useState(0);
  const rows = join(students, departments, kind);
  const current = step === 0 ? null : students[step - 1] ?? null;
  const shown = students.slice(0, step).flatMap((s) => rows.filter(([name]) => name === s.name));
  const match = current ? departments.find((d) => d.id === current.dept) : undefined;
  const caption = !current ? say('هنمشي على صفوف الطلاب واحد واحد، وندوّر على القسم المطابق.', 'We go through the students one by one and look for the matching department.')
    : match ? say(`${current.name}: رقم القسم ${current.dept}، ولقيناه في الجدول التاني: ${match.title}. الصف دخل النتيجة.`, `${current.name} has department ${current.dept}, and it exists: ${match.title}. The row enters the result.`)
      : kind === 'left' ? say(`${current.name} من غير قسم. LEFT JOIN بيحتفظ بالصف ويحط NULL.`, `${current.name} has no department. LEFT JOIN keeps the row and writes NULL.`) : say(`${current.name} من غير قسم، وINNER JOIN بيسيب الصف بره.`, `${current.name} has no department, and INNER JOIN leaves the row out.`);
  const cell = 'border-t border-line px-2 py-1.5';
  return (
    <Stage title={say('محاكاة: JOIN', 'Simulation: JOIN')} step={step} total={students.length + 1} onStep={setStep} caption={caption}
      extra={<div className="border-t border-line pt-3"><Segmented label={say('نوع الربط', 'Join type')} hideLabel value={kind} onChange={setKind} options={[{ value: 'inner', label: <bdi>INNER JOIN</bdi> }, { value: 'left', label: <bdi>LEFT JOIN</bdi> }]} /></div>}>
      <div className="grid grid-cols-2 gap-3 text-small">
        <table><caption className="pb-1 text-start font-semibold"><bdi>students</bdi></caption><thead><tr className="text-muted"><th scope="col" className="px-2 text-start font-normal"><bdi>name</bdi></th><th scope="col" className="px-2 text-start font-normal"><bdi>dept_id</bdi></th></tr></thead>
          <tbody>{students.map((s) => <tr key={s.name} className={cx(s === current && 'bg-accent-soft text-on-accent-soft')}><td className={cell}>{s.name}</td><td className={cell}><code>{s.dept ?? 'NULL'}</code></td></tr>)}</tbody></table>
        <table><caption className="pb-1 text-start font-semibold"><bdi>departments</bdi></caption><thead><tr className="text-muted"><th scope="col" className="px-2 text-start font-normal"><bdi>id</bdi></th><th scope="col" className="px-2 text-start font-normal"><bdi>title</bdi></th></tr></thead>
          <tbody>{departments.map((d) => <tr key={d.id} className={cx(d === match && 'bg-accent-soft text-on-accent-soft')}><td className={cell}><code>{d.id}</code></td><td className={cell}>{d.title}</td></tr>)}</tbody></table>
      </div>
      <table className="w-full text-small"><caption className="pb-1 text-start font-semibold">{say('النتيجة', 'Result')}</caption>
        <tbody>{shown.length === 0 ? <tr><td className={cx(cell, 'text-muted')}>{say('لسه فاضية', 'Still empty')}</td></tr> : shown.map(([name, title]) => <tr key={name}><td className={cell}>{name}</td><td className={cell}>{title ?? <code>NULL</code>}</td></tr>)}</tbody></table>
    </Stage>
  );
}
