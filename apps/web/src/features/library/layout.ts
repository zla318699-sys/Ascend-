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

/** The ideas that each idea leads to, one step on. */
export function leadsTo(links: Link[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const l of links) if (l.relation === 'prerequisite') out.set(l.from_id, [...(out.get(l.from_id) ?? []), l.to_id]);
  return out;
}

/** What stays in sight while some branches are folded. An idea goes only when everything that leads to it is folded or gone. */
export function inSight(nodes: { id: string }[], links: Link[], folded: ReadonlySet<string>): Set<string> {
  const known = new Set(nodes.map((n) => n.id));
  const from = new Map<string, string[]>();
  for (const l of links) if (l.relation === 'prerequisite' && known.has(l.from_id) && known.has(l.to_id)) from.set(l.to_id, [...(from.get(l.to_id) ?? []), l.from_id]);
  const seen = new Set(known);
  for (let changed = true; changed;) {
    changed = false;
    for (const [id, parents] of from) if (seen.has(id) && parents.every((p) => folded.has(p) || !seen.has(p))) { seen.delete(id); changed = true; }
  }
  return seen;
}

/** A large map opens on its first two steps, and the learner unfolds the rest. A small one is open whole. */
export function foldedAtFirst(nodes: Node[], links: Link[], many = 14): Set<string> {
  if (nodes.length <= many) return new Set();
  const spots = layoutGraph(nodes, links, nodes.length);
  return new Set([...leadsTo(links).keys()].filter((id) => (spots.get(id)?.level ?? 0) >= 1));
}

/** What must be known before this, all the way down. */
export function pathTo(id: string, links: Link[]): Set<string> {
  const seen = new Set([id]);
  const walk = (to: string) => { for (const l of links) if (l.relation === 'prerequisite' && l.to_id === to && !seen.has(l.from_id)) { seen.add(l.from_id); walk(l.from_id); } };
  walk(id);
  return seen;
}
