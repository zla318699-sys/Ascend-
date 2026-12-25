import { Background, BaseEdge, Handle, Position, ReactFlow, useInternalNode, useNodesState, type Connection, type Edge, type EdgeProps, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Monitor, Network } from 'lucide-react';
import { memo, Suspense, useMemo, useState } from 'react';
import { useI18n } from '@/i18n';
import { Button } from '@/ui/button';
import { Switch as Toggle } from '@/ui/choice';
import { cx } from '@/ui/cx';
import { Notice } from '@/ui/feedback';
import { SelectField } from '@/ui/field';
import { Player, type Guess } from '../player';
import { DataTable, term, useSay } from './parts';
import { NetworkScene, SCENE, useShape } from './shape';
import { travel, treeOfNet, type Net, type Tables } from './models';

interface Data extends Record<string, unknown> { name: string; role: 'switch' | 'host'; state: 'from' | 'to' | 'here' | null }
type Box = Node<Data, 'box'>;
const BoxNode = memo(({ data }: NodeProps<Box>) => {
  const Icon = data.role === 'switch' ? Network : Monitor;
  return (
    <div className={cx('grid justify-items-center gap-0.5 rounded-control border-2 px-4 py-2 shadow-[var(--clay-shadow)] transition-colors duration-(--motion-calm)', data.state === 'here' ? 'border-accent bg-accent text-on-accent' : data.state === 'to' ? 'border-success bg-success-soft text-success-text' : data.state === 'from' ? 'border-primary bg-primary-soft text-on-primary-soft' : data.role === 'switch' ? 'border-feature bg-feature text-on-feature' : 'border-line-strong bg-raised text-ink')}>
      <Handle type="target" position={Position.Top} className="!size-2.5 !border-2 !bg-raised" /><Icon size={20} aria-hidden /><strong className="text-small">{data.name}</strong><Handle type="source" position={Position.Bottom} className="!size-2.5 !border-2 !bg-raised" />
    </div>
  );
});
BoxNode.displayName = 'BoxNode';
/** A cable from the middle of one box to the middle of the other. The boxes lie on top, so it seems to reach their edge. */
const Cable = memo(({ id, source, target, style }: EdgeProps) => {
  const a = useInternalNode(source);
  const b = useInternalNode(target);
  if (!a || !b) return null;
  const mid = (n: typeof a) => [n.internals.positionAbsolute.x + (n.measured.width ?? 0) / 2, n.internals.positionAbsolute.y + (n.measured.height ?? 0) / 2] as const;
  const [x1, y1] = mid(a);
  const [x2, y2] = mid(b);
  return <BaseEdge id={id} path={`M${x1} ${y1}L${x2} ${y2}`} {...(style ? { style } : {})} />;
});
Cable.displayName = 'Cable';
const types = { box: BoxNode };
const cables = { cable: Cable };
const PLACE: Record<string, [number, number]> = { A: [40, 0], D: [300, 0], SW1: [165, 90], SW2: [20, 215], SW3: [310, 215], C: [30, 330], B: [325, 330] };
/** The same places on the table of the 3D view, in metres. */
const TABLE_AT: Record<string, [number, number, number]> = { A: [-1.9, 0, -2.5], D: [1.9, 0, -2.5], SW1: [0, 0, -1.2], SW2: [-2, 0, 0.75], SW3: [2, 0, 0.75], C: [-2.9, 0, 2.6], B: [2.9, 0, 2.6] };
const HOSTS = { A: 'SW1', B: 'SW3', C: 'SW2', D: 'SW1' };
const WAYS: [string, string][] = [['SW1', 'SW2'], ['SW2', 'SW3'], ['SW1', 'SW3']];
const nameOf = ([a, b]: readonly [string, string]) => [a, b].sort().join('-');

/** A network to wire. Frames cross it hop by hop, every switch learns on its own, and a ring without spanning tree never comes to rest. */
export function Topology() {
  const say = useSay();
  const { number } = useI18n();
  const [links, setLinks] = useState<[string, string][]>([['SW1', 'SW2'], ['SW2', 'SW3']]);
  const [tree, setTree] = useState(true);
  const [from, setFrom] = useState('A');
  const [to, setTo] = useState('B');
  const [tables, setTables] = useState<Tables>({});
  const [step, setStep] = useState(0);
  const net = useMemo<Net>(() => ({ switches: ['SW1', 'SW2', 'SW3'], hosts: HOSTS, links }), [links]);
  const trip = useMemo(() => travel(net, tables, from, to, tree), [net, tables, from, to, tree]);
  const rounds = Math.max(...trip.hops.map((h) => h.round), 0) + 1;
  const open = useMemo(() => new Set(treeOfNet(net).map(nameOf)), [net]);
  const at = Math.min(step, rounds);
  const change = (next: [string, string][]) => { setLinks(next); setTables({}); setStep(0); };
  const toggle = (way: readonly [string, string]) => change(links.some((l) => nameOf(l) === nameOf(way)) ? links.filter((l) => nameOf(l) !== nameOf(way)) : [...links, [way[0], way[1]]]);
  const { live, lost, toggle: views } = useShape();
  const [nodes, , onNodesChange] = useNodesState<Box>(Object.entries(PLACE).map(([id, [x, y]]) => ({ id, type: 'box', position: { x, y }, data: { name: id, role: id.startsWith('SW') ? 'switch' : 'host', state: null }, ariaLabel: id })));
  const moment = (i: number) => {
    const now = trip.hops.filter((h) => h.round === i - 1);
    const here = new Set(now.map((h) => h.to));
    const lit = new Set(now.map((h) => nameOf([h.from, h.to])));
    const shown: Box[] = nodes.map((n) => ({ ...n, data: { ...n.data, state: here.has(n.id) && n.id.startsWith('SW') ? 'here' : n.id === to && trip.hops.some((h) => h.to === to && h.round < i) ? 'to' : n.id === from ? 'from' : here.has(n.id) ? 'here' : null } }));
    const edges: Edge[] = [...links.map((l) => ({ l, spare: tree && !open.has(nameOf(l)) })), ...Object.entries(HOSTS).map(([h, s]) => ({ l: [s, h] as [string, string], spare: false }))].map(({ l, spare }) => {
      const on = lit.has(nameOf(l));
      return { id: nameOf(l), source: l[0], target: l[1], type: 'cable', animated: on, focusable: false, style: { stroke: on ? 'var(--accent)' : spare ? 'var(--error)' : 'var(--text-muted)', strokeWidth: on ? 4 : 2, strokeDasharray: spare ? '3 8' : undefined } };
    });
    const mark = { here: 'accent', to: 'success', from: 'primary' } as const;
    return {
      shown, edges,
      stations: shown.map((n) => ({ id: n.id, kind: n.data.role, at: TABLE_AT[n.id]!, mark: n.data.state ? mark[n.data.state] : null })),
      wires: [...links, ...Object.entries(HOSTS).map(([h, s]) => [s, h] as [string, string])].map(([a, b]) => ({ a, b, state: lit.has(nameOf([a, b])) ? 'busy' as const : tree && a.startsWith('SW') && b.startsWith('SW') && !open.has(nameOf([a, b])) ? 'closed' as const : null })),
      packets: now.map((h) => ({ from: h.from, to: h.to })),
    };
  };
  const caption = (i: number) => {
    if (i === 0) return say(`${term(from)} عايز يبعت لـ ${term(to)}. ${tree ? 'STP شغّال.' : 'STP مقفول.'}`, `${from} wants to send to ${to}. Spanning tree is ${tree ? 'on' : 'off'}.`);
    const now = trip.hops.filter((h) => h.round === i - 1);
    if (i === rounds && trip.storm) return say('الإطار لسه بيلف ونسخه بتزيد. دي عاصفة بث، والشبكة هتقف. شغّل STP أو شيل وصلة.', 'The frame still goes round and its copies grow. This is a broadcast storm, and the network will stop. Turn spanning tree on, or remove a link.');
    const said = now.map((h) => `${h.from} → ${h.to}`).join(' , ');
    const flood = now.some((h) => h.why === 'flood');
    return say(`${term(said)}. ${flood ? 'السويتش مش عارف الوجهة، فبعت لكل المنافذ التانية.' : 'الوجهة معروفة، فراح لها بس.'}${now.some((h) => h.to === to) ? ` ${term(to)} استلم.` : ''}`, `${said}. ${flood ? 'The switch does not know the destination, so it sends to every other port.' : 'The destination is known, so it goes there alone.'}${now.some((h) => h.to === to) ? ` ${to} has it.` : ''}`);
  };
  const guess = (i: number): Guess | null => (i === 0 && Object.keys(tables).length > 0 ? { ask: say('الإطار ده هيتبعت إزاي؟', 'How will this frame travel?'), options: [say('هيروح لوجهته على طول', 'Straight to its destination'), say('هيتبعت لكل المنافذ في الطريق', 'Flooded on the way')], right: trip.hops.some((h) => h.why === 'flood') ? 1 : 0 } : null);
  const send = () => { setTables(trip.storm ? {} : trip.tables); const next = from; setFrom(to); setTo(next); setStep(0); };
  return (
    <Player work id="topology" title={say('شبكة توصّلها بنفسك', 'A network to wire yourself')} step={at} total={rounds + 1} onStep={setStep} caption={caption} guess={guess} mark={(i) => (i === 0 ? say('قبل الإرسال', 'Before') : say(`قفزة ${number(i)}`, `Hop ${i}`))}
      why={() => say('كل سويتش عنده جدول لوحده، وبيقرر من غير ما يعرف شكل الشبكة. علشان كده الحلقة خطر: محدش فيهم شايفها.', 'Each switch has a table of its own and decides without knowing the shape of the network. That is why a ring is dangerous: none of them can see it.')}
      view={(i, still) => {
        const { shown, edges, stations, wires, packets } = moment(i);
        const known = trip.storm && i === rounds ? tables : i === 0 ? tables : trip.tables;
        return (
          <div className="grid gap-4">
            {live && !still ? <Suspense fallback={<div className={SCENE} />}><NetworkScene label={say('الشبكة على الترابيزة', 'The network on a table')} stations={stations} wires={wires} packets={packets} moment={`${from}${to}${i}`} onLost={lost} className={SCENE} /></Suspense> : (
            <div className="well h-96 overflow-hidden" dir="ltr" inert={still}>
              <ReactFlow nodes={shown} edges={edges} nodeTypes={types} edgeTypes={cables} {...(still ? {} : { onNodesChange })} onConnect={(c: Connection) => { if (c.source.startsWith('SW') && c.target.startsWith('SW') && c.source !== c.target) toggle([c.source, c.target]); }} fitView fitViewOptions={{ padding: { x: '5%', y: '6%' } }} minZoom={0.4} maxZoom={1.6} zoomOnScroll={false} preventScrolling={false} nodesConnectable={!still} proOptions={{ hideAttribution: false }}><Background color="var(--border)" gap={22} /></ReactFlow>
            </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">{net.switches.map((s) => <DataTable key={s} caption={<bdi>{s}</bdi>} columns={[{ key: 'mac', label: say('العنوان', 'Address') }, { key: 'port', label: say('ناحية', 'Towards') }]} rows={Object.entries(known[s] ?? {})} hot={(r) => Object.keys(known[s] ?? {})[r] === from && i > 0} empty={say('فاضي', 'Empty')} />)}</div>
          </div>
        );
      }}
      extra={(
        <div className="grid gap-4">
          {views}
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <SelectField label={say('من', 'From')} value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value === to) setTo(Object.keys(HOSTS).find((h) => h !== e.target.value)!); setStep(0); }}>{Object.keys(HOSTS).map((h) => <option key={h}>{h}</option>)}</SelectField>
            <SelectField label={say('لـ', 'To')} value={to} onChange={(e) => { setTo(e.target.value); setStep(0); }}>{Object.keys(HOSTS).filter((h) => h !== from).map((h) => <option key={h}>{h}</option>)}</SelectField>
            <Button look="quiet" onClick={send}>{say('ابعت الرد', 'Send the answer')}</Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <fieldset className="flex flex-wrap gap-x-5 gap-y-1"><legend className="mb-1 text-small font-semibold">{say('الكابلات بين السويتشات', 'Cables between switches')}</legend>{WAYS.map((w) => <label key={nameOf(w)} className="tap inline-flex items-center gap-2 text-small"><input type="checkbox" className="size-5 accent-(--primary)" checked={links.some((l) => nameOf(l) === nameOf(w))} onChange={() => toggle(w)} /><bdi>{nameOf(w)}</bdi></label>)}</fieldset>
            <div className="min-w-[min(13rem,100%)]"><Toggle label="STP" checked={tree} onChange={(v) => { setTree(v); setTables({}); setStep(0); }} /></div>
          </div>
          {links.length === 3 && !tree ? <Notice tone="warning">{say('عندك حلقة وSTP مقفول.', 'There is a ring, and spanning tree is off.')}</Notice> : null}
        </div>
      )} />
  );
}
