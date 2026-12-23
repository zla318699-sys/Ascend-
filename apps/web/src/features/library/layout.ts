interface Node { id: string; position: number }
interface Link { from_id: string; to_id: string; relation: string }
export interface Spot { level: number; row: number }
const TALLEST = 7;

/** Concepts in columns: each one stands after what it needs. Same input, same map. */
export function layoutGraph(nodes: Node[], links: Link[], tallest = TALLEST): Map<string, Spot> {
  const known = new Set(nodes.map((n) => n.id));
  const needs = links.filter((l) => l.relation === 'prerequisite' && known.has(l.from_id) && known.has(l.to_id));
  const level = new Map(nodes.map((n) => [n.id, 0]));
  // Longest path, bounded by the number of nodes so that a circle cannot run for ever.
  for (let round = 0; round < nodes.length; round += 1) {
    let changed = false;
    for (const l of needs) {
      const next = level.get(l.from_id)! + 1;
      if (next > level.get(l.to_id)! && next < nodes.length) { level.set(l.to_id, next); changed = true; }
    }
    if (!changed) break;
  }
  const columns = new Map<number, Node[]>();
  for (const n of [...nodes].sort((a, b) => a.position - b.position)) {
    const at = level.get(n.id)!;
    columns.set(at, [...(columns.get(at) ?? []), n]);
  }
  const spots = new Map<string, Spot>();
  let shift = 0;
  for (const at of [...columns.keys()].sort((a, b) => a - b)) {
    const column = columns.get(at)!;
    column.forEach((n, i) => spots.set(n.id, { level: shift + Math.floor(i / tallest), row: i % tallest }));
    shift += Math.ceil(column.length / tallest);
  }
  return spots;
}
