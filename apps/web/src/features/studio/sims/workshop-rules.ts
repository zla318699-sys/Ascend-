/* One year of a small workshop. Its owner has three abilities or two of them, and the year asks for each at a stop of its own. */

export const ABILITIES = ['knowledge', 'skills', 'traits'] as const;
export type Ability = (typeof ABILITIES)[number];
export const STOPS = ['open', 'first', 'problem', 'rival'] as const;
export type Stop = (typeof STOPS)[number];
/** Somewhere on the road: one of its stops, or the end of it. */
export type Place = Stop | 'end';
/** What is missing. One at a time, because that is how the rule is told. */
export type Missing = Ability | null;
/** One step of the year. `help` is the stop passed after all, with somebody who can do the work. */
export type Moment = { kind: 'ready'; at: 'start' } | { kind: 'pass'; at: Place } | { kind: 'stop' | 'help'; at: Stop };
export type Sign = 'ahead' | 'here' | 'passed' | 'helped' | 'stopped';

/** The cases, in their order, by what is missing in each. */
export const CASES: readonly Missing[] = ['knowledge', 'skills', 'traits', null];
/** Two abilities are enough to open, so opening asks for none by name. */
const ASKS: Record<Ability, Stop> = { skills: 'first', traits: 'problem', knowledge: 'rival' };

export const stopOf = (missing: Missing): Stop | null => (missing ? ASKS[missing] : null);
export const toggle = (missing: Missing, pressed: Ability): Missing => (missing === pressed ? null : pressed);

/** The year from its first day to where it stops. Somebody else can lend their skills, and neither knowledge nor traits. */
export function walk(missing: Missing, partner: boolean): Moment[] {
  const way: Moment[] = [{ kind: 'ready', at: 'start' }];
  for (const at of STOPS) {
    if (at !== stopOf(missing)) { way.push({ kind: 'pass', at }); continue; }
    way.push({ kind: 'stop', at });
    if (missing !== 'skills' || !partner) return way;
    way.push({ kind: 'help', at });
  }
  return [...way, { kind: 'pass', at: 'end' }];
}

/** What stands at a place on the road when the year has come as far as `step`. */
export function signAt(way: Moment[], step: number, place: Place): Sign {
  const seen = way.slice(0, step + 1);
  const last = seen.findLast((m) => m.at === place);
  if (!last) return 'ahead';
  if (last.kind === 'help') return 'helped';
  if (last.kind === 'stop') return 'stopped';
  return last === seen.at(-1) ? 'here' : 'passed';
}
