/** One row of a sheet and one formula over it: which cells the formula takes, what it makes of them, and what comes out. */
export const CELLS = ['A2', 'B2', 'C2', 'D2', 'E2', 'F2'] as const;
export const OPENING: number[] = [6, 8, 3, 1, 5, 7];
export const FUNCTIONS = ['SUM', 'AVERAGE', 'MAX', 'MIN', 'COUNT'] as const;
export type Fn = (typeof FUNCTIONS)[number];
export type Sign = ':' | ';';
export interface Call { fn: Fn; from: number; sign: Sign; to: number }
/** =IF(SUM(A2:F2)/MIN(A2:C2)=target;1;0). Only the target can be changed. */
export interface Test { target: number }
export type Formula = Call | Test;
/** With the smallest at 1 and all others at 9, the sum is 46 times the smallest. No six digits get past that. */
export const LARGEST = 46;

const call = (fn: Fn, from: number, sign: Sign, to: number): Call => ({ fn, from, sign, to });
const [WHOLE, LEAST] = [call('SUM', 0, ':', 5), call('MIN', 0, ':', 2)];
export const CASES: Formula[] = [
  WHOLE, call('SUM', 0, ';', 3), call('AVERAGE', 0, ':', 5), call('AVERAGE', 0, ';', 3),
  call('MAX', 0, ':', 5), call('MAX', 0, ';', 5), call('MIN', 0, ':', 5), call('MIN', 0, ';', 5), { target: 10 },
];

export const isTest = (f: Formula): f is Test => 'target' in f;
const nameOf = (c: Call) => `${c.fn}(${CELLS[c.from]}${c.sign}${CELLS[c.to]})`;
export const textOf = (f: Formula) => (isTest(f) ? `=IF(${nameOf(WHOLE)}/${nameOf(LEAST)}=${f.target};1;0)` : `=${nameOf(f)}`);
export const flipped = (c: Call): Call => ({ ...c, sign: c.sign === ':' ? ';' : ':' });
export const raise = (cells: number[], at: number) => cells.map((v, i) => (i === at ? (v + 1) % 10 : v));

/** A colon takes every cell from one to the other, a semicolon the two that are written. */
export function taken({ from, sign, to }: Call): number[] {
  if (sign === ';') return [from, to];
  const first = Math.min(from, to);
  return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => first + i);
}
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const WORK: Record<Fn, (values: number[]) => number> = { SUM: sum, AVERAGE: (v) => sum(v) / v.length, MAX: (v) => Math.max(...v), MIN: (v) => Math.min(...v), COUNT: (v) => v.length };
const resultOf = (c: Call, cells: number[]) => WORK[c.fn](taken(c).map((i) => cells[i]!));

/** Null where a sheet has an error instead of a number: a division by zero. */
export function valueOf(f: Formula, cells: number[]): number | null {
  if (!isTest(f)) return resultOf(f, cells);
  const least = resultOf(LEAST, cells);
  return least === 0 ? null : resultOf(WHOLE, cells) === f.target * least ? 1 : 0;
}

export const round = (value: number) => Math.round(value * 100) / 100;
export const shown = (value: number | null) => (value === null ? '#DIV/0!' : String(round(value)));
export const equals = (left: string, value: number | null) => `${left} ${value === null || round(value) === value ? '=' : '≈'} ${shown(value)}`;

export interface Beat {
  kind: 'written' | 'cells' | 'work' | 'inner' | 'test' | 'result';
  /** The cells that take part now, and the one of them that MAX or MIN picks. */
  lit: number[];
  pick: number | null;
  /** The arithmetic as it would be written on paper. */
  line: string | null;
  value: number | null;
}
const pickOf = (c: Call, cells: number[]) => (c.fn === 'MAX' || c.fn === 'MIN' ? taken(c).find((i) => cells[i] === resultOf(c, cells))! : null);
function written(c: Call, cells: number[]): string {
  const values = taken(c).map((i) => cells[i]!);
  const value = resultOf(c, cells);
  if (c.fn === 'SUM') return equals(values.join(' + '), value);
  if (c.fn === 'AVERAGE') return equals(`(${values.join(' + ')}) / ${values.length} = ${sum(values)} / ${values.length}`, value);
  return equals(`${c.fn}(${values.join('; ')})`, value);
}

/** Everything that happens from the formula as it stands to the number in its cell. */
export function walk(f: Formula, cells: number[]): Beat[] {
  const start: Beat = { kind: 'written', lit: [], pick: null, line: null, value: null };
  const end = valueOf(f, cells);
  if (isTest(f)) {
    const [whole, least] = [resultOf(WHOLE, cells), resultOf(LEAST, cells)];
    const ratio = least === 0 ? null : whole / least;
    const inner = (c: Call, value: number): Beat => ({ kind: 'inner', lit: taken(c), pick: pickOf(c, cells), line: equals(nameOf(c), value), value });
    return [start, inner(WHOLE, whole), inner(LEAST, least), { ...start, kind: 'test', line: equals(`${whole} / ${least}`, ratio), value: ratio }, { ...start, kind: 'result', value: end }];
  }
  const lit = taken(f);
  const pick = pickOf(f, cells);
  return [start, { ...start, kind: 'cells', lit }, { kind: 'work', lit, pick, line: written(f, cells), value: end }, { kind: 'result', lit, pick, line: null, value: end }];
}
