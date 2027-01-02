/** A macro of Access, row after row: which rows are carried out, and what each of them leaves on the screen. */

/** The purchases have to be less than this for the condition of the first row to hold. */
export const LIMIT = 100;
export type Action = 'MsgBox' | 'Beep' | 'OpenForm' | 'Maximize';
/** What stands in the Condition column: a test of its own, the three dots that follow the test above, or nothing. */
export type Condition = 'test' | 'dots' | 'empty';
export interface Row { id: 1 | 2 | 3 | 4; action: Action; condition: Condition }

export interface Win { name: 'database' | 'form'; full: boolean }
/** The windows lie from the back to the front, and the one in front is active. */
export interface Screen { message: boolean; beep: boolean; windows: Win[] }
/** One row that had its turn, and the screen after it. */
export interface Beat { row: Row; ran: boolean; screen: Screen }

/** What the learner can change. */
export interface Setup { buys: number; dots: boolean; swapped: boolean }
export const BUYS = [50, 100, 250] as const;
export const CASES: Setup[] = [
  { buys: 50, dots: true, swapped: false },
  { buys: 250, dots: true, swapped: false },
  { buys: 250, dots: false, swapped: false },
  { buys: 100, dots: true, swapped: true },
];

export const START: Screen = { message: false, beep: false, windows: [{ name: 'database', full: false }] };
export const active = (screen: Screen): Win => screen.windows.at(-1)!;
/** A window that fills the screen hides what is behind it, and what was opened after it lies on top. */
export const inSight = ({ windows }: Screen): Win[] => windows.slice(Math.max(0, windows.findLastIndex((w) => w.full)));

const does: Record<Action, (screen: Screen) => Screen> = {
  MsgBox: (s) => ({ ...s, message: true }),
  Beep: (s) => ({ ...s, beep: true }),
  // Access keeps its windows large once one of them fills the screen, so what is opened after it fills it as well.
  OpenForm: (s) => ({ ...s, windows: [...s.windows, { name: 'form', full: active(s).full }] }),
  Maximize: (s) => ({ ...s, windows: s.windows.map((w, i) => (i === s.windows.length - 1 ? { ...w, full: true } : w)) }),
};

export const macro = ({ dots, swapped }: Pick<Setup, 'dots' | 'swapped'>): Row[] => {
  const open: Row = { id: 3, action: 'OpenForm', condition: 'empty' };
  const large: Row = { id: 4, action: 'Maximize', condition: 'empty' };
  return [{ id: 1, action: 'MsgBox', condition: 'test' }, { id: 2, action: 'Beep', condition: dots ? 'dots' : 'empty' }, ...(swapped ? [large, open] : [open, large])];
};

/** The dots repeat the condition of the row above them, so without one they have nothing to repeat. */
export const mayStand = (rows: Row[], at: number): boolean => rows[at]!.condition !== 'dots' || (at > 0 && rows[at - 1]!.condition !== 'empty' && mayStand(rows, at - 1));

/** From the top down. A test answers for its own row and for every row with the dots under it; an empty cell asks nothing. */
export function runRows(rows: Row[], buys: number): Beat[] {
  const beats: Beat[] = [];
  let holds = true;
  let screen = START;
  for (const [i, row] of rows.entries()) {
    if (!mayStand(rows, i)) throw new RangeError(`row ${i + 1}: three dots without a condition above`);
    if (row.condition === 'test') holds = buys < LIMIT;
    const ran = row.condition === 'empty' || holds;
    if (ran) screen = does[row.action](screen);
    beats.push({ row, ran, screen });
  }
  return beats;
}
export const walk = (setup: Setup): Beat[] => runRows(macro(setup), setup.buys);
