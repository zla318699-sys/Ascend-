import { describe, expect, it } from 'vitest';
import { join, PORT, PROGRAM, receivers, sendFrame, startCpu, stepCpu, frameOf, portLife, travel, treeOfNet, type Net } from './models';
import { spanningTree, type Bridge } from './spanning-tree';

describe('MAC learning', () => {
  it('floods an unknown address and learns where the sender is', () => {
    const first = sendFrame({}, 'A', 'B');
    expect(first).toEqual({ table: { A: 1 }, learned: true, out: [2, 3, 4], flooded: true });
  });
  it('sends to one port once the address is known, and never back where it came from', () => {
    const learned = sendFrame(sendFrame({}, 'A', 'B').table, 'B', 'A');
    expect(learned.out).toEqual([1]);
    expect(sendFrame(learned.table, 'A', 'B')).toMatchObject({ out: [2], flooded: false, learned: false });
  });
  it('keeps an unknown frame inside the VLAN it came in on, and hands nothing over to another one', () => {
    const vlans = { A: 10, B: 10, C: 20, D: 20 };
    const first = sendFrame({}, 'A', 'B', vlans);
    expect([first.flooded, first.out]).toEqual([true, [PORT.B]]);
    // C is in the table, and still out of reach: from one VLAN to another there is only a router.
    const table = { A: PORT.A, C: PORT.C };
    expect(sendFrame(table, 'A', 'C', vlans).out).toEqual([PORT.B]);
    expect(sendFrame(table, 'D', 'C', vlans).out).toEqual([PORT.C]);
    expect(sendFrame({}, 'A', '*', { A: 10, B: 20, C: 30, D: 40 }).out).toEqual([]);
  });
  it('sends a broadcast everywhere even when every address is known', () => {
    const table = { A: 1, B: 2, C: 3, D: 4 };
    expect(sendFrame(table, 'C', '*')).toMatchObject({ out: [1, 2, 4], flooded: true });
  });
});

describe('VLAN', () => {
  it('keeps a broadcast inside the VLAN of its sender', () => {
    expect(receivers({ A: 10, B: 10, C: 20, D: 20 }, 'A')).toEqual(['B']);
    expect(receivers({ A: 10, B: 20, C: 20, D: 20 }, 'A')).toEqual([]);
  });
});

describe('spanning tree', () => {
  const switches: Bridge[] = [{ id: 'SW1', priority: 32768, mac: '0A' }, { id: 'SW2', priority: 32768, mac: '0B' }, { id: 'SW3', priority: 32768, mac: '0C' }];
  it('chooses the lowest MAC when priorities are equal', () => {
    expect(spanningTree(switches, []).root).toBe('SW1');
  });
  it('lets a lower priority win over a lower MAC', () => {
    expect(spanningTree([switches[0]!, { ...switches[1]!, priority: 28672 }, switches[2]!], []).root).toBe('SW2');
  });
  it('blocks exactly one port of the triangle, on the switch with the higher bridge ID', () => {
    const { ports, blocked } = spanningTree(switches, []);
    expect(blocked).toEqual({ link: 'SW2-SW3', at: 'SW3' });
    expect(ports['SW1-SW2']).toEqual({ SW1: 'designated', SW2: 'root' });
    expect(ports['SW2-SW3']).toEqual({ SW2: 'designated', SW3: 'blocked' });
  });
  it('opens the spare path when a cable to the root fails', () => {
    const { ports, blocked } = spanningTree(switches, ['SW1-SW3']);
    expect(blocked).toBeNull();
    expect(ports['SW2-SW3']).toEqual({ SW2: 'designated', SW3: 'root' });
  });
});

describe('instruction cycle', () => {
  it('fetches, decodes and executes one instruction at a time', () => {
    let cpu = startCpu();
    expect(cpu.phase).toBe('ready');
    cpu = stepCpu(cpu);
    expect(cpu).toMatchObject({ phase: 'fetch', pc: 1, ir: PROGRAM[0] });
    cpu = stepCpu(cpu);
    expect(cpu.phase).toBe('decode');
    cpu = stepCpu(cpu);
    expect(cpu).toMatchObject({ phase: 'execute', acc: 5 });
  });
  it('adds 5 and 3, stores 8 and then stops', () => {
    let cpu = startCpu();
    for (let i = 0; i < 20; i += 1) cpu = stepCpu(cpu);
    expect(cpu).toMatchObject({ phase: 'done', acc: 8, out: 8 });
  });
});

describe('join', () => {
  const students = [{ name: 'سارة', dept: 1 }, { name: 'علي', dept: 2 }, { name: 'منى', dept: null }];
  const departments = [{ id: 1, title: 'شبكات' }, { id: 2, title: 'برمجة' }, { id: 3, title: 'صيانة' }];
  it('keeps only matching rows when it is inner', () => {
    expect(join(students, departments, 'inner')).toEqual([['سارة', 'شبكات'], ['علي', 'برمجة']]);
  });
  it('keeps every row of the first table when it is left', () => {
    expect(join(students, departments, 'left')).toEqual([['سارة', 'شبكات'], ['علي', 'برمجة'], ['منى', null]]);
  });
});

describe('an Ethernet frame', () => {
  it('is never shorter than 64 bytes and never longer than 1518, or 1522 with a tag', () => {
    expect(frameOf(10, false)).toMatchObject({ size: 64, onCable: 72 });
    expect(frameOf(10, false).fields.find((f) => f.id === 'pad')?.bytes).toBe(36);
    expect(frameOf(46, false).fields.some((f) => f.id === 'pad')).toBe(false);
    expect(frameOf(1500, false)).toMatchObject({ size: 1518, fits: true });
    expect(frameOf(1500, true).size).toBe(1522);
    expect(frameOf(1501, false).fits).toBe(false);
  });
});

describe('the life of a port', () => {
  it('takes 30 seconds from plugged in to forwarding, and 50 when the way to the root is lost', () => {
    expect(portLife().map((m) => [m.at, m.state])).toEqual([[0, 'down'], [0, 'listening'], [15, 'learning'], [30, 'forwarding']]);
    expect(portLife({ lost: true }).at(-1)).toMatchObject({ at: 50, state: 'forwarding' });
    expect(portLife({ fast: true }).at(-1)).toMatchObject({ at: 0, state: 'forwarding' });
  });
  it('learns addresses before it carries anything', () => {
    const [, listening, learning, forwarding] = portLife();
    expect([listening, learning, forwarding].map((m) => [m!.hears, m!.learns, m!.forwards])).toEqual([[true, false, false], [true, true, false], [true, true, true]]);
  });
});

describe('a network of switches', () => {
  const net: Net = { switches: ['SW1', 'SW2', 'SW3'], hosts: { A: 'SW1', B: 'SW3', C: 'SW2' }, links: [['SW1', 'SW2'], ['SW2', 'SW3']] };
  it('floods the first frame everywhere and sends the answer straight back', () => {
    const first = travel(net, {}, 'A', 'B', true);
    expect(first).toMatchObject({ reached: ['B'], storm: false });
    expect(first.hops.filter((h) => h.why === 'flood').map((h) => h.to)).toEqual(['SW2', 'SW3', 'C', 'B']);
    expect(first.tables).toEqual({ SW1: { A: 'A' }, SW2: { A: 'SW1' }, SW3: { A: 'SW2' } });
    const back = travel(net, first.tables, 'B', 'A', true);
    expect(back.hops.map((h) => h.to)).toEqual(['SW3', 'SW2', 'SW1', 'A']);
    expect(back.hops.every((h) => h.why === 'known')).toBe(true);
  });
  it('goes round for ever in a ring, and the tree stops it', () => {
    const ring: Net = { ...net, links: [...net.links, ['SW1', 'SW3']] };
    expect(travel(ring, {}, 'A', 'X', false).storm).toBe(true);
    expect(travel(ring, {}, 'A', 'B', true)).toMatchObject({ storm: false, reached: ['B'] });
    expect(treeOfNet(ring)).toHaveLength(2);
  });
  it('does not reach what is not connected', () => {
    expect(travel({ ...net, links: [['SW1', 'SW2']] }, {}, 'A', 'B', true).reached).toEqual([]);
    expect(travel({ ...net, hosts: { B: 'SW3' } }, {}, 'A', 'B', true).hops).toEqual([]);
  });
});
