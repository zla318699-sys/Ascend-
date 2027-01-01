import { describe, expect, it } from 'vitest';
import { active, CASES, inSight, LIMIT, macro, mayStand, runRows, START, walk, type Row, type Setup } from './macro-run-rules';

const ran = (setup: Setup) => walk(setup).filter((b) => b.ran).map((b) => b.row.id);
const end = (setup: Setup) => { const s = walk(setup).at(-1)!.screen; return { message: s.message, beep: s.beep, windows: s.windows.map((w) => `${w.name}${w.full ? ':full' : ''}`).join(' ') }; };
const row = (id: Row['id'], action: Row['action'], condition: Row['condition']): Row => ({ id, action, condition });

describe('the four cases', () => {
  it.each([
    [0, { buys: 50, dots: true, swapped: false }, [1, 2, 3, 4], { message: true, beep: true, windows: 'database form:full' }],
    [1, { buys: 250, dots: true, swapped: false }, [3, 4], { message: false, beep: false, windows: 'database form:full' }],
    [2, { buys: 250, dots: false, swapped: false }, [2, 3, 4], { message: false, beep: true, windows: 'database form:full' }],
    [3, { buys: 100, dots: true, swapped: true }, [4, 3], { message: false, beep: false, windows: 'database:full form:full' }],
  ])('case %i', (n, setup, rows, screen) => {
    expect(CASES[n]).toEqual(setup);
    expect(ran(setup)).toEqual(rows);
    expect(end(setup)).toEqual(screen);
  });
});

describe('a macro', () => {
  it('goes from the top down, one step for each row, and leaves what came before as it was', () => {
    expect(walk(CASES[0]!).map((b) => b.row.action)).toEqual(['MsgBox', 'Beep', 'OpenForm', 'Maximize']);
    expect(walk(CASES[3]!).map((b) => b.row.action)).toEqual(['MsgBox', 'Beep', 'Maximize', 'OpenForm']);
    expect(walk(CASES[0]!).map((b) => [b.screen.message, b.screen.beep, b.screen.windows.length])).toEqual([[true, false, 1], [true, true, 1], [true, true, 2], [true, true, 2]]);
    expect(START).toEqual({ message: false, beep: false, windows: [{ name: 'database', full: false }] });
  });
  it('asks for less than the limit, and the limit itself is not less', () => {
    const first = (buys: number) => walk({ buys, dots: true, swapped: false })[0]!.ran;
    expect([LIMIT - 1, LIMIT, LIMIT + 1].map(first)).toEqual([true, false, false]);
  });
  it('carries one answer through every row with the dots, up to the first without them', () => {
    const rows = [row(1, 'MsgBox', 'test'), row(2, 'Beep', 'dots'), row(3, 'OpenForm', 'dots'), row(4, 'Maximize', 'empty')];
    expect(runRows(rows, 50).map((b) => b.ran)).toEqual([true, true, true, true]);
    expect(runRows(rows, 250).map((b) => b.ran)).toEqual([false, false, false, true]);
  });
  it('carries out a row with an empty condition either way', () => {
    for (const buys of [50, 250]) expect(walk({ buys, dots: false, swapped: false }).slice(1).every((b) => b.ran)).toBe(true);
  });
  it('makes the window large that is active at that moment', () => {
    const at = (swapped: boolean, action: string) => walk({ buys: 250, dots: true, swapped }).find((b) => b.row.action === action)!.screen;
    expect(active(START).name).toBe('database');
    expect(active(at(false, 'OpenForm'))).toEqual({ name: 'form', full: false });
    expect(active(at(false, 'Maximize'))).toEqual({ name: 'form', full: true });
    expect(active(at(true, 'Maximize'))).toEqual({ name: 'database', full: true });
    // Once a window fills the screen, what is opened after it does too.
    expect(active(at(true, 'OpenForm'))).toEqual({ name: 'form', full: true });
  });
  it('shows nothing of what lies behind a window that fills the screen', () => {
    const seen = (setup: Setup) => inSight(walk(setup).at(-1)!.screen).map((w) => w.name);
    expect(seen(CASES[1]!)).toEqual(['form']);
    expect(seen(CASES[3]!)).toEqual(['form']);
    expect(inSight(walk(CASES[1]!)[2]!.screen).map((w) => w.name)).toEqual(['database', 'form']);
  });
  it('takes no dots where no condition stands above them', () => {
    const rows = (...conditions: Row['condition'][]) => conditions.map((c, i) => row((i + 1) as Row['id'], 'Beep', c));
    expect(mayStand(rows('dots'), 0)).toBe(false);
    expect(mayStand(rows('test', 'empty', 'dots'), 2)).toBe(false);
    expect(mayStand(rows('test', 'dots', 'dots'), 2)).toBe(true);
    expect(() => runRows(rows('empty', 'dots'), 50)).toThrow(RangeError);
    // Nothing that can be set in the lab leads there.
    for (const dots of [true, false]) for (const swapped of [true, false]) { const all = macro({ dots, swapped }); expect(all.every((_, i) => mayStand(all, i))).toBe(true); }
  });
});
