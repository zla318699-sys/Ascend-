import { Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/base.css';
import { memo, useMemo } from 'react';
import type { Schemas } from '@/api/types';
import { useI18n } from '@/i18n';
import { cx } from '@/ui/cx';
import { layoutGraph } from './layout';

type Level = Schemas['LeafOut']['level'];
type ConceptNode = Node<{ title: string; level: Level; say: string; chosen: boolean; rtl: boolean }, 'concept'>;
const paint: Record<Level, string> = { new: 'border-line-strong bg-surface text-ink', weak: 'border-error bg-error-soft text-error-text', growing: 'border-accent bg-accent-soft text-on-accent-soft', mastered: 'border-success bg-success-soft text-success-text' };

const Concept = memo(function Concept({ data }: NodeProps<ConceptNode>) {
  const handle = '!size-1 !min-w-0 !border-0 !bg-transparent';
  return (
    <div className={cx('grid w-44 gap-0.5 rounded-control border-2 px-3.5 py-2.5 text-center', paint[data.level], data.chosen && 'shadow-high ring-3 ring-focus')}>
      <Handle type="target" position={data.rtl ? Position.Right : Position.Left} className={handle} isConnectable={false} />
      <bdi className="font-semibold leading-snug">{data.title}</bdi>
      <span className="text-micro">{data.say}</span>
      <Handle type="source" position={data.rtl ? Position.Left : Position.Right} className={handle} isConnectable={false} />
      <Handle id="top" type="target" position={Position.Top} className={handle} isConnectable={false} />
      <Handle id="bottom" type="source" position={Position.Bottom} className={handle} isConnectable={false} />
    </div>
  );
});
const nodeTypes = { concept: Concept };

/** The drawn map. The page keeps the same concepts as a list beside it. */
export default function Graph({ graph, levels, chosen, onChoose }: { graph: Schemas['GraphOut']; levels: Map<string, Level>; chosen: string | null; onChoose: (id: string) => void }) {
  const { t, dir } = useI18n();
  const rtl = dir === 'rtl';
  const spots = useMemo(() => layoutGraph(graph.nodes, graph.links), [graph]);
  const nodes = useMemo<ConceptNode[]>(() => graph.nodes.map((n) => {
    const at = spots.get(n.id)!;
    const level = levels.get(n.id) ?? 'new';
    const say = t(`insights.level.${level}`);
    return { id: n.id, type: 'concept', position: { x: at.level * 236 * (rtl ? -1 : 1), y: at.row * 104 }, data: { title: n.title, level, say, chosen: n.id === chosen, rtl }, ariaLabel: `${n.title}، ${say}` };
  }), [graph, spots, levels, chosen, t, rtl]);
  const edges = useMemo<Edge[]>(() => graph.links.map((l) => {
    const near = chosen === null || l.from_id === chosen || l.to_id === chosen;
    const contrast = l.relation === 'contrasts';
    const from = spots.get(l.from_id)!;
    const to = spots.get(l.to_id)!;
    const stacked = from.level === to.level;
    // In one column the line runs down from the upper concept.
    const [source, target] = stacked && from.row > to.row ? [l.to_id, l.from_id] : [l.from_id, l.to_id];
    return {
      id: l.id, source, target, focusable: false, ...(stacked ? { sourceHandle: 'bottom', targetHandle: 'top', type: 'straight' } : {}),
      style: { stroke: contrast ? 'var(--accent)' : 'var(--text-muted)', strokeWidth: contrast ? 2 : 1.5, strokeDasharray: l.relation === 'prerequisite' ? undefined : '5 6', opacity: near ? 0.9 : 0.18 },
      ...(l.relation === 'prerequisite' ? { markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--text-muted)' } } : {}),
    };
  }), [graph, chosen, spots]);
  return (
    <div className="h-[min(64dvh,34rem)] overflow-hidden rounded-tile border border-line bg-sunken" dir="ltr">
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodeClick={(_, n) => onChoose(n.id)} fitView fitViewOptions={{ padding: { x: '5%', top: '5%', bottom: '64px' }, maxZoom: 1.05 }} minZoom={0.25} maxZoom={1.8}
        nodesDraggable={false} nodesConnectable={false} preventScrolling={false} proOptions={{ hideAttribution: false }}
        ariaLabelConfig={{ 'controls.zoomIn.ariaLabel': t('library.readerZoomIn'), 'controls.zoomOut.ariaLabel': t('library.readerZoomOut'), 'controls.fitView.ariaLabel': t('library.tabMap') }}>
        <Background gap={28} size={1.2} color="var(--border-strong)" />
        <Controls showInteractive={false} orientation="horizontal" className="flex overflow-hidden rounded-control border border-line-strong bg-surface [&_button]:grid [&_button]:size-11 [&_button]:place-items-center [&_button]:border-e [&_button]:border-line [&_svg]:size-4 [&_svg]:fill-ink" />
      </ReactFlow>
    </div>
  );
}
