import { describe, expect, it } from 'vitest';
import { readProgram, runCpu, SAMPLES } from './cpu';

const run = (source: string, data: Record<number, number> = {}) => runCpu(readProgram(source).program, data);
const phases = (source: string, data?: Record<number, number>) => run(source, data).map((m) => m.phase);

describe('a small processor', () => {
  it('fetches, decodes and carries out each instruction, with every trip over the buses', () => {
    expect(phases('LOAD 20\nHALT', { 20: 7 })).toEqual(['start', 'ask', 'fetch', 'decode', 'reach', 'read', 'compute', 'ask', 'fetch', 'decode', 'halt']);
    const [, ask, fetch, decode, reach, read] = run('LOAD 20\nHALT', { 20: 7 });
    expect(ask).toMatchObject({ mar: 0, bus: { address: 0, control: 'READ' } });
    // The counter moves on during the fetch, before anyone knows what the instruction is.
    expect(fetch).toMatchObject({ ir: 'LOAD 20', pc: 1, bus: { data: 'LOAD 20', to: 'cpu' } });
    expect(decode!.bus).toMatchObject({ address: null, data: null, control: null });
    expect(reach!.bus).toMatchObject({ address: 20, control: 'READ', to: 'memory' });
    expect(read!.bus).toMatchObject({ data: '7', to: 'cpu' });
  });
  it('writes with the address and the data going out together', () => {
    const write = run('LOAD #4\nSTORE 22\nHALT').find((m) => m.phase === 'write')!;
    expect(write).toMatchObject({ mar: 22, mdr: '4', memory: { 22: 4 }, bus: { address: 22, data: '4', control: 'WRITE', to: 'memory' } });
  });
  it('gives the right answers in its samples', () => {
    const end = (s: keyof typeof SAMPLES) => run(SAMPLES[s].source, SAMPLES[s].data).at(-1)!;
    expect(end('sum')).toMatchObject({ acc: 12, out: [12], memory: { 20: 7, 21: 5, 22: 12 } });
    expect(end('countdown').out).toEqual([3, 2, 1, 0]);
    expect(end('difference').out).toEqual([0]);
  });
  it('needs no trip to memory for a number inside the instruction', () => { expect(phases('LOAD #5\nHALT')).not.toContain('reach'); });
  it('jumps only when the last result was zero', () => {
    expect(phases('LOAD #1\nJZ 0\nHALT')).toContain('stay');
    expect(run('LOAD #0\nJZ 3\nOUT\nHALT').at(-1)!.out).toEqual([]);
  });
  it('stops a program that would never end, and one that runs off its end', () => {
    expect(run('JMP 0').at(-1)!.phase).toBe('endless');
    expect(run('LOAD #1').at(-1)!.phase).toBe('halt');
  });
  it('says what is wrong with a line, and where', () => {
    expect(readProgram('LOAD 20\nMOVE 3').problem).toEqual({ line: 2, kind: 'word', word: 'MOVE' });
    expect(readProgram('ADD').problem).toMatchObject({ line: 1, kind: 'value' });
    expect(readProgram('LOAD 99').problem).toMatchObject({ kind: 'range', word: '99' });
    expect(readProgram('STORE #3').problem).toMatchObject({ kind: 'value' });
    expect(readProgram('HALT 3').problem).toMatchObject({ kind: 'extra', word: '3' });
    expect(readProgram('\n ; only a remark\nload 20').program).toEqual([{ op: 'LOAD', value: 20, direct: false, text: 'LOAD 20' }]);
  });
});
