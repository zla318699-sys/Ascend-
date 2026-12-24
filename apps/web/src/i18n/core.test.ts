import codes from '../../../../docs/api/error-codes.json' with { type: 'json' };
import { ar } from './ar.ts';
import { makeFormatter, translate, type Tree } from './core.ts';
import { en } from './en.ts';

const flatten = (tree: Tree, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'object' && !('other' in v) ? flatten(v as Tree, `${prefix}${k}.`) : [`${prefix}${k}`]));
const texts = (tree: Tree): string[] =>
  Object.values(tree).flatMap((v) => (typeof v === 'string' ? [v] : 'other' in v ? (Object.values(v) as string[]) : texts(v as Tree)));

describe('translations', () => {
  const arabic = makeFormatter('ar', 'arab');

  it('has the same keys in both languages', () => {
    expect(flatten(en as unknown as Tree).sort()).toEqual(flatten(ar as unknown as Tree).sort());
  });

  it('uses the same placeholders in both languages', () => {
    const names = (key: string, tree: unknown) =>
      [...new Set([...translate(tree as Tree, key, { count: 5 }, arabic).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
    for (const key of flatten(ar as unknown as Tree)) expect(names(key, en), key).toEqual(names(key, ar));
  });

  it('leaves the comma between two values to the language', () => {
    // An Arabic comma belongs in an Arabic sentence. Between two values it would stand in the English page as well.
    const files = import.meta.glob<string>('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
    const found = Object.entries(files).filter(([name]) => !/\.test\.|\/ar\.ts$|^\.\/core\.ts$/.test(name)).flatMap(([name, source]) =>
      [...source.matchAll(/[}>'"`]،\s?[{<$'"`]/g)].map((m) => `${name}:${source.slice(0, m.index).split('\n').length} ${source.slice(Math.max(0, m.index - 24), m.index + 16)}`));
    expect(Object.keys(files).length).toBeGreaterThan(100);
    expect(found).toEqual([]);
  });

  it('has words for every error the server can answer with', () => {
    expect(codes.length).toBeGreaterThan(30);
    expect(codes.filter((code) => !(code in ar.errors))).toEqual([]);
  });

  it('makes each kind of formatter once, however many values a page has', () => {
    const made = vi.spyOn(Intl, 'NumberFormat');
    const f = makeFormatter('ar', 'arab');
    const seen = Array.from({ length: 40 }, (_, i) => [f.number(i), f.percent(i / 40), f.minutes(i + 1)]);
    expect(seen[3]).toEqual(['٣', '٨٪؜', '٤ دقايق']);
    expect(made.mock.calls.length).toBeLessThanOrEqual(4);
    made.mockRestore();
  });

  it('follows Arabic plural rules', () => {
    const tree: Tree = { cards: { zero: 'مفيش بطاقات', one: 'بطاقة واحدة', two: 'بطاقتين', few: '{count} بطاقات', many: '{count} بطاقة', other: '{count} بطاقة' } };
    const say = (count: number) => translate(tree, 'cards', { count }, arabic);
    expect([0, 1, 2, 7, 25].map(say)).toEqual(['مفيش بطاقات', 'بطاقة واحدة', 'بطاقتين', '٧ بطاقات', '٢٥ بطاقة']);
  });

  it('writes digits the way the learner chose', () => {
    expect(arabic.percent(0.42)).toContain('٤٢');
    expect(makeFormatter('ar', 'latn').percent(0.42)).toContain('42');
    expect(arabic.clock(754)).toBe('١٢:٣٤');
  });

  it('never tracks out, shouts or decorates labels', () => {
    for (const text of [...texts(ar as unknown as Tree), ...texts(en as unknown as Tree)]) {
      if (text !== 'ASCEND') expect(text, text).not.toMatch(/→|·|—|^[A-Z\s]{6,}$/);
    }
  });
});

describe('durations', () => {
  it('speak like the rest of the app, not like a news bulletin', () => {
    const ar = makeFormatter('ar', 'arab');
    expect(ar.minutes(1)).toBe('دقيقة');
    expect(ar.minutes(2)).toBe('دقيقتين');
    expect(ar.minutes(5)).toBe('٥ دقايق');
    expect(ar.minutes(134)).toBe('ساعتين و١٤ دقيقة');
    expect(makeFormatter('en', 'latn').minutes(134)).toBe('2 hours 14 minutes');
  });
});
