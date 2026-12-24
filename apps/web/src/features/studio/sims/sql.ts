/**
 * A small SELECT that runs in the open: it reads the query, then carries it out in the order a database reasons in
 * (FROM, JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT), and keeps the table as it stood after each part.
 * NULL follows the standard: a comparison with it is neither true nor false.
 */
export type Value = string | number | null;
export interface Table { name: string; columns: string[]; rows: Value[][] }
export type StageId = 'from' | 'join' | 'where' | 'group' | 'having' | 'select' | 'distinct' | 'order' | 'limit';
export interface Stage { id: StageId; text: string; columns: string[]; rows: Value[][]; /** Rows that this part takes away. They are shown one last time. */ gone: number[]; count: number }
export class SqlError extends Error {
  readonly kind: 'syntax' | 'table' | 'column' | 'ambiguous' | 'group' | 'from';
  readonly word: string;
  constructor(kind: SqlError['kind'], word = '') { super(`${kind}: ${word}`); this.kind = kind; this.word = word; }
}

type Token = { type: 'word' | 'number' | 'text' | 'sign'; value: string };
const KEY = new Set(['select', 'distinct', 'from', 'inner', 'left', 'join', 'on', 'where', 'group', 'by', 'having', 'order', 'asc', 'desc', 'limit', 'as', 'and', 'or', 'not', 'is', 'null', 'like', 'in', 'between']);
const FUNCTIONS = new Set(['count', 'sum', 'avg', 'min', 'max']);

function tokens(source: string): Token[] {
  const found: Token[] = [];
  const pattern = /\s+|--[^\n]*|([A-Za-z_\u0621-\u064a][\w\u0621-\u064a]*)|(\d+(?:\.\d+)?)|'((?:[^']|'')*)'|(<>|!=|<=|>=|[=<>(),.*;])/gy;
  while (pattern.lastIndex < source.length) {
    const from = pattern.lastIndex;
    const m = pattern.exec(source);
    if (!m) throw new SqlError('syntax', source.slice(from, from + 12).split(/\s/)[0]);
    if (m[1]) found.push({ type: 'word', value: m[1] }); else if (m[2]) found.push({ type: 'number', value: m[2] }); else if (m[3] !== undefined) found.push({ type: 'text', value: m[3].replaceAll("''", "'") }); else if (m[4]) found.push({ type: 'sign', value: m[4] });
  }
  return found;
}

type Expression =
  | { type: 'value'; value: Value } | { type: 'column'; table: string | null; name: string }
  | { type: 'call'; name: string; of: Expression | null } | { type: 'compare'; sign: string; a: Expression; b: Expression }
  | { type: 'and' | 'or'; a: Expression; b: Expression } | { type: 'not'; a: Expression } | { type: 'null'; a: Expression; not: boolean }
  | { type: 'like'; a: Expression; pattern: string; not: boolean } | { type: 'in'; a: Expression; list: Expression[]; not: boolean } | { type: 'between'; a: Expression; low: Expression; high: Expression; not: boolean };
interface Query {
  distinct: boolean; columns: { of: Expression | '*'; name: string }[]; from: { table: string; as: string };
  joins: { kind: 'inner' | 'left'; table: string; as: string; on: Expression; text: string }[];
  where: Expression | null; group: Expression[]; having: Expression | null; order: { of: Expression; down: boolean }[]; limit: number | null; texts: Partial<Record<StageId, string>>;
}

function parse(source: string): Query {
  const list = tokens(source).filter((t, i, all) => !(t.value === ';' && i === all.length - 1));
  let at = 0;
  const peek = (offset = 0) => list[at + offset];
  const low = (t = peek()) => (t?.type === 'word' ? t.value.toLowerCase() : t?.type === 'sign' ? t.value : '');
  const bad = (): never => { throw new SqlError('syntax', peek()?.value ?? ''); };
  const eat = (word: string) => { if (low() !== word) bad(); at += 1; };
  const take = (word: string) => { if (low() !== word) return false; at += 1; return true; };
  const name = (): string => { const t = peek(); if (t?.type !== 'word' || KEY.has(t.value.toLowerCase())) return bad(); at += 1; return t.value; };
  const said = (from: number) => list.slice(from, at).map((t) => (t.type === 'text' ? `'${t.value}'` : t.value)).join(' ').replace(/ (?=[.,)])/g, '').replace(/([.(]) /g, '$1').replace(/\b(count|sum|avg|min|max) \(/gi, '$1(');

  const simple = (): Expression => {
    const t = peek();
    if (!t) return bad();
    if (take('(')) { const e = either(); eat(')'); return e; }
    if (t.type === 'number') { at += 1; return { type: 'value', value: Number(t.value) }; }
    if (t.type === 'text') { at += 1; return { type: 'value', value: t.value }; }
    if (take('null')) return { type: 'value', value: null };
    if (t.type === 'word' && FUNCTIONS.has(t.value.toLowerCase()) && peek(1)?.value === '(') {
      at += 2;
      const of = take('*') ? null : simple();
      if (of === null && t.value.toLowerCase() !== 'count') bad();
      eat(')');
      return { type: 'call', name: t.value.toLowerCase(), of };
    }
    const first = name();
    return take('.') ? { type: 'column', table: first, name: name() } : { type: 'column', table: null, name: first };
  };
  const test = (): Expression => {
    if (take('not')) return { type: 'not', a: test() };
    const a = simple();
    const not = low() === 'not' && ['like', 'in', 'between'].includes(low(peek(1))) ? take('not') : false;
    if (take('is')) { const no = take('not'); eat('null'); return { type: 'null', a, not: no }; }
    if (take('like')) { const t = peek(); if (t?.type !== 'text') return bad(); at += 1; return { type: 'like', a, pattern: t.value, not }; }
    if (take('in')) { eat('('); const items = [simple()]; while (take(',')) items.push(simple()); eat(')'); return { type: 'in', a, list: items, not }; }
    if (take('between')) { const from = simple(); eat('and'); return { type: 'between', a, low: from, high: simple(), not }; }
    const sign = low();
    if (['=', '<>', '!=', '<', '>', '<=', '>='].includes(sign)) { at += 1; return { type: 'compare', sign: sign === '!=' ? '<>' : sign, a, b: simple() }; }
    return a;
  };
  const both = (): Expression => { let e = test(); while (take('and')) e = { type: 'and', a: e, b: test() }; return e; };
  const either = (): Expression => { let e = both(); while (take('or')) e = { type: 'or', a: e, b: both() }; return e; };

  const texts: Query['texts'] = {};
  eat('select');
  const selectFrom = at;
  const distinct = take('distinct');
  const columns: Query['columns'] = [];
  do {
    const from = at;
    if (take('*')) { columns.push({ of: '*', name: '*' }); continue; }
    const of = simple();
    const text = said(from);
    columns.push({ of, name: take('as') ? name() : of.type === 'column' ? of.name : text });
  } while (take(','));
  texts.select = `SELECT ${said(selectFrom)}`;
  if (low() !== 'from') { if (peek()) bad(); throw new SqlError('from'); }
  const source0 = at;
  eat('from');
  const table = (): { table: string; as: string } => { const t = name(); const as = take('as') ? name() : peek()?.type === 'word' && !KEY.has(low()) ? name() : t; return { table: t, as }; };
  const from = table();
  texts.from = said(source0);
  const joins: Query['joins'] = [];
  for (;;) {
    const start = at;
    const kind = take('left') ? 'left' : take('inner') ? 'inner' : low() === 'join' ? 'inner' : null;
    if (!kind) break;
    eat('join');
    const t = table();
    eat('on');
    const on = either();
    joins.push({ kind, ...t, on, text: said(start) });
  }
  const clause = <T,>(id: StageId, words: string[], read: () => T): T | null => { if (low() !== words[0]) return null; const start = at; words.forEach(eat); const value = read(); texts[id] = said(start); return value; };
  const where = clause('where', ['where'], either);
  const group = clause('group', ['group', 'by'], () => { const g = [simple()]; while (take(',')) g.push(simple()); return g; }) ?? [];
  const having = clause('having', ['having'], either);
  const order = clause('order', ['order', 'by'], () => { const o: Query['order'] = []; do { const of = simple(); o.push({ of, down: take('desc') || (take('asc'), false) }); } while (take(',')); return o; }) ?? [];
  const limit = clause('limit', ['limit'], () => { const t = peek(); if (t?.type !== 'number') return bad(); at += 1; return Number(t.value); });
  if (peek()) bad();
  return { distinct, columns, from, joins, where, group, having, order, limit, texts };
}

interface Frame { columns: { table: string; name: string }[]; rows: Value[][] }
const compare = (a: Value, b: Value): number => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'ar'));

function find(frame: Frame, table: string | null, name: string): number {
  const fit = frame.columns.flatMap((c, i) => (c.name.toLowerCase() === name.toLowerCase() && (!table || c.table.toLowerCase() === table.toLowerCase()) ? [i] : []));
  if (fit.length === 0) throw new SqlError('column', table ? `${table}.${name}` : name);
  if (fit.length > 1) throw new SqlError('ambiguous', name);
  return fit[0]!;
}

/** `group` holds the rows that a function such as COUNT looks at. Without it a function has no place. */
function evaluate(e: Expression, frame: Frame, row: Value[], group: Value[][] | null): Value | boolean {
  const go = (x: Expression) => evaluate(x, frame, row, group);
  switch (e.type) {
    case 'value': return e.value;
    case 'column': return row[find(frame, e.table, e.name)] ?? null;
    case 'call': {
      if (!group) throw new SqlError('group', e.name.toUpperCase());
      if (!e.of) return group.length;
      const values = group.map((r) => evaluate(e.of!, frame, r, null)).filter((v): v is string | number => v !== null && typeof v !== 'boolean');
      if (e.name === 'count') return values.length;
      if (values.length === 0) return null;
      if (e.name === 'min' || e.name === 'max') return values.reduce((a, b) => ((e.name === 'min' ? compare(b, a) < 0 : compare(b, a) > 0) ? b : a));
      const sum = values.reduce<number>((a, b) => a + Number(b), 0);
      return e.name === 'sum' ? sum : Math.round((sum / values.length) * 100) / 100;
    }
    case 'and': { const a = go(e.a), b = go(e.b); return a === false || b === false ? false : a === null || b === null ? null : true; }
    case 'or': { const a = go(e.a), b = go(e.b); return a === true || b === true ? true : a === null || b === null ? null : false; }
    case 'not': { const a = go(e.a); return a === null ? null : !a; }
    case 'null': return (go(e.a) === null) !== e.not;
    case 'compare': {
      const a = go(e.a) as Value, b = go(e.b) as Value;
      if (a === null || b === null) return null;
      const c = compare(a, b);
      return e.sign === '=' ? c === 0 : e.sign === '<>' ? c !== 0 : e.sign === '<' ? c < 0 : e.sign === '>' ? c > 0 : e.sign === '<=' ? c <= 0 : c >= 0;
    }
    case 'like': { const a = go(e.a); if (a === null) return null; const p = new RegExp(`^${e.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('%', '.*').replaceAll('_', '.')}$`, 'iu'); return p.test(String(a)) !== e.not; }
    case 'in': { const a = go(e.a) as Value; if (a === null) return null; return e.list.some((x) => { const v = go(x) as Value; return v !== null && compare(a, v) === 0; }) !== e.not; }
    case 'between': { const a = go(e.a) as Value, l = go(e.low) as Value, h = go(e.high) as Value; if (a === null || l === null || h === null) return null; return (compare(a, l) >= 0 && compare(a, h) <= 0) !== e.not; }
  }
}

const uses = (e: Expression | '*'): boolean => e !== '*' && (e.type === 'call' || ('a' in e && uses(e.a)) || ('b' in e && uses(e.b)));
const same = (a: Expression, b: Expression) => a.type === 'column' && b.type === 'column' && a.name.toLowerCase() === b.name.toLowerCase() && (!a.table || !b.table || a.table.toLowerCase() === b.table.toLowerCase());

export function runSql(source: string, tables: Table[]): Stage[] {
  const q = parse(source);
  const open = (name: string, as: string): Frame => { const t = tables.find((x) => x.name.toLowerCase() === name.toLowerCase()); if (!t) throw new SqlError('table', name); return { columns: t.columns.map((c) => ({ table: as, name: c })), rows: t.rows }; };
  const many = q.joins.length > 0;
  const head = (f: Frame) => f.columns.map((c) => (many ? `${c.table}.${c.name}` : c.name));
  const stages: Stage[] = [];
  const keep = (id: StageId, text: string, columns: string[], rows: Value[][], gone: number[] = []) => { stages.push({ id, text, columns, rows, gone, count: rows.length - gone.length }); };

  let frame = open(q.from.table, q.from.as);
  keep('from', q.texts.from!, head(frame), frame.rows);
  for (const j of q.joins) {
    const right = open(j.table, j.as);
    const wide: Frame = { columns: [...frame.columns, ...right.columns], rows: [] };
    for (const row of frame.rows) {
      const fit = right.rows.map((r) => [...row, ...r]).filter((r) => evaluate(j.on, wide, r, null) === true);
      wide.rows.push(...(fit.length > 0 ? fit : j.kind === 'left' ? [[...row, ...right.columns.map(() => null)]] : []));
    }
    frame = wide;
    keep('join', j.text, head(frame), frame.rows);
  }
  const drop = (id: StageId, text: string, columns: string[], rows: Value[][], stay: (i: number) => boolean) => { const gone = rows.flatMap((_, i) => (stay(i) ? [] : [i])); keep(id, text, columns, rows, gone); };
  if (q.where) {
    if (uses(q.where)) throw new SqlError('group', 'WHERE');
    const kept = frame.rows.map((r) => evaluate(q.where!, frame, r, null) === true);
    drop('where', q.texts.where!, head(frame), frame.rows, (i) => kept[i]!);
    frame = { ...frame, rows: frame.rows.filter((_, i) => kept[i]) };
  }
  const grouped = q.group.length > 0 || q.columns.some((c) => uses(c.of)) || (q.having !== null && uses(q.having));
  let groups: { row: Value[]; rows: Value[][] | null }[];
  if (grouped) {
    for (const c of q.columns) if (c.of === '*' || (c.of.type === 'column' && !q.group.some((g) => same(g, c.of as Expression)))) throw new SqlError('group', c.name);
    const piles = new Map<string, Value[][]>();
    if (q.group.length === 0) piles.set('', frame.rows);
    else for (const row of frame.rows) { const key = JSON.stringify(q.group.map((g) => evaluate(g, frame, row, null))); piles.set(key, [...(piles.get(key) ?? []), row]); }
    groups = [...piles.values()].map((rows) => ({ row: rows[0] ?? frame.columns.map(() => null), rows }));
    if (q.group.length > 0) keep('group', q.texts.group!, [...q.group.map((g) => (g.type === 'column' ? g.name : '')), 'COUNT(*)'], groups.map((g) => [...q.group.map((x) => evaluate(x, frame, g.row, null) as Value), g.rows!.length]));
    if (q.having) {
      const kept = groups.map((g) => evaluate(q.having!, frame, g.row, g.rows) === true);
      drop('having', q.texts.having!, [...q.group.map((g) => (g.type === 'column' ? g.name : '')), 'COUNT(*)'], groups.map((g) => [...q.group.map((x) => evaluate(x, frame, g.row, null) as Value), g.rows!.length]), (i) => kept[i]!);
      groups = groups.filter((_, i) => kept[i]);
    }
  } else groups = frame.rows.map((row) => ({ row, rows: null }));

  const names = q.columns.flatMap((c) => (c.of === '*' ? head(frame) : [c.name]));
  const shape = (g: (typeof groups)[number]) => q.columns.flatMap((c) => (c.of === '*' ? g.row : [evaluate(c.of, frame, g.row, g.rows) as Value]));
  let out = groups.map((g) => ({ shown: shape(g), g }));
  keep('select', q.texts.select!, names, out.map((o) => o.shown));
  if (q.distinct) {
    const seen = new Set<string>();
    const kept = out.map((o) => { const key = JSON.stringify(o.shown); if (seen.has(key)) return false; seen.add(key); return true; });
    drop('distinct', 'DISTINCT', names, out.map((o) => o.shown), (i) => kept[i]!);
    out = out.filter((_, i) => kept[i]);
  }
  if (q.order.length > 0) {
    const by = (o: (typeof out)[number], e: Expression): Value => { const alias = e.type === 'column' && !e.table ? names.findIndex((n) => n.toLowerCase() === e.name.toLowerCase()) : -1; return alias >= 0 ? o.shown[alias]! : (evaluate(e, frame, o.g.row, o.g.rows) as Value); };
    out = [...out].sort((a, b) => { for (const o of q.order) { const x = by(a, o.of), y = by(b, o.of); const c = x === null || y === null ? Number(y === null) - Number(x === null) : compare(x, y); if (c !== 0) return o.down ? -c : c; } return 0; });
    keep('order', q.texts.order!, names, out.map((o) => o.shown));
  }
  if (q.limit !== null) drop('limit', q.texts.limit!, names, out.map((o) => o.shown), (i) => i < q.limit!);
  return stages;
}
/** What is left at the end. */
export const answerOf = (stages: Stage[]): Value[][] => { const last = stages.at(-1)!; return last.rows.filter((_, i) => !last.gone.includes(i)); };
