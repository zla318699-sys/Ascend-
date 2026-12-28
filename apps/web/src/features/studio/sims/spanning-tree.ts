/** Spanning tree on a triangle of equal links. The simulation and the lab of a lesson both read it from here. */
export interface Bridge { id: string; priority: number; mac: string }
export type PortRole = 'root' | 'designated' | 'blocked';
export interface Tree { root: string; ports: Record<string, Record<string, PortRole>>; blocked: { link: string; at: string } | null }
export const LINKS = ['SW1-SW2', 'SW1-SW3', 'SW2-SW3'] as const;

const lower = (a: Bridge, b: Bridge) => a.priority - b.priority || a.mac.localeCompare(b.mac);

export function spanningTree(switches: Bridge[], broken: string[]): Tree {
  const order = [...switches].sort(lower);
  const root = order[0]!;
  const rank = new Map(order.map((b, i) => [b.id, i]));
  const live = LINKS.filter((l) => !broken.includes(l)).map((l) => l.split('-') as [string, string]);
  const cost = new Map<string, number>([[root.id, 0]]);
  for (let round = 0; round < switches.length; round += 1) {
    for (const [a, b] of live) {
      for (const [near, far] of [[a, b], [b, a]] as const) {
        const through = cost.get(near);
        if (through !== undefined && through + 1 < (cost.get(far) ?? Infinity)) cost.set(far, through + 1);
      }
    }
  }
  const ports: Tree['ports'] = Object.fromEntries(live.map(([a, b]) => [`${a}-${b}`, {}]));
  // Each other switch keeps its cheapest way to the root; a tie goes to the neighbour with the lower bridge ID.
  for (const bridge of switches) {
    if (bridge.id === root.id) continue;
    const best = live
      .filter((l) => l.includes(bridge.id))
      .map((l) => ({ link: l.join('-'), other: l[0] === bridge.id ? l[1] : l[0] }))
      .filter((x) => cost.has(x.other))
      .sort((x, y) => cost.get(x.other)! - cost.get(y.other)! || rank.get(x.other)! - rank.get(y.other)!)[0];
    if (best) ports[best.link]![bridge.id] = 'root';
  }
  let blocked: Tree['blocked'] = null;
  for (const [a, b] of live) {
    const link = `${a}-${b}`;
    const winner = (cost.get(a) ?? Infinity) - (cost.get(b) ?? Infinity) || rank.get(a)! - rank.get(b)!;
    const [near, far] = winner <= 0 ? [a, b] : [b, a];
    ports[link]![near] ??= 'designated';
    if (!ports[link]![far]) {
      ports[link]![far] = 'blocked';
      blocked = { link, at: far };
    }
  }
  return { root: root.id, ports, blocked };
}
