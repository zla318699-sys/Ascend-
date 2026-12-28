/** How a design on paper becomes tables, and how a table that repeats itself is taken apart. */
import type { Value } from './sql';

// --- entities and relations ---
export type Relation = '1:1' | '1:N' | 'N:M';
export interface Entity { name: string; key: string; others: string[] }
export interface Column { name: string; role: 'pk' | 'fk' | 'both' | null; to?: string }
export interface Made { name: string; columns: Column[]; why: 'entity' | 'many' | 'one' | 'bridge' }

/**
 * The tables of two entities and the relation between them. The key of the one side goes to the many side; two many
 * sides need a table of their own; for one to one it may stand on either, and here it stands on the second.
 */
export function toTables(a: Entity, b: Entity, relation: Relation): Made[] {
  const own = (e: Entity): Column[] => [{ name: e.key, role: 'pk' }, ...e.others.map((name) => ({ name, role: null }))];
  if (relation === 'N:M') {
    return [{ name: a.name, columns: own(a), why: 'entity' }, { name: `${a.name}_${b.name}`, columns: [{ name: a.key, role: 'both', to: a.name }, { name: b.key, role: 'both', to: b.name }], why: 'bridge' }, { name: b.name, columns: own(b), why: 'entity' }];
  }
  return [{ name: a.name, columns: own(a), why: 'entity' }, { name: b.name, columns: [...own(b), { name: a.key, role: 'fk', to: a.name }], why: relation === '1:N' ? 'many' : 'one' }];
}

// --- normal forms ---
export interface Depends { on: string[]; gives: string[] }
export interface Sheet { name: string; columns: string[]; key: string[]; rows: Value[][] }

/** The columns that a set of columns decides, by following every dependency. */
export function closure(columns: string[], depends: Depends[]): Set<string> {
  const known = new Set(columns);
  for (let more = true; more;) { more = false; for (const d of depends) if (d.on.every((c) => known.has(c))) for (const g of d.gives) if (!known.has(g)) { known.add(g); more = true; } }
  return known;
}
const proper = (part: string[], whole: string[]) => part.length < whole.length && part.every((c) => whole.includes(c));
/** What hangs on a part of the key only: against the second normal form. */
export const partial = (key: string[], depends: Depends[]): Depends[] => depends.filter((d) => proper(d.on, key));
/** What hangs on a column that is not a key: against the third. */
export const transitive = (key: string[], depends: Depends[]): Depends[] => depends.filter((d) => !d.on.some((c) => key.includes(c)) && d.on.some((c) => closure(key, depends).has(c)));

const pick = (sheet: Sheet, name: string, columns: string[], key: string[]): Sheet => {
  const at = columns.map((c) => sheet.columns.indexOf(c));
  const seen = new Set<string>();
  return { name, columns, key, rows: sheet.rows.map((r) => at.map((i) => r[i]!)).filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }) };
};
/** Takes each of these dependencies into a table of its own and leaves its deciding columns behind as the way back. */
export function split(sheet: Sheet, depends: Depends[], names: Record<string, string>): Sheet[] {
  const moved = depends.flatMap((d) => d.gives);
  return [pick(sheet, sheet.name, sheet.columns.filter((c) => !moved.includes(c)), sheet.key), ...depends.map((d) => pick(sheet, names[d.on.join()] ?? d.on.join('_'), [...d.on, ...d.gives.filter((g) => sheet.columns.includes(g))], d.on))];
}
/** One row for each value of a cell that held a list. */
export function atomic(sheet: Sheet, column: string): Sheet {
  const at = sheet.columns.indexOf(column);
  return { ...sheet, rows: sheet.rows.flatMap((r) => String(r[at]).split('|').map((v) => r.map((x, i) => (i === at ? v : x)))) };
}
/** How many cells only say again what another row has said: the cost of a design, and where mistakes come from. */
export const repeats = (sheets: Sheet[], depends: Depends[]): number => sheets.reduce((sum, s) => sum + depends.filter((d) => [...d.on, ...d.gives].some((c) => s.columns.includes(c)) && d.on.every((c) => s.columns.includes(c))).reduce((n, d) => {
  const on = d.on.map((c) => s.columns.indexOf(c));
  const seen = new Set<string>();
  const given = d.gives.filter((g) => s.columns.includes(g)).length;
  return n + s.rows.filter((r) => { const k = JSON.stringify(on.map((i) => r[i])); if (seen.has(k)) return true; seen.add(k); return false; }).length * given;
}, 0), 0);

// --- transactions ---
export type Story = 'commit' | 'crash' | 'dirty' | 'lost';
export type Line = 'BEGIN' | 'COMMIT' | 'ROLLBACK' | 'CRASH' | 'WAIT' | `READ ${'A' | 'B'}` | `${'A' | 'B'} = ${number}`;
export interface Beat { who: 1 | 2; line: Line; disk: { A: number; B: number }; own: { 1: Partial<Record<'A' | 'B', number>>; 2: Partial<Record<'A' | 'B', number>> }; read: { 1: number | null; 2: number | null }; lock: 1 | 2 | null; note: string }

/**
 * Money that moves between two accounts, 100 and 50, while someone else looks on. `safe` is a database that keeps
 * sessions apart: nobody reads what is not committed, and a second writer waits for the first.
 */
export function bank(story: Story, safe: boolean): Beat[] {
  const beats: Beat[] = [];
  let now: Beat = { who: 1, line: 'BEGIN', disk: { A: 100, B: 50 }, own: { 1: {}, 2: {} }, read: { 1: null, 2: null }, lock: null, note: 'begin' };
  const add = (patch: Partial<Beat>) => { now = { ...now, own: { 1: { ...now.own[1] }, 2: { ...now.own[2] } }, read: { ...now.read }, disk: { ...now.disk }, ...patch }; beats.push(now); };
  const write = (who: 1 | 2, account: 'A' | 'B', value: number, note: string) => add({ who, line: `${account} = ${value}`, own: { ...now.own, [who]: { ...now.own[who], [account]: value } }, lock: who, note });
  const read = (who: 1 | 2, account: 'A' | 'B', note: string) => {
    const other = who === 1 ? 2 : 1;
    const value = now.own[who][account] ?? (safe ? undefined : now.own[other][account]) ?? now.disk[account];
    add({ who, line: `READ ${account}`, read: { ...now.read, [who]: value }, note });
  };
  const commit = (who: 1 | 2, note = 'commit') => add({ who, line: 'COMMIT', disk: { ...now.disk, ...now.own[who] }, own: { ...now.own, [who]: {} }, lock: now.lock === who ? null : now.lock, note });
  const undo = (who: 1 | 2, line: 'ROLLBACK' | 'CRASH', note: string) => add({ who, line, own: { ...now.own, [who]: {} }, lock: now.lock === who ? null : now.lock, note });
  add({});
  if (story === 'commit') { write(1, 'A', 60, 'take'); write(1, 'B', 90, 'give'); commit(1); }
  if (story === 'crash') { write(1, 'A', 60, 'take'); undo(1, 'CRASH', 'crash'); add({ who: 1, line: 'ROLLBACK', note: 'recover' }); }
  if (story === 'dirty') { write(1, 'A', 60, 'take'); add({ who: 2, line: 'BEGIN', note: 'begin2' }); read(2, 'A', safe ? 'clean' : 'dirty'); undo(1, 'ROLLBACK', safe ? 'undoSafe' : 'undoDirty'); }
  if (story === 'lost') {
    read(1, 'A', 'read1');
    add({ who: 2, line: 'BEGIN', note: 'begin2' });
    if (safe) {
      add({ who: 2, line: 'WAIT', lock: 1, note: 'wait' });
      write(1, 'A', 110, 'add10'); commit(1); read(2, 'A', 'read2after'); write(2, 'A', 130, 'add20'); commit(2, 'both');
    } else { read(2, 'A', 'read2'); write(1, 'A', 110, 'add10'); commit(1); write(2, 'A', 120, 'over'); commit(2, 'lost'); }
  }
  return beats;
}

/** What someone is asked before the next moment, with the answer that people usually confuse it with. Null where the moment decides nothing. */
export function askBank(beats: Beat[], i: number): { about: 'read' | 'disk'; account: 'A' | 'B'; options: number[]; right: number } | null {
  const now = beats[i];
  const next = beats[i + 1];
  if (!now || !next || next.line === 'BEGIN' || next.line === 'WAIT') return null;
  const about = next.line.startsWith('READ') ? 'read' : 'disk';
  const account = /^(?:READ )?B/.test(next.line) ? 'B' : 'A';
  const answer = about === 'read' ? next.read[next.who]! : next.disk[account];
  // The two numbers there are to confuse: what is on the disk, and what a session has changed and not committed.
  const options = [...new Set([now.disk[account], now.own[1][account], now.own[2][account], next.own[next.who][account], answer])].filter((n) => n !== undefined).sort((a, b) => a - b);
  return options.length < 2 ? null : { about, account, options, right: options.indexOf(answer) };
}
