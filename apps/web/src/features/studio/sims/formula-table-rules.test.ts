import { describe, expect, it } from 'vitest';
import { CASES, equals, flipped, FUNCTIONS, OPENING, raise, shown, taken, textOf, valueOf, walk, type Call, type Fn, type Sign } from './formula-table-rules';

const call = (fn: Fn, from: number, sign: Sign, to: number): Call => ({ fn, from, sign, to });

describe('the cases of the lab', () => {
  it('come out as they are printed', () => {
    expect(CASES.map((f) => [textOf(f), valueOf(f, OPENING)])).toEqual([
      ['=SUM(A2:F2)', 30], ['=SUM(A2;D2)', 7],
      ['=AVERAGE(A2:F2)', 5], ['=AVERAGE(A2;D2)', 3.5],
      ['=MAX(A2:F2)', 8], ['=MAX(A2;F2)', 7],
      ['=MIN(A2:F2)', 1], ['=MIN(A2;F2)', 6],
      ['=IF(SUM(A2:F2)/MIN(A2:C2)=10;1;0)', 1],
    ]);
  });
  it('answer the question: with the other sign the largest is 7, because B2 drops out', () => {
    const other = flipped(call('MAX', 0, ':', 5));
    expect(textOf(other)).toBe('=MAX(A2;F2)');
    expect(valueOf(other, OPENING)).toBe(7);
    expect(taken(other)).not.toContain(1);
  });
});

describe('which cells a formula takes', () => {
  it('a colon takes all from the first to the second, also when written the other way round', () => {
    expect(taken(call('SUM', 1, ':', 4))).toEqual([1, 2, 3, 4]);
    expect(taken(call('SUM', 4, ':', 1))).toEqual([1, 2, 3, 4]);
  });
  it('a semicolon takes the two that are written', () => { expect(taken(call('SUM', 4, ';', 1))).toEqual([4, 1]); });
  it('the sign turns into the other, and back', () => { const c = call('MIN', 0, ';', 3); expect(flipped(c).sign).toBe(':'); expect(flipped(flipped(c))).toEqual(c); });
});

describe('what a function makes of them', () => {
  const of = (fn: Fn) => valueOf(call(fn, 0, ':', 2), [4, 9, 2, 0, 0, 0]);
  it('sum, mean, largest, smallest and how many', () => { expect(FUNCTIONS.map(of)).toEqual([15, 5, 9, 2, 3]); });
  it('counts a zero as a value', () => { expect(valueOf(call('COUNT', 0, ':', 5), [0, 0, 0, 0, 0, 0])).toBe(6); });
});

describe('IF', () => {
  const test = { target: 10 };
  it('takes the first answer when the condition holds, and the last when it does not', () => {
    expect(valueOf(test, OPENING)).toBe(1);
    expect(valueOf({ target: 9 }, OPENING)).toBe(0);
    expect(valueOf(test, [7, 8, 3, 1, 5, 7])).toBe(0);
  });
  it('works out the functions first, then the condition, then the answer', () => {
    const beats = walk(test, OPENING);
    expect(beats.map((b) => b.kind)).toEqual(['written', 'inner', 'inner', 'test', 'result']);
    expect(beats.map((b) => b.value)).toEqual([null, 30, 3, 10, 1]);
    expect(beats.map((b) => b.line)).toEqual([null, 'SUM(A2:F2) = 30', 'MIN(A2:C2) = 3', '30 / 3 = 10', null]);
    expect(beats[2]).toMatchObject({ lit: [0, 1, 2], pick: 2 });
  });
  it('has no answer when the smallest is zero', () => {
    const beats = walk(test, [6, 0, 3, 1, 5, 7]);
    expect(beats.slice(2).map((b) => b.value)).toEqual([0, null, null]);
    expect(beats[3]!.line).toBe('22 / 0 = #DIV/0!');
  });
});

describe('the steps of a function', () => {
  const line = (fn: Fn, cells = OPENING) => walk(call(fn, 0, ':', 5), cells)[2]!.line;
  it('the formula, its cells, the arithmetic, the result', () => {
    const beats = walk(call('SUM', 0, ';', 3), OPENING);
    expect(beats.map((b) => [b.kind, b.lit, b.value])).toEqual([['written', [], null], ['cells', [0, 3], null], ['work', [0, 3], 7], ['result', [0, 3], 7]]);
    expect(beats[2]!.line).toBe('6 + 1 = 7');
  });
  it('the arithmetic is written out', () => {
    expect(line('SUM')).toBe('6 + 8 + 3 + 1 + 5 + 7 = 30');
    expect(line('AVERAGE')).toBe('(6 + 8 + 3 + 1 + 5 + 7) / 6 = 30 / 6 = 5');
    expect(line('AVERAGE', [7, 8, 3, 1, 5, 7])).toBe('(7 + 8 + 3 + 1 + 5 + 7) / 6 = 31 / 6 ≈ 5.17');
    expect(line('MAX')).toBe('MAX(6; 8; 3; 1; 5; 7) = 8');
    expect(line('COUNT')).toBe('COUNT(6; 8; 3; 1; 5; 7) = 6');
  });
  it('the largest and the smallest come from one cell, the first of equals', () => {
    const pick = (fn: Fn, cells = OPENING) => walk(call(fn, 0, ':', 5), cells)[2]!.pick;
    expect([pick('MAX'), pick('MIN'), pick('SUM')]).toEqual([1, 3, null]);
    expect(pick('MAX', [6, 8, 8, 1, 5, 7])).toBe(1);
  });
});

describe('numbers', () => {
  it('a cell goes up by one, and from 9 back to 0', () => { expect(raise([6, 9], 0)).toEqual([7, 9]); expect(raise([6, 9], 1)).toEqual([6, 0]); });
  it('are shown with two places at most, and a rounded one says so', () => {
    expect([3.5, 8 / 3, 30, null].map(shown)).toEqual(['3.5', '2.67', '30', '#DIV/0!']);
    expect([equals('7 / 2', 3.5), equals('8 / 3', 8 / 3)]).toEqual(['7 / 2 = 3.5', '8 / 3 ≈ 2.67']);
  });
});
