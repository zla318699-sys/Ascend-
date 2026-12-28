import type { Tree } from './core';

/**
 * The words that a file of the app says, out of the one list. The build asks this for every file (vite.config.ts) and
 * the app itself never does. A key stands in the code whole, as TypeScript asks of it, or up to the part that comes from
 * somewhere else: then all of that group is said. A bare section, such as 'review', is a word of a group only for tx().
 */
export function saidBy(source: string, list: Tree): Tree | null {
  const said: Tree = {};
  const take = (path: string[], open: boolean) => {
    let from: Tree = list;
    let to = said;
    for (const part of path.slice(0, -1)) {
      const next = from[part];
      if (typeof next !== 'object') return;
      from = next as Tree;
      to = (to[part] ??= {}) as Tree;
    }
    const last = path.at(-1)!;
    // An open end may stop in the middle of a name.
    for (const name of open ? Object.keys(from).filter((key) => key.startsWith(last)) : [last]) if (from[name] !== undefined) to[name] = from[name];
  };
  const key = new RegExp(`(tx\\(\\s*)?(['"\`])((?:${Object.keys(list).join('|')})(?:\\.\\w+)*)(\\.?\\$\\{|\\2)`, 'g');
  for (const [, group, , path, end] of source.matchAll(key)) {
    const parts = path!.split('.');
    if (end!.endsWith('{')) take(end!.startsWith('.') ? [...parts, ''] : parts, true);
    else if (parts.length > 1 || group) take(parts, false);
  }
  const full = (tree: Tree): boolean => Object.values(tree).some((v) => typeof v === 'string' || full(v as Tree));
  return full(said) ? said : null;
}
