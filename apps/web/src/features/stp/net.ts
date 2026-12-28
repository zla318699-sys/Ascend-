/**
 * The spanning tree lab, without a picture: three switches, three cables, and what the protocol makes of them.
 * The picture, the table and the words are all read from one `Tree`, so they cannot disagree.
 */
import { LINKS, spanningTree, type Bridge, type PortRole } from '../studio/sims/spanning-tree';

export type SwitchId = 'SW1' | 'SW2' | 'SW3';
export type LinkId = (typeof LINKS)[number];
/** `on` is the protocol itself. Without it every port sends, and there is no tree. */
export interface Net { priority: Record<SwitchId, number>; cut: LinkId | null; on: boolean }

export const SWITCHES: readonly SwitchId[] = ['SW1', 'SW2', 'SW3'];
export { LINKS };
/** The last two figures of each address. Every other one is the same, so these decide a tie. */
export const MAC: Record<SwitchId, string> = { SW1: '0A', SW2: '0B', SW3: '0C' };
export const STEP = 4096;
export const TOP = 61440;
export const START: Net = { priority: { SW1: 32768, SW2: 32768, SW3: 32768 }, cut: null, on: true };

export type LinkState = 'tree' | 'spare' | 'cut';
export interface Port { at: SwitchId; link: LinkId; to: SwitchId; role: PortRole }
export interface View {
  root: SwitchId | null;
  links: Record<LinkId, LinkState>;
  /** Every port that has a whole cable in it, switch by switch. */
  ports: Port[];
  blocked: Port | null;
}

export const ends = (link: LinkId) => link.split('-') as [SwitchId, SwitchId];
export const bridgeId = (net: Net, id: SwitchId) => `${net.priority[id]}:${MAC[id]}`;

export function look(net: Net): View {
  const bridges: Bridge[] = SWITCHES.map((id) => ({ id, priority: net.priority[id], mac: MAC[id] }));
  const tree = spanningTree(bridges, net.cut ? [net.cut] : []);
  const ports = SWITCHES.flatMap((at) => LINKS.filter((l) => l !== net.cut && ends(l).includes(at)).map((link): Port => {
    const [a, b] = ends(link);
    return { at, link, to: a === at ? b : a, role: net.on ? tree.ports[link]![at]! : 'designated' };
  }));
  const blocked = ports.find((p) => p.role === 'blocked') ?? null;
  const links = Object.fromEntries(LINKS.map((l) => [l, l === net.cut ? 'cut' : l === blocked?.link ? 'spare' : 'tree'])) as Record<LinkId, LinkState>;
  return { root: net.on ? (tree.root as SwitchId) : null, links, ports, blocked };
}

/** Priorities go in steps of 4096, because the last twelve bits hold the number of the VLAN. */
export function withPriority(net: Net, id: SwitchId, by: 1 | -1): Net {
  const next = Math.min(TOP, Math.max(0, net.priority[id] + by * STEP));
  return next === net.priority[id] ? net : { ...net, priority: { ...net.priority, [id]: next } };
}

/** One cable at a time: with two of them gone a switch would be alone, and there would be no tree to look at. */
export const withCut = (net: Net, link: LinkId): Net => ({ ...net, cut: net.cut === link ? null : link });

/** One cable that a copy of a broadcast crosses. `at` counts the cables behind it; what comes to a stopped port is thrown away. */
export interface Hop { link: LinkId; from: SwitchId; to: SwitchId; at: number; kept: boolean }

/** A broadcast goes out of every open port but the one it came in by. In a tree it ends. In a ring it does not, so `most` ends it here. */
export function flood(view: View, from: SwitchId, most = 6): Hop[] {
  const open = view.ports.filter((p) => p.role !== 'blocked');
  const hops: Hop[] = [];
  let front = open.filter((p) => p.at === from);
  for (let at = 0; front.length > 0 && at < most; at += 1) {
    const now = front.map((p): Hop => ({ link: p.link, from: p.at, to: p.to, at, kept: open.some((q) => q.at === p.to && q.link === p.link) }));
    hops.push(...now);
    front = now.filter((h) => h.kept).flatMap((h) => open.filter((p) => p.at === h.to && p.link !== h.link));
  }
  return hops;
}

/** Which way the root's messages run along a cable. They reach a blocked port as well: that is how it knows when to wake. */
export function away(view: View, link: LinkId): [SwitchId, SwitchId] | null {
  const from = view.root && view.ports.find((p) => p.link === link && p.role === 'designated');
  return from ? [from.at, from.to] : null;
}

/** What the learner is asked before the answer is shown. */
export type Question = { kind: 'root'; right: SwitchId } | { kind: 'blocked'; right: boolean };
export function ask(before: Net, after: Net): Question | null {
  if (!after.on) return null;
  if (before.cut !== after.cut) return { kind: 'blocked', right: look(after).blocked !== null };
  if (SWITCHES.some((id) => before.priority[id] !== after.priority[id])) return { kind: 'root', right: look(after).root! };
  return null;
}
