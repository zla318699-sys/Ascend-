/**
 * A processor small enough to watch: one accumulator, a memory of 32 cells, and every trip over the buses as a step of
 * its own. Its words are the textbook's: MAR and MDR stand between the processor and the buses.
 */
export const OPS = ['LOAD', 'STORE', 'ADD', 'SUB', 'JMP', 'JZ', 'OUT', 'HALT'] as const;
export type Op = (typeof OPS)[number];
export const CELLS = 32;
export interface Instruction { op: Op; value: number | null; direct: boolean; text: string }
export type Problem = { line: number; kind: 'word' | 'value' | 'range' | 'extra' | 'length'; word: string };

const NEEDS: Record<Op, boolean> = { LOAD: true, STORE: true, ADD: true, SUB: true, JMP: true, JZ: true, OUT: false, HALT: false };

/** Reads a program: one instruction on each line, `;` starts a remark, `#5` is the number 5 and `20` is cell 20. */
export function readProgram(source: string): { program: Instruction[]; problem: Problem | null } {
  const program: Instruction[] = [];
  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const text = lines[i]!.split(';')[0]!.trim();
    if (!text) continue;
    const [word = '', value, ...rest] = text.split(/\s+/);
    const op = word.toUpperCase() as Op;
    const fail = (kind: Problem['kind'], bad: string) => ({ program, problem: { line: i + 1, kind, word: bad } });
    if (!OPS.includes(op)) return fail('word', word);
    if (rest.length > 0 || (!NEEDS[op] && value !== undefined)) return fail('extra', rest[0] ?? value ?? '');
    if (!NEEDS[op]) { program.push({ op, value: null, direct: false, text: op }); continue; }
    const direct = value?.startsWith('#') ?? false;
    const number = Number(direct ? value!.slice(1) : value);
    if (value === undefined || !/^#?-?\d+$/.test(value) || (direct && !['LOAD', 'ADD', 'SUB'].includes(op))) return fail('value', value ?? '');
    if (!direct && (number < 0 || number >= CELLS)) return fail('range', value);
    program.push({ op, value: number, direct, text: `${op} ${value}` });
    if (program.length > 16) return fail('length', '');
  }
  return { program, problem: null };
}

export type Phase = 'start' | 'ask' | 'fetch' | 'decode' | 'reach' | 'read' | 'compute' | 'write' | 'jump' | 'stay' | 'out' | 'halt' | 'endless';
export interface Moment {
  phase: Phase;
  pc: number; mar: number | null; mdr: string; ir: string; acc: number; zero: boolean;
  memory: Record<number, number>;
  out: number[];
  bus: { address: number | null; data: string | null; control: 'READ' | 'WRITE' | null; to: 'cpu' | 'memory' };
  /** The cell that takes part, if one does. */
  cell: number | null;
}

const LONGEST = 420;
/** Every moment of a run, from the first fetch to the halt. A program that never ends is stopped and says so. */
export function runCpu(program: Instruction[], data: Record<number, number>): Moment[] {
  const quiet: Moment['bus'] = { address: null, data: null, control: null, to: 'memory' };
  const run: Moment[] = [{ phase: 'start', pc: 0, mar: null, mdr: '', ir: '', acc: 0, zero: true, memory: { ...data }, out: [], bus: quiet, cell: null }];
  const add = (patch: Partial<Moment>) => { run.push({ ...run.at(-1)!, bus: quiet, cell: null, ...patch }); };
  while (run.length < LONGEST) {
    const { pc } = run.at(-1)!;
    const next = program[pc];
    if (!next) { add({ phase: 'halt' }); return run; }
    add({ phase: 'ask', mar: pc, cell: pc, bus: { address: pc, data: null, control: 'READ', to: 'memory' } });
    add({ phase: 'fetch', mdr: next.text, ir: next.text, pc: pc + 1, cell: pc, bus: { address: pc, data: next.text, control: 'READ', to: 'cpu' } });
    add({ phase: 'decode' });
    const now = run.at(-1)!;
    const at = next.value ?? 0;
    if (next.op === 'HALT') { add({ phase: 'halt' }); return run; }
    if (next.op === 'OUT') { add({ phase: 'out', out: [...now.out, now.acc] }); continue; }
    if (next.op === 'JMP') { add({ phase: 'jump', pc: at }); continue; }
    if (next.op === 'JZ') { add(now.zero ? { phase: 'jump', pc: at } : { phase: 'stay' }); continue; }
    if (next.op === 'STORE') { add({ phase: 'write', mar: at, mdr: String(now.acc), cell: at, memory: { ...now.memory, [at]: now.acc }, bus: { address: at, data: String(now.acc), control: 'WRITE', to: 'memory' } }); continue; }
    let operand = at;
    if (!next.direct) {
      operand = now.memory[at] ?? 0;
      add({ phase: 'reach', mar: at, cell: at, bus: { address: at, data: null, control: 'READ', to: 'memory' } });
      add({ phase: 'read', mdr: String(operand), cell: at, bus: { address: at, data: String(operand), control: 'READ', to: 'cpu' } });
    }
    const acc = next.op === 'LOAD' ? operand : next.op === 'ADD' ? now.acc + operand : now.acc - operand;
    add({ phase: 'compute', acc, zero: acc === 0 });
  }
  run.push({ ...run.at(-1)!, phase: 'endless', bus: quiet, cell: null });
  return run;
}

export const SAMPLES = {
  sum: { source: 'LOAD 20   ; first number\nADD 21    ; second number\nSTORE 22  ; keep the result\nOUT\nHALT', data: { 20: 7, 21: 5 } },
  countdown: { source: 'LOAD 20\nOUT\nSUB #1\nJZ 6\nJMP 1\nHALT\nOUT\nHALT', data: { 20: 3 } },
  difference: { source: 'LOAD 20\nSUB 21\nJZ 5\nOUT\nHALT\nLOAD #0\nOUT\nHALT', data: { 20: 9, 21: 9 } },
} as const;
