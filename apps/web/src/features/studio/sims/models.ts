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

export type Vlans = Record<Host, number>;
/** One frame through a four-port switch. `*` is a broadcast. With VLANs the switch is several: a frame stays in the one it came in on, also when the table knows the address elsewhere. */
export function sendFrame(table: MacTable, from: Host, to: Host | '*', vlans?: Vlans): Sent {
  const learned = table[from] !== PORT[from];
  const next = { ...table, [from]: PORT[from] };
  const same = (h: Host) => !vlans || vlans[h] === vlans[from];
  const known = to === '*' || !same(to) ? undefined : next[to];
  const out = known === undefined ? HOSTS.filter((h) => h !== from && same(h)).map((h) => PORT[h]) : [known];
  return { table: next, learned, out, flooded: known === undefined };
}

// --- VLAN ---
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

// --- an Ethernet frame ---
export interface Field { id: 'preamble' | 'sfd' | 'to' | 'from' | 'tag' | 'type' | 'data' | 'pad' | 'fcs'; bytes: number }
/** What goes on the cable for `data` bytes. Short data is filled up to 46, and a tag for a trunk adds four bytes. */
export function frameOf(data: number, tagged: boolean): { fields: Field[]; size: number; onCable: number; fits: boolean } {
  const pad = Math.max(0, 46 - data);
  const fields: Field[] = [
    { id: 'preamble', bytes: 7 }, { id: 'sfd', bytes: 1 }, { id: 'to', bytes: 6 }, { id: 'from', bytes: 6 },
    ...(tagged ? [{ id: 'tag', bytes: 4 } as const] : []), { id: 'type', bytes: 2 }, { id: 'data', bytes: data }, ...(pad > 0 ? [{ id: 'pad', bytes: pad } as const] : []), { id: 'fcs', bytes: 4 },
  ];
  // The preamble only wakes the receiver, so it is not counted in the size of a frame.
  const size = fields.reduce((sum, f) => sum + (f.id === 'preamble' || f.id === 'sfd' ? 0 : f.bytes), 0);
  return { fields, size, onCable: size + 8, fits: data <= 1500 };
}

// --- the life of a port under spanning tree ---
export type PortState = 'down' | 'blocking' | 'listening' | 'learning' | 'forwarding';
export interface PortMoment { at: number; state: PortState; hears: boolean; learns: boolean; forwards: boolean }
const CAN: Record<PortState, [hears: boolean, learns: boolean, forwards: boolean]> = { down: [false, false, false], blocking: [true, false, false], listening: [true, false, false], learning: [true, true, false], forwarding: [true, true, true] };
/** From plugged in to working, in seconds, with the standard timers. `lost` adds the wait of a port that was blocked and stops hearing the root. */
export function portLife({ lost = false, delay = 15, age = 20, fast = false }: { lost?: boolean; delay?: number; age?: number; fast?: boolean } = {}): PortMoment[] {
  const moment = (at: number, state: PortState): PortMoment => { const [hears, learns, forwards] = CAN[state]; return { at, state, hears, learns, forwards }; };
  if (fast) return [moment(0, 'down'), moment(0, 'forwarding')];
  const start = lost ? age : 0;
  return [moment(0, lost ? 'blocking' : 'down'), moment(start, 'listening'), moment(start + delay, 'learning'), moment(start + 2 * delay, 'forwarding')];
}

// --- a network of switches ---
export interface Net { switches: string[]; hosts: Record<string, string>; links: [string, string][] }
export type Tables = Record<string, Record<string, string>>;
export interface Hop { round: number; from: string; to: string; why: 'known' | 'flood' }
export interface Trip { hops: Hop[]; tables: Tables; reached: string[]; storm: boolean }

const beside = (net: Net, node: string): string[] => [...net.links.filter((l) => l.includes(node)).map(([a, b]) => (a === node ? b : a)), ...Object.entries(net.hosts).filter(([, s]) => s === node).map(([h]) => h)];

/** Links that a spanning tree would leave open: the first switch by name is the root. */
export function treeOfNet(net: Net): [string, string][] {
  const root = [...net.switches].sort()[0];
  if (!root) return [];
  const open: [string, string][] = [];
  const seen = new Set([root]);
  const line = [root];
  while (line.length > 0) {
    const here = line.shift()!;
    for (const next of net.links.filter((l) => l.includes(here)).map(([a, b]) => (a === here ? b : a)).sort()) if (!seen.has(next)) { seen.add(next); line.push(next); open.push([here, next]); }
  }
  return open;
}

/** One frame through the whole network, round by round. Every switch learns where the sender is and decides alone. */
export function travel(net: Net, tables: Tables, from: string, to: string, tree: boolean): Trip {
  const live: Net = tree ? { ...net, links: treeOfNet(net) } : net;
  const next: Tables = Object.fromEntries(net.switches.map((s) => [s, { ...tables[s] }]));
  const hops: Hop[] = [];
  const reached = new Set<string>();
  let waves: { at: string; came: string }[] = [{ at: net.hosts[from] ?? '', came: from }].filter((w) => w.at);
  if (waves.length > 0) hops.push({ round: 0, from, to: waves[0]!.at, why: 'known' });
  for (let round = 1; waves.length > 0; round += 1) {
    if (round > 8) return { hops, tables: next, reached: [...reached], storm: true };
    const after: typeof waves = [];
    for (const { at, came } of waves) {
      next[at]![from] = came;
      const known = next[at]![to];
      const near = beside(live, at);
      const out = known && near.includes(known) ? (known === came ? [] : [known]) : near.filter((n) => n !== came);
      for (const n of out) {
        hops.push({ round, from: at, to: n, why: known ? 'known' : 'flood' });
        if (net.switches.includes(n)) after.push({ at: n, came: at }); else if (n === to) reached.add(n);
      }
    }
    waves = after.slice(0, 64);
  }
  return { hops, tables: next, reached: [...reached], storm: false };
}
