import { describe, expect, it } from 'vitest';
import { LINKS, SWITCHES, START, STEP, TOP, ask, away, bridgeId, flood, look, withCut, withPriority, type Net, type SwitchId } from './net';

const set = (SW1: number, SW2: number, SW3: number, cut: Net['cut'] = null): Net => ({ priority: { SW1, SW2, SW3 }, cut, on: true });
const role = (net: Net, at: SwitchId, to: SwitchId) => look(net).ports.find((p) => p.at === at && p.to === to)?.role;

describe('three known networks', () => {
  it('with equal priorities the lowest address is the root, and the highest one stops a port', () => {
    const view = look(START);
    expect(view.root).toBe('SW1');
    expect(view.links).toEqual({ 'SW1-SW2': 'tree', 'SW1-SW3': 'tree', 'SW2-SW3': 'spare' });
    expect(view.blocked).toMatchObject({ at: 'SW3', to: 'SW2' });
    expect([role(START, 'SW2', 'SW1'), role(START, 'SW3', 'SW1'), role(START, 'SW2', 'SW3')]).toEqual(['root', 'root', 'designated']);
  });
  it('a lower priority wins, even with a higher address', () => {
    const net = set(32768, 32768, 28672);
    expect(look(net).root).toBe('SW3');
    expect(look(net).blocked).toMatchObject({ link: 'SW1-SW2', at: 'SW2' });
  });
  it('when a cable of the tree is cut, the spare one takes over and no port is stopped', () => {
    const net = withCut(START, 'SW1-SW3');
    expect(look(net).links).toEqual({ 'SW1-SW2': 'tree', 'SW1-SW3': 'cut', 'SW2-SW3': 'tree' });
    expect(look(net).blocked).toBeNull();
    expect(role(net, 'SW3', 'SW2')).toBe('root');
  });
});

describe('at the edges', () => {
  it('priorities stay between 0 and 61440 and move by 4096', () => {
    expect(withPriority(START, 'SW2', -1).priority.SW2).toBe(32768 - STEP);
    const low = set(0, 0, 0);
    expect(withPriority(low, 'SW1', -1)).toBe(low);
    expect(look(low).root).toBe('SW1');
    const high = set(TOP, TOP, TOP);
    expect(withPriority(high, 'SW3', 1)).toBe(high);
    expect(bridgeId(high, 'SW3')).toBe('61440:0C');
  });
  it('whatever the numbers and the cable, there is one root, every switch is reached and no loop is left', () => {
    const some = [0, 28672, 32768, TOP];
    for (const a of some) for (const b of some) for (const c of some) for (const cut of [null, ...LINKS]) {
      const view = look(set(a, b, c, cut));
      const open = LINKS.filter((l) => view.links[l] === 'tree');
      expect(open).toHaveLength(2);
      expect(view.ports.filter((p) => p.role === 'root').map((p) => p.at).sort()).toEqual(SWITCHES.filter((s) => s !== view.root));
      expect(view.ports.filter((p) => p.role === 'blocked')).toHaveLength(cut ? 0 : 1);
      expect(view.ports.filter((p) => p.at === view.root).every((p) => p.role === 'designated')).toBe(true);
      for (const l of LINKS) expect(away(view, l) === null).toBe(l === cut);
    }
  });
});

describe('a broadcast', () => {
  it('reaches every switch once, and is thrown away at the stopped port', () => {
    const hops = flood(look(START), 'SW1');
    expect(hops.map((h) => [h.at, h.from, h.to, h.kept])).toEqual([[0, 'SW1', 'SW2', true], [0, 'SW1', 'SW3', true], [1, 'SW2', 'SW3', false]]);
  });
  it('goes round for ever without the protocol, one copy each way', () => {
    const view = look({ ...START, on: false });
    expect(view.root).toBeNull();
    expect(view.links['SW2-SW3']).toBe('tree');
    const hops = flood(view, 'SW1', 30);
    expect(hops).toHaveLength(60);
    expect(hops.filter((h) => h.at === 3).map((h) => h.to).sort()).toEqual(['SW2', 'SW3']);
  });
  it('ends in every tree', () => {
    for (const cut of [null, ...LINKS]) for (const from of SWITCHES) {
      const hops = flood(look(set(32768, 28672, 32768, cut)), from, 50);
      expect(hops.filter((h) => h.kept).map((h) => h.to).sort()).toEqual(SWITCHES.filter((s) => s !== from));
      expect(hops.length).toBeLessThan(5);
    }
  });
});

describe('the question before the answer', () => {
  it('asks for the root when a priority changed, and about a stopped port when a cable did', () => {
    expect(ask(START, withPriority(START, 'SW2', -1))).toEqual({ kind: 'root', right: 'SW2' });
    expect(ask(START, withPriority(START, 'SW2', 1))).toEqual({ kind: 'root', right: 'SW1' });
    expect(ask(START, withCut(START, 'SW2-SW3'))).toEqual({ kind: 'blocked', right: false });
    expect(ask(withCut(START, 'SW2-SW3'), START)).toEqual({ kind: 'blocked', right: true });
    expect(ask(START, START)).toBeNull();
  });
});
