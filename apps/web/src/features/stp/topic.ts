import type { Topic } from './state';

/** Whether a lesson happens in this lab: ASCEND's own, or one from the learner's file that names the same idea. */
export const inLab = (lesson: string | undefined): boolean => /(^|[^\p{L}\p{N}])(r?stp|spanning[ -]tree|شجرة الامتداد)($|[^\p{L}\p{N}])/iu.test(lesson ?? '');

const NAMES: [RegExp, Topic][] = [[/storm|عاصف/i, 'storm'], [/root bridge|bridge id|الجسر الجذري/i, 'root'], [/port roles?|root port|designated|المنافذ/i, 'ports'], [/./, 'tree']];
/** Where the lab begins for this part. */
export const topicOf = (part: string | undefined): Topic | undefined => (part ? NAMES.find(([name]) => name.test(part))![1] : undefined);
