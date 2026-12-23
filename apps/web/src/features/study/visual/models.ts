/**
 * What the simulations compute. No drawing here, so each rule can be tested
 * against the textbook.
 */

// --- MAC learning ---
export const HOSTS = ['A', 'B', 'C', 'D'] as const;
export type Host = (typeof HOSTS)[number];
export const PORT: Record<Host, number> = { A: 1, B: 2, C: 3, D: 4 };
export type MacTable = Partial<Record<Host, number>>;
export interface Sent { table: MacTable; learned: boolean; out: number[]; flooded: boolean }

/** One frame through a four-port switch. `*` is a broadcast. */
export function sendFrame(table: MacTable, from: Host, to: Host | '*'): Sent {
  const learned = table[from] !== PORT[from];
  const next = { ...table, [from]: PORT[from] };
  const known = to === '*' ? undefined : next[to];
  const out = known === undefined ? HOSTS.map((h) => PORT[h]).filter((p) => p !== PORT[from]) : [known];
  return { table: next, learned, out, flooded: known === undefined };
}

// --- VLAN ---
export type Vlans = Record<Host, number>;
export const receivers = (vlans: Vlans, from: Host): Host[] => HOSTS.filter((h) => h !== from && vlans[h] === vlans[from]);

// --- spanning tree on a triangle of equal links ---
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

// --- instruction cycle ---
export const PROGRAM = ['LOAD 5', 'ADD 3', 'STORE'] as const;
export interface Cpu { phase: 'ready' | 'fetch' | 'decode' | 'execute' | 'done'; pc: number; ir: string; acc: number; out: number | null }
export const startCpu = (): Cpu => ({ phase: 'ready', pc: 0, ir: '', acc: 0, out: null });

export function stepCpu(cpu: Cpu): Cpu {
  switch (cpu.phase) {
    case 'ready':
    case 'execute': {
      const next = PROGRAM[cpu.pc];
      return next ? { ...cpu, phase: 'fetch', ir: next, pc: cpu.pc + 1 } : { ...cpu, phase: 'done' };
    }
    case 'fetch':
      return { ...cpu, phase: 'decode' };
    case 'decode': {
      const [operation, value] = cpu.ir.split(' ');
      if (operation === 'LOAD') return { ...cpu, phase: 'execute', acc: Number(value) };
      if (operation === 'ADD') return { ...cpu, phase: 'execute', acc: cpu.acc + Number(value) };
      return { ...cpu, phase: 'execute', out: cpu.acc };
    }
    default:
      return cpu;
  }
}

// --- join ---
export interface Student { name: string; dept: number | null }
export interface Department { id: number; title: string }

export function join(students: Student[], departments: Department[], kind: 'inner' | 'left'): [string, string | null][] {
  const titles = new Map(departments.map((d) => [d.id, d.title]));
  return students
    .map((s): [string, string | null] => [s.name, s.dept === null ? null : titles.get(s.dept) ?? null])
    .filter(([, title]) => kind === 'left' || title !== null);
}
