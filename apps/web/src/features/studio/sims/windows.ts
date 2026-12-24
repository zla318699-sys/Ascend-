/** Three things Windows does all day: finds a place by its path, shares the processor, and decides who may touch what. */

// --- paths ---
export interface Folder { name: string; inside?: Folder[] }
export const DISK: Folder = { name: 'C:', inside: [
  { name: 'Users', inside: [{ name: 'Sara', inside: [{ name: 'Documents', inside: [{ name: 'report.docx' }, { name: 'Notes', inside: [{ name: 'stp.txt' }] }] }, { name: 'Desktop', inside: [{ name: 'plan.xlsx' }] }] }, { name: 'Public', inside: [{ name: 'shared.pdf' }] }] },
  { name: 'Windows', inside: [{ name: 'System32', inside: [{ name: 'notepad.exe' }] }] },
  { name: 'Program Files', inside: [] },
] };
export type Step = { kind: 'root' | 'up' | 'stay' | 'down' | 'lost' | 'top'; word: string; at: string[] };

const inside = (path: string[]): Folder[] | null => { let here: Folder | undefined = DISK; for (const p of path.slice(1)) { here = here.inside?.find((f) => f.name.toLowerCase() === p.toLowerCase()); if (!here) return null; } return here.inside ?? null; };
export const textOf = (path: string[]) => (path.length === 1 ? 'C:\\' : path.join('\\'));

/** Walks a path one word at a time, from where one stands or from the top of the disk. */
export function walk(from: string[], path: string): Step[] {
  const steps: Step[] = [];
  const text = path.trim().replaceAll('/', '\\');
  let at = [...from];
  let words = text.split('\\').filter(Boolean);
  if (/^c:/i.test(text)) { at = ['C:']; words = words.slice(1); steps.push({ kind: 'root', word: 'C:\\', at }); } else if (text.startsWith('\\')) { at = ['C:']; steps.push({ kind: 'root', word: '\\', at }); }
  for (const word of words) {
    if (word === '.') { steps.push({ kind: 'stay', word, at }); continue; }
    if (word === '..') { if (at.length === 1) { steps.push({ kind: 'top', word, at }); continue; } at = at.slice(0, -1); steps.push({ kind: 'up', word, at }); continue; }
    const next = inside(at)?.find((f) => f.name.toLowerCase() === word.toLowerCase());
    if (!next) { steps.push({ kind: 'lost', word, at }); return steps; }
    at = [...at, next.name];
    steps.push({ kind: 'down', word: next.name, at });
  }
  return steps;
}
/** The shortest way from one folder to a place, told from where one stands. */
export function relative(from: string[], to: string[]): string {
  let same = 0;
  while (same < from.length && same < to.length && from[same] === to[same]) same += 1;
  return [...from.slice(same).map(() => '..'), ...to.slice(same)].join('\\') || '.';
}

// --- processes ---
export interface Job { id: string; needs: number; arrives: number }
export interface Slice { at: number; run: string | null; ready: string[]; left: Record<string, number>; done: string[] }
/** Round robin: each process gets a short turn, and one that is not done goes to the back of the line. */
export function roundRobin(jobs: Job[], turn: number): Slice[] {
  const left: Record<string, number> = Object.fromEntries(jobs.map((j) => [j.id, j.needs]));
  const line: string[] = [];
  const done: string[] = [];
  const slices: Slice[] = [];
  let at = 0;
  const come = (from: number, to: number) => { for (const j of jobs) if (j.arrives > from && j.arrives <= to) line.push(j.id); };
  come(-1, 0);
  while (done.length < jobs.length && slices.length < 60) {
    const run = line.shift() ?? null;
    if (run === null) { slices.push({ at, run, ready: [], left: { ...left }, done: [...done] }); come(at, at + 1); at += 1; continue; }
    const time = Math.min(turn, left[run]!);
    slices.push({ at, run, ready: [...line], left: { ...left }, done: [...done] });
    come(at, at + time);
    at += time;
    left[run]! -= time;
    if (left[run] === 0) done.push(run); else line.push(run);
  }
  slices.push({ at, run: null, ready: [], left: { ...left }, done: [...done] });
  return slices;
}

// --- permissions ---
export const RIGHTS = ['read', 'write', 'full'] as const;
export type Right = (typeof RIGHTS)[number];
export interface Rule { who: string; kind: 'allow' | 'deny'; right: Right; inherited: boolean }
const HOLDS: Record<Right, Right[]> = { read: ['read'], write: ['read', 'write'], full: ['read', 'write', 'full'] };
/** Denying to read denies everything that needs reading. */
const TAKES: Record<Right, Right[]> = { read: ['read', 'write', 'full'], write: ['write', 'full'], full: ['full'] };
export interface Verdict { right: Right; may: boolean; by: Rule | null }
/** What a person may really do: their own rules and their groups', with a direct rule before an inherited one, and a denial before a permission. */
export function effective(groups: string[], rules: Rule[]): Verdict[] {
  return RIGHTS.map((right) => {
    const mine = rules.filter((r) => groups.includes(r.who));
    for (const inherited of [false, true]) {
      const deny = mine.find((r) => r.inherited === inherited && r.kind === 'deny' && TAKES[r.right].includes(right));
      if (deny) return { right, may: false, by: deny };
      const allow = mine.find((r) => r.inherited === inherited && r.kind === 'allow' && HOLDS[r.right].includes(right));
      if (allow) return { right, may: true, by: allow };
    }
    return { right, may: false, by: null };
  });
}
/** Over the network both doors must be open, so the narrower one decides. */
export const overNetwork = (local: Verdict[], share: Right | null): Verdict[] => local.map((v) => ({ ...v, may: v.may && share !== null && HOLDS[share].includes(v.right) }));
