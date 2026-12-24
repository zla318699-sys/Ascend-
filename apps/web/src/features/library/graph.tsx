import { Background, Controls, Handle, MarkerType, Position, ReactFlow, ReactFlowProvider, useReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/base.css';
import { memo, useCallback, useEffect, useMemo } from 'react';
import { useLook } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';
import { useWide } from '@/ui/use-wide';
import { layoutGraph } from './layout';

type Level = Schemas['LeafOut']['level'];
type ConceptNode = Node<{ title: string; level: Level; say: string; chosen: boolean; rtl: boolean; down: boolean }, 'concept'>;
const paint: Record<Level, string> = { new: 'border-line-strong bg-raised text-ink', weak: 'border-error bg-error-soft text-error-text', growing: 'border-accent bg-accent-soft text-on-accent-soft', mastered: 'border-success bg-success-soft text-success-text' };

const Concept = memo(function Concept({ data }: NodeProps<ConceptNode>) {
  const handle = '!size-1 !min-w-0 !border-0 !bg-transparent';
  return (
    <div className={cx('grid w-44 gap-0.5 rounded-control border-2 px-3.5 py-2.5 text-center shadow-[var(--clay-shadow)] transition-transform duration-(--time-press) ease-press hover:scale-105', paint[data.level], data.chosen && 'scale-105 ring-3 ring-focus')}>
      <Handle type="target" position={data.down ? Position.Top : data.rtl ? Position.Right : Position.Left} className={handle} isConnectable={false} />
      <bdi className="font-semibold leading-snug">{data.title}</bdi>
      <span className="text-micro">{data.say}</span>
      <Handle type="source" position={data.down ? Position.Bottom : data.rtl ? Position.Left : Position.Right} className={handle} isConnectable={false} />
      {/* Neighbours in the same step join along the other axis. */}
      <Handle id="in" type="target" position={data.down ? (data.rtl ? Position.Right : Position.Left) : Position.Top} className={handle} isConnectable={false} />
      <Handle id="out" type="source" position={data.down ? (data.rtl ? Position.Left : Position.Right) : Position.Bottom} className={handle} isConnectable={false} />
    </div>
  );
});
const nodeTypes = { concept: Concept };

interface GraphProps { graph: Schemas['GraphOut']; levels: Map<string, Level>; chosen: string | null; onChoose: (id: string) => void; /** Only these stay lit, with what they rest on. */ lit?: string[] | null }

/** What must be known before this, all the way down. */
function pathTo(id: string, links: Schemas['LinkOut'][]): Set<string> {
  const seen = new Set([id]);
  const walk = (to: string) => { for (const l of links) if (l.relation === 'prerequisite' && l.to_id === to && !seen.has(l.from_id)) { seen.add(l.from_id); walk(l.from_id); } };
  walk(id);
  return seen;
}

function Map2D({ graph, levels, chosen, onChoose, lit }: GraphProps) {
  const { t, dir } = useI18n();
  const { still } = useLook();
  const flow = useReactFlow();
  const rtl = dir === 'rtl';
  // On a phone the steps run down the screen, two side by side, so the words stay readable.
  const down = !useWide();
  const path = useMemo(() => (chosen ? pathTo(chosen, graph.links) : null), [chosen, graph.links]);
  const near = useMemo(() => (chosen ? new Set(graph.links.filter((l) => l.from_id === chosen || l.to_id === chosen).flatMap((l) => [l.from_id, l.to_id])) : null), [chosen, graph.links]);
  const bright = useCallback((id: string) => (lit ? lit.includes(id) : !path || path.has(id) || Boolean(near?.has(id))), [lit, path, near]);
  const spots = useMemo(() => layoutGraph(graph.nodes, graph.links, down ? 2 : undefined), [graph, down]);
  useEffect(() => {
    const at = chosen ? flow.getNode(chosen) : null;
    if (at) void flow.setCenter(at.position.x + 88, at.position.y + 30, { zoom: Math.max(0.9, flow.getZoom()), duration: still ? 0 : 240 });
  }, [chosen, flow, still]);
  const nodes = useMemo<ConceptNode[]>(() => graph.nodes.map((n) => {
    const at = spots.get(n.id)!;
    const level = levels.get(n.id) ?? 'new';
    const say = t(`insights.level.${level}`);
    return { id: n.id, type: 'concept', position: down ? { x: at.row * 190 * (rtl ? -1 : 1), y: at.level * 112 } : { x: at.level * 236 * (rtl ? -1 : 1), y: at.row * 104 }, data: { title: n.title, level, say, chosen: n.id === chosen, rtl, down }, ariaLabel: `${n.title}، ${say}`,
      // The map draws itself in the order things are learned: what comes first appears first.
      className: 'appear', style: { animationDelay: `${at.level * 70}ms`, opacity: bright(n.id) ? 1 : 0.28, transition: 'opacity var(--motion-calm) var(--ease-move)' } };
  }), [graph, spots, levels, chosen, t, rtl, down, bright]);
  const edges = useMemo<Edge[]>(() => graph.links.map((l) => {
    const onPath = Boolean(path?.has(l.from_id) && path.has(l.to_id)) && l.relation === 'prerequisite';
    const close = lit ? lit.includes(l.from_id) && lit.includes(l.to_id) : chosen === null || onPath || l.from_id === chosen || l.to_id === chosen;
    const contrast = l.relation === 'contrasts';
    const from = spots.get(l.from_id)!;
    const to = spots.get(l.to_id)!;
    const stacked = from.level === to.level;
    // In one column the line runs down from the upper concept.
    const [source, target] = stacked && from.row > to.row ? [l.to_id, l.from_id] : [l.from_id, l.to_id];
    return {
      id: l.id, source, target, focusable: false, animated: onPath && !still, ...(stacked ? { sourceHandle: 'out', targetHandle: 'in', type: 'straight' } : {}),
      style: { stroke: onPath ? 'var(--primary)' : contrast ? 'var(--accent)' : 'var(--text-muted)', strokeWidth: onPath ? 2.5 : contrast ? 2 : 1.5, strokeDasharray: l.relation === 'prerequisite' ? undefined : '5 6', opacity: close ? 0.9 : 0.16 },
      ...(l.relation === 'prerequisite' ? { markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--text-muted)' } } : {}),
    };
  }), [graph, chosen, spots, path, lit, still]);
  return (
    <div className="tile h-[min(68dvh,38rem)] overflow-hidden" data-look="well" dir="ltr">
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodeClick={(_, n) => onChoose(n.id)} fitView fitViewOptions={{ padding: { x: '5%', top: '5%', bottom: '64px' }, maxZoom: 1.05, ...(down ? { nodes: nodes.slice(0, 6), minZoom: 0.8 } : {}) }} minZoom={0.25} maxZoom={1.8}
        nodesDraggable={false} nodesConnectable={false} preventScrolling={false} proOptions={{ hideAttribution: false }}
        ariaLabelConfig={{ 'controls.zoomIn.ariaLabel': t('library.readerZoomIn'), 'controls.zoomOut.ariaLabel': t('library.readerZoomOut'), 'controls.fitView.ariaLabel': t('library.tabMap') }}>
        <Background gap={28} size={1.2} color="var(--border-strong)" />
        <Controls showInteractive={false} orientation="horizontal" className="flex overflow-hidden rounded-control border border-line-strong bg-surface [&_button]:grid [&_button]:size-11 [&_button]:place-items-center [&_button]:border-e [&_button]:border-line [&_svg]:size-4 [&_svg]:fill-ink" />
      </ReactFlow>
    </div>
  );
}

/** The drawn map. The page keeps the same concepts as a list beside it. */
export default function Graph(props: GraphProps) {
  return <ReactFlowProvider><Map2D {...props} /></ReactFlowProvider>;
}
