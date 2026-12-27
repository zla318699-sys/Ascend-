import type { Topic } from './state';

/** Whether a lesson happens in this lab: ASCEND's own, or one from the learner's file that names the same idea. */
export const inLab = (lesson: string | undefined): boolean => /(^|[^\p{L}\p{N}])(r?stp|spanning[ -]tree|شجرة الامتداد)($|[^\p{L}\p{N}])/iu.test(lesson ?? '');

const NAMES: [RegExp, Topic][] = [[/storm|عاصف/i, 'storm'], [/root bridge|bridge id|الجسر الجذري/i, 'root'], [/port roles?|root port|designated|المنافذ/i, 'ports'], [/./, 'tree']];
/** Where the lab begins for this part. */
export const topicOf = (part: string | undefined): Topic | undefined => (part ? NAMES.find(([name]) => name.test(part))![1] : undefined);

const keyOf = (session: string) => `ascend.room.${session}`;
const known = new Map<string, boolean>();
/**
 * Where this session happens. A question does not say which lesson it belongs to, because the name would give the answer
 * away. So the room is remembered from the step before, also when the page is loaded again in the middle of a question.
 */
export function staysInLab(session: string, lesson: string | undefined): boolean {
  if (lesson) {
    const here = inLab(lesson);
    if (known.get(session) !== here) {
      known.set(session, here);
      try { sessionStorage.setItem(keyOf(session), here ? 'stp' : ''); } catch { /* private mode: remembered until the page is closed */ }
    }
    return here;
  }
  const kept = known.get(session);
  if (kept !== undefined) return kept;
  try { return sessionStorage.getItem(keyOf(session)) === 'stp'; } catch { return false; }
}
