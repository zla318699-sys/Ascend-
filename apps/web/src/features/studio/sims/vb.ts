/**
 * Enough of Visual Basic to run a first program in the open: variables with types, conditions, loops, a form with its
 * events, and the errors a beginner meets. Every line that runs becomes a moment that can be looked at.
 */
export type Type = 'Integer' | 'Double' | 'String' | 'Boolean';
export type Value = number | string | boolean;
export interface Variable { name: string; type: Type; value: Value; changed: boolean }
export type Fault = 'syntax' | 'undeclared' | 'twice' | 'cast' | 'zero' | 'overflow' | 'unclosed' | 'unopened' | 'function' | 'endless' | 'input' | 'control' | 'type';
export class VbError extends Error {
  readonly kind: Fault; readonly line: number; readonly word: string;
  constructor(kind: Fault, line: number, word = '') { super(`${kind} at ${line}: ${word}`); this.kind = kind; this.line = line; this.word = word; }
}
export interface Moment {
  line: number;
  what: 'begin' | 'declare' | 'assign' | 'test' | 'loop' | 'print' | 'message' | 'show' | 'leave' | 'end';
  /** The outcome of a test, or the value that was given. */
  value: Value | null;
  name: string;
  variables: Variable[];
  output: string[];
  controls: Record<string, string>;
}

type Expression =
  | { type: 'value'; value: Value } | { type: 'name'; name: string } | { type: 'text'; control: string }
  | { type: 'call'; name: string; args: Expression[] } | { type: 'minus' | 'not'; a: Expression } | { type: 'two'; sign: string; a: Expression; b: Expression };
type Statement =
  | { type: 'dim'; line: number; names: string[]; as: Type; value: Expression | null } | { type: 'set'; line: number; name: string; control: boolean; sign: string; value: Expression }
  | { type: 'if'; line: number; arms: { line: number; test: Expression | null; body: Statement[] }[] } | { type: 'select'; line: number; of: Expression; arms: { line: number; tests: { sign: string; from: Expression; to: Expression | null }[] | null; body: Statement[] }[] }
  | { type: 'for'; line: number; end: number; name: string; from: Expression; to: Expression; step: Expression | null; body: Statement[] }
  | { type: 'do'; line: number; end: number; test: Expression | null; until: boolean; after: boolean; body: Statement[] }
  | { type: 'print' | 'message'; line: number; value: Expression } | { type: 'exit'; line: number; what: 'for' | 'do' };
export interface Program { main: Statement[]; events: Record<string, { line: number; end: number; body: Statement[] }>; controls: string[] }

type Token = { type: 'number' | 'text' | 'word' | 'sign'; value: string };
const TYPES: Record<string, Type> = { integer: 'Integer', long: 'Integer', double: 'Double', decimal: 'Double', single: 'Double', string: 'String', boolean: 'Boolean' };
const FUNCTIONS = ['cint', 'cdbl', 'cstr', 'val', 'len', 'ucase', 'lcase', 'trim', 'inputbox'];

function tokensOf(text: string, line: number): Token[] {
  const found: Token[] = [];
  const pattern = /\s+|(\d+(?:\.\d+)?)|"((?:[^"]|"")*)"|([A-Za-z_\u0621-\u064a][\w\u0621-\u064a]*)|(<>|<=|>=|\+=|-=|\*=|\/=|&=|[-+*/\\^&=<>(),.:])/gy;
  while (pattern.lastIndex < text.length) {
    const from = pattern.lastIndex;
    const m = pattern.exec(text);
    if (!m) throw new VbError('syntax', line, text.slice(from, from + 1));
    if (m[1]) found.push({ type: 'number', value: m[1] }); else if (m[2] !== undefined) found.push({ type: 'text', value: m[2].replaceAll('""', '"') }); else if (m[3]) found.push({ type: 'word', value: m[3] }); else if (m[4]) found.push({ type: 'sign', value: m[4] });
  }
  return found;
}
/** A remark starts at the first mark that is not inside a text. */
const bare = (text: string): string => { let quoted = false; for (let i = 0; i < text.length; i += 1) { if (text[i] === '"') quoted = !quoted; else if (text[i] === "'" && !quoted) return text.slice(0, i); } return text; };

class Reader {
  private at = 0;
  private readonly list: Token[]; private readonly line: number;
  constructor(list: Token[], line: number) { this.list = list; this.line = line; }
  low(offset = 0) { const t = this.list[this.at + offset]; return t ? (t.type === 'word' ? t.value.toLowerCase() : t.type === 'sign' ? t.value : `"${t.value}`) : ''; }
  get done() { return this.at >= this.list.length; }
  bad(): never { throw new VbError('syntax', this.line, this.list[this.at]?.value ?? ''); }
  take(...words: string[]) { if (!words.every((w, i) => this.low(i) === w)) return false; this.at += words.length; return true; }
  eat(...words: string[]) { if (!this.take(...words)) this.bad(); }
  word() { const t = this.list[this.at]; if (t?.type !== 'word') this.bad(); this.at += 1; return t!.value; }
  finish() { if (!this.done) this.bad(); }
  rest() { return this.list.slice(this.at); }

  expression(): Expression { return this.two([['or', 'orelse'], ['and', 'andalso']], 0); }
  private two(levels: string[][], level: number): Expression {
    if (level === levels.length) return this.negated();
    let a = this.two(levels, level + 1);
    while (levels[level]!.includes(this.low())) { const sign = this.low().replace('orelse', 'or').replace('andalso', 'and'); this.at += 1; a = { type: 'two', sign, a, b: this.two(levels, level + 1) }; }
    return a;
  }
  private negated(): Expression { return this.take('not') ? { type: 'not', a: this.negated() } : this.level(0); }
  private level(n: number): Expression {
    const levels = [['=', '<>', '<', '>', '<=', '>='], ['&'], ['+', '-'], ['mod'], ['\\'], ['*', '/'], ['^']];
    if (n === levels.length) return this.single();
    let a = this.level(n + 1);
    while (levels[n]!.includes(this.low())) { const sign = this.low(); this.at += 1; a = { type: 'two', sign, a, b: this.level(n + 1) }; }
    return a;
  }
  private single(): Expression {
    const t = this.list[this.at];
    if (!t) return this.bad();
    if (this.take('-')) return { type: 'minus', a: this.single() };
    if (this.take('(')) { const e = this.expression(); this.eat(')'); return e; }
    this.at += 1;
    if (t.type === 'number') return { type: 'value', value: Number(t.value) };
    if (t.type === 'text') return { type: 'value', value: t.value };
    if (t.type !== 'word') { this.at -= 1; return this.bad(); }
    const low = t.value.toLowerCase();
    if (low === 'true' || low === 'false') return { type: 'value', value: low === 'true' };
    if (this.take('.')) { this.eat('text'); return { type: 'text', control: t.value }; }
    if (this.take('(')) {
      const args: Expression[] = [];
      if (!this.take(')')) { do args.push(this.expression()); while (this.take(',')); this.eat(')'); }
      if (!FUNCTIONS.includes(low)) throw new VbError('function', this.line, t.value);
      return { type: 'call', name: low, args };
    }
    return { type: 'name', name: t.value };
  }
}

/** Reads a program. What stands outside a Sub runs first; an event runs when its button is pressed. */
export function readVb(source: string): Program {
  const lines = source.split('\n').map((text, i) => ({ line: i + 1, list: tokensOf(bare(text), i + 1) })).filter((l) => l.list.length > 0);
  const controls = new Set<string>();
  let at = 0;
  const reader = () => new Reader(lines[at]!.list, lines[at]!.line);
  const note = (list: Token[]) => { for (let i = 0; i + 2 < list.length; i += 1) if (list[i]!.type === 'word' && list[i + 1]!.value === '.' && list[i + 2]!.value.toLowerCase() === 'text') controls.add(list[i]!.value); };
  lines.forEach((l) => note(l.list));

  /** One statement that fits on a line. */
  const simple = (r: Reader, line: number): Statement => {
    if (r.take('dim')) {
      const names = [r.word()];
      while (r.take(',')) names.push(r.word());
      r.eat('as');
      const type = r.word();
      const as = TYPES[type.toLowerCase()];
      if (!as) throw new VbError('type', line, type);
      const value = r.take('=') ? r.expression() : null;
      r.finish();
      return { type: 'dim', line, names, as, value };
    }
    if (r.take('exit')) { const what = r.take('for') ? 'for' : r.take('do') || r.take('while') ? 'do' : r.bad(); r.finish(); return { type: 'exit', line, what }; }
    const print = r.take('console', '.', 'writeline');
    if (print || r.take('msgbox') || r.take('messagebox', '.', 'show')) { r.eat('('); const value = r.expression(); r.eat(')'); r.finish(); return { type: print ? 'print' : 'message', line, value }; }
    const name = r.word();
    const control = r.take('.');
    if (control) r.eat('text');
    const sign = ['=', '+=', '-=', '*=', '/=', '&='].find((s) => r.take(s)) ?? r.bad();
    const value = r.expression();
    r.finish();
    return { type: 'set', line, name, control, sign, value };
  };

  const block = (ends: string[][], opened: number): { body: Statement[]; end: string[]; r: Reader; line: number } => {
    const body: Statement[] = [];
    for (;;) {
      if (at >= lines.length) throw new VbError('unclosed', opened);
      const { line } = lines[at]!;
      const r = reader();
      const end = ends.find((words) => r.take(...words));
      if (end) { at += 1; return { body, end, r, line }; }
      body.push(statement());
    }
  };
  const statement = (): Statement => {
    const { line } = lines[at]!;
    const r = reader();
    at += 1;
    if (r.take('if')) {
      const test = r.expression();
      r.eat('then');
      if (!r.done) {
        const list = r.rest();
        const cut = list.findIndex((t) => t.type === 'word' && t.value.toLowerCase() === 'else');
        const one = (part: Token[]) => [simple(new Reader(part, line), line)];
        return { type: 'if', line, arms: [{ line, test, body: one(cut < 0 ? list : list.slice(0, cut)) }, ...(cut < 0 ? [] : [{ line, test: null, body: one(list.slice(cut + 1)) }])] };
      }
      const arms: { line: number; test: Expression | null; body: Statement[] }[] = [];
      let now: { line: number; test: Expression | null } = { line, test };
      for (;;) {
        const part = block([['elseif'], ['else', 'if'], ['else'], ['end', 'if']], line);
        arms.push({ ...now, body: part.body });
        if (part.end[0] === 'end') { part.r.finish(); return { type: 'if', line, arms }; }
        if (part.end.join() === 'else') { part.r.finish(); now = { line: part.line, test: null }; } else { const next = part.r.expression(); part.r.eat('then'); part.r.finish(); now = { line: part.line, test: next }; }
      }
    }
    if (r.take('select', 'case')) {
      const of = r.expression();
      r.finish();
      const arms: (Statement & { type: 'select' })['arms'] = [];
      let part = block([['case', 'else'], ['case'], ['end', 'select']], line);
      if (part.body.length > 0) throw new VbError('syntax', part.body[0]!.line);
      while (part.end[0] !== 'end') {
        const from = part.line;
        let tests: (typeof arms)[number]['tests'] = null;
        if (part.end.length === 1) { tests = []; do { part.r.take('is'); const sign = ['<=', '>=', '<>', '<', '>', '='].find((s) => part.r.take(s)) ?? '='; const first = part.r.expression(); tests.push({ sign, from: first, to: part.r.take('to') ? part.r.expression() : null }); } while (part.r.take(',')); }
        part.r.finish();
        part = block([['case', 'else'], ['case'], ['end', 'select']], line);
        arms.push({ line: from, tests, body: part.body });
      }
      return { type: 'select', line, of, arms };
    }
    if (r.take('for')) {
      const name = r.word();
      if (r.take('as')) r.word();
      r.eat('=');
      const from = r.expression();
      r.eat('to');
      const to = r.expression();
      const step = r.take('step') ? r.expression() : null;
      r.finish();
      const part = block([['next']], line);
      return { type: 'for', line, end: part.line, name, from, to, step, body: part.body };
    }
    if (r.take('do') || r.low() === 'while') {
      const loop = r.low() === 'while' && lines[at - 1]!.list[0]!.value.toLowerCase() === 'while' ? [['end', 'while'], ['wend']] : [['loop']];
      const kind = r.take('while') ? 'while' : r.take('until') ? 'until' : null;
      const test = kind ? r.expression() : null;
      r.finish();
      const part = block(loop, line);
      const late = part.r.take('while') ? 'while' : part.r.take('until') ? 'until' : null;
      const end = late ? part.r.expression() : null;
      part.r.finish();
      return { type: 'do', line, end: part.line, test: test ?? end, until: (kind ?? late) === 'until', after: !kind && Boolean(late), body: part.body };
    }
    if (['end', 'else', 'elseif', 'next', 'loop', 'case', 'wend'].includes(r.low())) throw new VbError('unopened', line, lines[at - 1]!.list.slice(0, 2).map((t) => t.value).join(' '));
    return simple(r, line);
  };

  const main: Statement[] = [];
  const events: Program['events'] = {};
  while (at < lines.length) {
    const { line, list } = lines[at]!;
    const words = list.map((t) => t.value.toLowerCase());
    if (words[0] === 'sub' || (['private', 'public'].includes(words[0]!) && words[1] === 'sub')) {
      at += 1;
      const handles = words.lastIndexOf('handles');
      const button = handles >= 0 ? list[handles + 1]?.value : list[words.indexOf('sub') + 1]?.value.replace(/_Click$/i, '');
      if (!button) throw new VbError('syntax', line);
      const part = block([['end', 'sub']], line);
      if (button.toLowerCase() === 'main') main.push(...part.body); else { events[button] = { line, end: part.line, body: part.body }; controls.add(button); }
      continue;
    }
    main.push(statement());
  }
  return { main, events, controls: [...controls] };
}

/** To the even neighbour at the half, as Visual Basic rounds: 2.5 is 2 and 3.5 is 4. */
export const roundVb = (n: number): number => { const down = Math.floor(n); const rest = n - down; return rest < 0.5 ? down : rest > 0.5 ? down + 1 : down % 2 === 0 ? down : down + 1; };
export const show = (v: Value): string => (typeof v === 'boolean' ? (v ? 'True' : 'False') : typeof v === 'number' ? (Number.isFinite(v) ? String(Math.round(v * 1e12) / 1e12) : v > 0 ? 'Infinity' : Number.isNaN(v) ? 'NaN' : '-Infinity') : v);
const number = (v: Value, line: number): number => {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? -1 : 0;
  const text = v.trim();
  if (text === '' || Number.isNaN(Number(text))) throw new VbError('cast', line, `"${v}"`);
  return Number(text);
};
function fit(v: Value, type: Type, line: number): Value {
  if (type === 'String') return show(v);
  if (type === 'Boolean') { if (typeof v === 'string') { const low = v.trim().toLowerCase(); if (low === 'true' || low === 'false') return low === 'true'; throw new VbError('cast', line, `"${v}"`); } return v !== 0 && v !== false; }
  const n = number(v, line);
  if (type === 'Double') return n;
  const whole = roundVb(n);
  if (!Number.isFinite(whole) || Math.abs(whole) > 2_147_483_647) throw new VbError('overflow', line, show(n));
  return whole;
}

const MOST = 400;
class Leave { readonly what: 'for' | 'do'; constructor(what: 'for' | 'do') { this.what = what; } }
export interface Run { moments: Moment[]; error: VbError | null }

/** Runs what stands outside the events, or one event. `inputs` answers InputBox in turn; `texts` is what the form holds. */
export function runVb(program: Program, { event, texts = {}, inputs = [] }: { event?: string; texts?: Record<string, string>; inputs?: string[] } = {}): Run {
  const controls: Record<string, string> = Object.fromEntries(program.controls.map((c) => [c, texts[c] ?? '']));
  const variables = new Map<string, Variable>();
  const output: string[] = [];
  const moments: Moment[] = [];
  let asked = 0;
  const first = event ? program.events[event]?.line ?? 1 : program.main[0]?.line ?? 1;
  const mark = (line: number, what: Moment['what'], value: Value | null = null, name = '') => {
    if (moments.length >= MOST) throw new VbError('endless', line);
    moments.push({ line, what, value, name, variables: [...variables.values()].map((v) => ({ ...v })), output: [...output], controls: { ...controls } });
    for (const v of variables.values()) v.changed = false;
  };
  const known = (name: string, line: number) => { const v = variables.get(name.toLowerCase()); if (!v) throw new VbError('undeclared', line, name); return v; };
  const control = (name: string, line: number) => { const real = program.controls.find((c) => c.toLowerCase() === name.toLowerCase()); if (!real) throw new VbError('control', line, name); return real; };

  const evaluate = (e: Expression, line: number): Value => {
    switch (e.type) {
      case 'value': return e.value;
      case 'name': return known(e.name, line).value;
      case 'text': return controls[control(e.control, line)]!;
      case 'minus': return -number(evaluate(e.a, line), line);
      case 'not': { const v = evaluate(e.a, line); return !fit(v, 'Boolean', line); }
      case 'call': {
        const [a] = e.args.map((x) => evaluate(x, line));
        if (e.name === 'inputbox') { const next = inputs[asked]; if (next === undefined) throw new VbError('input', line); asked += 1; return next; }
        if (a === undefined) throw new VbError('syntax', line, e.name);
        if (e.name === 'cint') return fit(a, 'Integer', line);
        if (e.name === 'cdbl') return number(a, line);
        if (e.name === 'val') return Number(/^\s*-?\d*\.?\d+/.exec(show(a))?.[0] ?? 0);
        const text = show(a);
        return { cstr: text, len: text.length, ucase: text.toUpperCase(), lcase: text.toLowerCase(), trim: text.trim() }[e.name] ?? text;
      }
      case 'two': {
        const a = evaluate(e.a, line);
        if (e.sign === 'and' || e.sign === 'or') { const x = fit(a, 'Boolean', line) as boolean; const y = fit(evaluate(e.b, line), 'Boolean', line) as boolean; return e.sign === 'and' ? x && y : x || y; }
        const b = evaluate(e.b, line);
        if (e.sign === '&') return show(a) + show(b);
        if (e.sign === '+' && typeof a === 'string' && typeof b === 'string') return a + b;
        if (['=', '<>', '<', '>', '<=', '>='].includes(e.sign)) {
          const [x, y] = typeof a === 'string' && typeof b === 'string' ? [a, b] : [number(a, line), number(b, line)];
          return { '=': x === y, '<>': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[e.sign]!;
        }
        const x = number(a, line), y = number(b, line);
        if ((e.sign === '\\' || e.sign === 'mod') && roundVb(y) === 0) throw new VbError('zero', line);
        return { '+': x + y, '-': x - y, '*': x * y, '/': x / y, '^': x ** y, '\\': Math.trunc(roundVb(x) / roundVb(y)), mod: x % y }[e.sign] ?? 0;
      }
    }
  };
  const give = (v: Variable, value: Value, line: number) => { v.value = fit(value, v.type, line); v.changed = true; };
  const test = (e: Expression, line: number) => { const v = fit(evaluate(e, line), 'Boolean', line) as boolean; mark(line, 'test', v); return v; };
  const all = (body: Statement[]) => { for (const s of body) one(s); };
  const one = (s: Statement): void => {
    switch (s.type) {
      case 'dim': {
        for (const name of s.names) {
          if (variables.has(name.toLowerCase())) throw new VbError('twice', s.line, name);
          const v: Variable = { name, type: s.as, value: s.as === 'String' ? '' : s.as === 'Boolean' ? false : 0, changed: true };
          if (s.value) v.value = fit(evaluate(s.value, s.line), s.as, s.line);
          variables.set(name.toLowerCase(), v);
        }
        const v = variables.get(s.names[0]!.toLowerCase())!;
        return mark(s.line, 'declare', v.value, s.names.join(', '));
      }
      case 'set': {
        const right = evaluate(s.value, s.line);
        const old: Expression = s.control ? { type: 'text', control: s.name } : { type: 'name', name: s.name };
        const value = s.sign === '=' ? right : evaluate({ type: 'two', sign: s.sign[0]!, a: old, b: { type: 'value', value: right } }, s.line);
        if (s.control) { const c = control(s.name, s.line); controls[c] = show(value); return mark(s.line, 'show', controls[c]!, `${c}.Text`); }
        const v = known(s.name, s.line);
        give(v, value, s.line);
        return mark(s.line, 'assign', v.value, v.name);
      }
      case 'print': output.push(show(evaluate(s.value, s.line))); return mark(s.line, 'print', output.at(-1)!);
      case 'message': { const text = show(evaluate(s.value, s.line)); return mark(s.line, 'message', text); }
      case 'if': for (const arm of s.arms) if (arm.test === null || test(arm.test, arm.line)) return all(arm.body); return;
      case 'select': {
        const of = evaluate(s.of, s.line);
        mark(s.line, 'test', of);
        for (const arm of s.arms) {
          const hit = arm.tests === null || arm.tests.some((t) => { const is = (sign: string, x: Expression) => evaluate({ type: 'two', sign, a: { type: 'value', value: of }, b: x }, arm.line) === true; return t.to ? is('>=', t.from) && is('<=', t.to) : is(t.sign, t.from); });
          mark(arm.line, 'test', hit);
          if (hit) return all(arm.body);
        }
        return;
      }
      case 'for': {
        if (!variables.has(s.name.toLowerCase())) variables.set(s.name.toLowerCase(), { name: s.name, type: 'Integer', value: 0, changed: true });
        const v = known(s.name, s.line);
        give(v, evaluate(s.from, s.line), s.line);
        const to = number(evaluate(s.to, s.line), s.line), by = s.step ? number(evaluate(s.step, s.line), s.line) : 1;
        if (by === 0) throw new VbError('endless', s.line);
        try { for (;;) { const goes = by > 0 ? (v.value as number) <= to : (v.value as number) >= to; mark(s.line, 'loop', goes, v.name); if (!goes) return; all(s.body); give(v, (v.value as number) + by, s.end); mark(s.end, 'assign', v.value, v.name); } } catch (e) { if (e instanceof Leave && e.what === 'for') return; throw e; }
      }
      case 'do': {
        const goes = (line: number) => { if (!s.test) { mark(line, 'loop', true); return true; } const v = fit(evaluate(s.test, line), 'Boolean', line) as boolean; const on = s.until ? !v : v; mark(line, 'loop', on); return on; };
        try { if (s.after) { do all(s.body); while (goes(s.end)); return; } while (goes(s.line)) all(s.body); return; } catch (e) { if (e instanceof Leave && e.what === 'do') return; throw e; }
      }
      case 'exit': mark(s.line, 'leave'); throw new Leave(s.what);
    }
  };
  try {
    mark(first, 'begin', null, event ?? '');
    all(event ? program.events[event]?.body ?? [] : program.main);
    mark(moments.at(-1)!.line, 'end');
    return { moments, error: null };
  } catch (e) {
    if (e instanceof VbError) return { moments, error: e };
    if (e instanceof Leave) return { moments, error: new VbError('syntax', moments.at(-1)?.line ?? 1, 'Exit') };
    throw e;
  }
}
