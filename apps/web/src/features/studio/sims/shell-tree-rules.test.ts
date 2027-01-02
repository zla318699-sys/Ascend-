import { describe, expect, it } from 'vitest';
import { built, CASES, HOME, MOST, NAMES, OPS, pathOf, run, textOf, wordOf, type Command, type Item, type Name } from './shell-tree-rules';

/** A tree on one line: a folder with what is in it, a file with its lines. */
const draw = (item: Item): string => (item.inside ? `${item.name}(${item.inside.map(draw).join(' ')})` : `${item.name}[${item.lines!.join(',')}]`);
const mkdir = (name: Name): Command => ({ op: 'mkdir', name });
const deep = (name: Name): Command => ({ op: 'mkdir -p', name });
const cd = (name: Name = ''): Command => ({ op: 'cd', name });
const up: Command = { op: 'cd ..' };
const touch = (name: Name): Command => ({ op: 'touch', name });
const over = (name: Name, line: Command['line'] = 'hello'): Command => ({ op: 'cat >', name, line });
const add = (name: Name, line: Command['line'] = 'hello'): Command => ({ op: 'cat >>', name, line });
const end = (...commands: Command[]) => run(commands).at(-1)!;
/** What is inside /home/ali, where everything starts. */
const mine = (...commands: Command[]) => { const ali = end(...commands).root.inside![0]!.inside![0]!; return ali.inside!.map(draw).join(' '); };
const wrong = (...commands: Command[]) => end(...commands).wrong.map((w) => `${w.kind}:${w.name}`).join(' ');

describe('the cases of the lab', () => {
  it('a space between two names makes two folders beside each other, and nobody has moved', () => {
    expect(mine(mkdir('a b'))).toBe('a() b()');
    expect(wordOf(end(mkdir('a b')).at)).toBe('ali');
    expect(run(CASES.space).map((m) => m.made.length)).toEqual([0, 2, 1]);
  });
  it('-p makes b inside a, and the prompt and the path follow the way in', () => {
    const moments = run(CASES.inside);
    expect(CASES.inside.map(textOf)).toEqual(['mkdir -p a/b', 'cd a', 'pwd']);
    expect(mine(...CASES.inside)).toBe('a(b())');
    expect(moments.map((m) => wordOf(m.at))).toEqual(['ali', 'ali', 'a', 'a']);
    expect(pathOf(moments.at(-1)!.at)).toBe('/home/ali/a');
  });
  it('>> keeps the old line and writes under it', () => { expect(CASES.keep.map(textOf)).toEqual(['cat > mn1', 'cat >> mn1']); expect(mine(...CASES.keep)).toBe('mn1[hello,world]'); });
  it('> clears the file first', () => { expect(CASES.clear.map(textOf)).toEqual(['cat > mn1', 'cat > mn1']); expect(mine(...CASES.clear)).toBe('mn1[world]'); });
  it('all of them start in an empty /home/ali, and leave room to go on', () => {
    for (const commands of Object.values(CASES)) { const [first] = run(commands); expect(draw(first!.root)).toBe('/(home(ali()))'); expect(first!.at).toEqual(HOME); expect(commands.length).toBeLessThan(MOST); }
  });
});

describe('mkdir', () => {
  it('takes what stands between quotes as one name', () => { expect(mine(mkdir('"a b"'))).toBe('a b()'); });
  it('without -p needs the folder on the way, and with it makes what is missing', () => {
    expect(wrong(mkdir('a/b'))).toBe('missing:a'); expect(mine(mkdir('a/b'))).toBe('');
    expect(mine(mkdir('a'), mkdir('a/b'))).toBe('a(b())');
    expect(end(deep('a/b')).made).toEqual(['home/ali/a', 'home/ali/a/b']);
    expect(end(mkdir('a'), deep('a/b')).made).toEqual(['home/ali/a/b']);
    expect(mine(deep('a b'))).toBe('a() b()');
  });
  it('refuses a name that is taken, and still makes the other one', () => {
    expect(wrong(mkdir('a'), mkdir('a'))).toBe('taken:a');
    expect(wrong(mkdir('a'), mkdir('a b'))).toBe('taken:a'); expect(mine(mkdir('a'), mkdir('a b'))).toBe('a() b()');
    expect(end(mkdir('a'), deep('a'))).toMatchObject({ made: [], wrong: [] });
  });
  it('makes nothing inside a file', () => { expect(wrong(touch('a'), mkdir('a/b'))).toBe('file:a'); expect(wrong(touch('a'), deep('a/b'))).toBe('file:a'); expect(wrong(touch('a'), deep('a'))).toBe('taken:a'); });
});

describe('cd', () => {
  const at = (...commands: Command[]) => pathOf(end(...commands).at);
  it('goes in only where the folder is, and stays where it is otherwise', () => {
    expect(at(mkdir('a'), cd('a'))).toBe('/home/ali/a');
    expect(at(cd('a'))).toBe('/home/ali'); expect(wrong(cd('a'))).toBe('missing:a');
    // b is there, but not where we stand.
    expect(at(deep('a/b'), cd('b'))).toBe('/home/ali'); expect(wrong(deep('a/b'), cd('b'))).toBe('missing:b');
    expect(at(deep('a/b'), cd('a/b'))).toBe('/home/ali/a/b');
    expect(at(mkdir('"a b"'), cd('"a b"'))).toBe('/home/ali/a b');
    expect(wrong(touch('mn1'), cd('mn1'))).toBe('file:mn1');
  });
  it('.. goes back one step, up to the top and no further, and cd alone goes to the first place', () => {
    expect(at(deep('a/b'), cd('a/b'), up)).toBe('/home/ali/a');
    expect(at(up)).toBe('/home'); expect(at(up, up)).toBe('/'); expect(at(up, up, up)).toBe('/'); expect(wordOf(end(up, up).at)).toBe('/');
    expect(at(deep('a/b'), cd('a/b'), cd())).toBe('/home/ali'); expect(at(up, up, cd())).toBe('/home/ali');
  });
  it('lets an ordinary user make nothing outside their own folder', () => {
    for (const c of [mkdir('a'), deep('a/b'), touch('a'), over('a'), add('a')]) { expect(wrong(up, c), textOf(c)).toBe('denied:a'); expect(draw(end(up, c).root)).toBe('/(home(ali()))'); }
  });
});

describe('files', () => {
  it('touch makes an empty one, and changes nothing in one that is there', () => {
    expect(mine(touch('mn1'))).toBe('mn1[]'); expect(mine(touch('a b'))).toBe('a[] b[]');
    expect(mine(over('mn1'), touch('mn1'))).toBe('mn1[hello]'); expect(end(over('mn1'), touch('mn1'))).toMatchObject({ made: [], wrong: [] });
    expect(wrong(touch('a/b'))).toBe('missing:a');
  });
  it('both kinds of cat make a file that is not there, and tell what was in one that is', () => {
    expect(mine(over('mn1'))).toBe('mn1[hello]'); expect(mine(add('mn1'))).toBe('mn1[hello]');
    expect(end(add('mn1'))).toMatchObject({ made: ['home/ali/mn1'], wrote: { path: 'home/ali/mn1', old: [], lines: ['hello'] } });
    expect(end(over('mn1'), add('mn1', 'world')).wrote).toEqual({ path: 'home/ali/mn1', old: ['hello'], lines: ['hello', 'world'] });
    expect(end(over('mn1'), over('mn1', 'world')).wrote).toEqual({ path: 'home/ali/mn1', old: ['hello'], lines: ['world'] });
  });
  it('nothing is written into a folder, or where there is no folder', () => { expect(wrong(mkdir('a'), over('a'))).toBe('folder:a'); expect(wrong(over('a/b'))).toBe('missing:a'); expect(end(over('a/b')).wrote).toBeNull(); });
});

describe('the rest', () => {
  it('pwd changes nothing', () => { const [before, after] = run([{ op: 'pwd' }]); expect(after!.root).toBe(before!.root); expect(after!.at).toBe(before!.at); });
  it('a command reads as it is typed', () => { expect([mkdir('"a b"'), cd(), up, deep('a/b'), { op: 'pwd' } as Command].map(textOf)).toEqual(['mkdir "a b"', 'cd', 'cd ..', 'mkdir -p a/b', 'pwd']); });
  it('the drawing to build is there only when it is exactly that', () => {
    expect(built(end(deep('a/b'), cd('a/b'), touch('mn1')).root)).toBe(true);
    expect(built(end(mkdir('a'), cd('a'), mkdir('b'), cd('b'), over('mn1')).root)).toBe(true);
    for (const way of [[], [deep('a/b')], [deep('a/b'), touch('mn1')], [deep('a/b'), cd('a/b'), mkdir('mn1')], [deep('a b'), cd('a'), touch('mn1')], [deep('a/b'), touch('b'), cd('a/b'), touch('mn1')]] as Command[][]) expect(built(run(way).at(-1)!.root), way.map(textOf).join('; ')).toBe(false);
  });
  it('whatever is put together from the chips, nothing breaks and an earlier picture is never changed', () => {
    const every = OPS.flatMap((op) => (NAMES[op].length ? NAMES[op].map((name): Command => ({ op, name, line: 'hello' })) : [{ op }]));
    for (const a of every) for (const b of every) for (const c of every) {
      const whole = run([a, b, c]);
      expect(whole.slice(0, 3).map((m) => draw(m.root))).toEqual(run([a, b]).map((m) => draw(m.root)));
    }
  });
});
