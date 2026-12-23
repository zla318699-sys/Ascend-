import { describe, expect, it } from 'vitest';
import { join, PROGRAM, receivers, sendFrame, spanningTree, startCpu, stepCpu, type Bridge } from './models';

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
