/** What a Linux shell makes of a few commands: a tree of folders and files, and a place to stand in. */

export const OPS = ['mkdir', 'mkdir -p', 'cd', 'cd ..', 'touch', 'cat >', 'cat >>', 'pwd'] as const;
export type Op = (typeof OPS)[number];
/** A name as it is typed. The empty one is `cd` by itself. */
export type Name = 'a' | 'b' | 'a b' | '"a b"' | 'a/b' | 'mn1' | '';
export const LINES = ['hello', 'world'] as const;
export interface Command { op: Op; name?: Name; line?: (typeof LINES)[number] }

const EACH: Name[] = ['a', 'b', 'a b', '"a b"', 'a/b', 'mn1'];
/** To write goes into one file and to go in goes into one folder, so two names side by side are only for what makes things. */
const ONE = EACH.filter((n) => n !== 'a b');
export const NAMES: Record<Op, Name[]> = { mkdir: EACH, 'mkdir -p': EACH, cd: [...ONE, ''], 'cd ..': [], touch: EACH, 'cat >': ONE, 'cat >>': ONE, pwd: [] };
/** So many commands are enough for one tree, and they still fit on a phone. */
export const MOST = 8;

export const textOf = ({ op, name }: Command) => (name ? `${op} ${name}` : op);
export const writes = (op: Op) => op === 'cat >' || op === 'cat >>';

/** A folder has something inside, if only nothing yet. A file has lines. */
export interface Item { name: string; inside?: Item[]; lines?: string[] }
/** Why a command did not do it: the name is taken, there is no such folder, a file or a folder is in the way, or the place is not ours. */
export interface Fault { kind: 'taken' | 'missing' | 'file' | 'folder' | 'denied'; /** The word that it stops at. */ name: string; /** What the shell prints. */ said: string }
/** How things are after a command, and what it did. Paths are joined by a stroke, without the first one. */
export interface Moment { root: Item; at: string[]; made: string[]; wrong: Fault[]; wrote: { path: string; old: string[]; lines: string[] } | null }

export const HOME = ['home', 'ali'];
const START: Moment = { root: { name: '/', inside: [{ name: 'home', inside: [{ name: 'ali', inside: [] }] }] }, at: HOME, made: [], wrong: [], wrote: null };
export const pathOf = (at: string[]) => `/${at.join('/')}`;
/** The last word of the prompt is the folder that one stands in. */
export const wordOf = (at: string[]) => at.at(-1) ?? '/';

const find = (root: Item, path: string[]): Item | undefined => path.reduce<Item | undefined>((here, word) => here?.inside?.find((i) => i.name === word), root);
/** The same tree with one thing put in, or put in the place of what has its name. */
const put = (here: Item, [word, ...rest]: string[], item: Item): Item => {
  const old = here.inside!.find((i) => i.name === word);
  const next = rest.length ? put(old!, rest, item) : item;
  return { ...here, inside: old ? here.inside!.map((i) => (i === old ? next : i)) : [...here.inside!, next] };
};
/** Where the way through these folders stops. */
const stop = (root: Item, from: string[], words: string[]): Pick<Fault, 'kind' | 'name'> | null => {
  for (const [n, name] of words.entries()) {
    const item = find(root, [...from, ...words.slice(0, n + 1)]);
    if (!item?.inside) return { kind: item ? 'file' : 'missing', name };
  }
  return null;
};
/** Each name is a way of its own. A space parts two names, unless it stands between quotes. */
const ways = (name: Name) => (name.startsWith('"') ? [[name.slice(1, -1)]] : name.split(' ').map((way) => way.split('/')));
/** An ordinary user makes things in their own folder only. */
const ours = (path: string[]) => path.length > HOME.length && HOME.every((word, n) => path[n] === word);

const WHY: Record<Fault['kind'], string> = { taken: 'File exists', missing: 'No such file or directory', file: 'Not a directory', folder: 'Is a directory', denied: 'Permission denied' };

function after({ root, at }: Moment, { op, name = '', line = 'hello' }: Command): Moment {
  const made: string[] = [];
  const wrong: Fault[] = [];
  let wrote: Moment['wrote'] = null;
  const fail = (kind: Fault['kind'], word: string, way: string[], head: string, quote = ['', '']) => { wrong.push({ kind, name: word, said: `${head}${quote[0]}${way.join('/')}${quote[1]}: ${WHY[kind]}` }); };
  const make = (path: string[], item: Item) => { root = put(root, path, item); made.push(path.join('/')); };

  if (op === 'cd ..') at = at.slice(0, -1);
  else if (op === 'cd') {
    const [way] = ways(name) as [string[]];
    const bad = name ? stop(root, at, way) : null;
    if (bad) fail(bad.kind, bad.name, way, 'bash: cd: '); else at = name ? [...at, ...way] : HOME;
  } else if (op !== 'pwd') {
    for (const way of ways(name)) {
      const folder = op.startsWith('mkdir');
      const [head, quote] = folder ? ['mkdir: cannot create directory ', ['‘', '’']] : op === 'touch' ? ['touch: cannot touch ', ["'", "'"]] : ['bash: ', undefined];
      // With -p every folder on the way is made as well, one after the other. Without it only the last one is.
      for (let n = op === 'mkdir -p' ? 1 : way.length; n <= way.length; n += 1) {
        const part = way.slice(0, n), path = [...at, ...part], word = part.at(-1)!;
        const there = find(root, path);
        const bad = stop(root, at, part.slice(0, -1));
        if (bad) { fail(bad.kind, bad.name, part, head, quote); break; }
        if (there && folder) { if (op === 'mkdir -p' && there.inside) continue; fail(n < way.length ? 'file' : 'taken', word, part, head, quote); break; }
        if (there?.inside && writes(op)) { fail('folder', word, part, head, quote); break; }
        if (!there && !ours(path)) { fail('denied', word, part, head, quote); break; }
        if (!there) make(path, folder ? { name: word, inside: [] } : { name: word, lines: [] });
        if (writes(op)) {
          const old = there?.lines ?? [];
          const lines = op === 'cat >' ? [line] : [...old, line];
          root = put(root, path, { name: word, lines });
          wrote = { path: path.join('/'), old, lines };
        }
      }
    }
  }
  return { root, at, made, wrong, wrote };
}

/** How things are before anything runs, and after each command. */
export const run = (commands: Command[]): Moment[] => commands.reduce<Moment[]>((all, c) => [...all, after(all.at(-1)!, c)], [START]);

export const CASES = {
  space: [{ op: 'mkdir', name: 'a b' }, { op: 'mkdir', name: '"a b"' }],
  inside: [{ op: 'mkdir -p', name: 'a/b' }, { op: 'cd', name: 'a' }, { op: 'pwd' }],
  keep: [{ op: 'cat >', name: 'mn1', line: 'hello' }, { op: 'cat >>', name: 'mn1', line: 'world' }],
  clear: [{ op: 'cat >', name: 'mn1', line: 'hello' }, { op: 'cat >', name: 'mn1', line: 'world' }],
} satisfies Record<string, Command[]>;

/** What the learner builds alone. What is written in the file does not matter. */
export const GOAL: Item = { name: 'ali', inside: [{ name: 'a', inside: [{ name: 'b', inside: [{ name: 'mn1', lines: [] }] }] }] };
const same = (a: Item, b: Item): boolean => a.name === b.name && Boolean(a.inside) === Boolean(b.inside) && (a.inside?.length ?? 0) === (b.inside?.length ?? 0) && (a.inside ?? []).every((i) => b.inside!.some((j) => same(i, j)));
export const built = (root: Item) => same(find(root, HOME)!, GOAL);
