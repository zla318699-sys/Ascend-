import type { Schemas } from '@/api/types';

type Lesson = Schemas['LessonOut'];

/** The part a lesson goes on from: the open one, or else the first that is left. Nothing when all of it is done. */
export const nextPart = (lesson: Lesson): number | null => { const now = lesson.states.indexOf('now'); const at = now >= 0 ? now : lesson.states.indexOf('left'); return at >= 0 ? at : null; };
/** What the button of a lesson says and does: go on with what is left, take the parts left for later, or all of it again. */
export const wayOn = (lesson: Lesson): 'study.continue' | 'study.start' | 'study.onlyParked' | 'study.again' => (lesson.status === 'active' ? 'study.continue' : lesson.status === 'new' ? 'study.start' : lesson.parked > 0 ? 'study.onlyParked' : 'study.again');
