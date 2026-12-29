import type { Schemas } from '@/api/types';

/*
 * The road out of the server's answers: which lesson it is, what each station shows, and what comes next. Nothing here
 * draws, and nothing here asks. The rules are in docs/superpowers/specs/2026-12-29-the-road.md.
 */
export type Home = Schemas['HomeOut'];
export type Lesson = Schemas['LessonOut'];
export type Queue = Schemas['QueueOut'];

/** What a station says, by a shape and a word and never by its colour alone. */
export type State = 'understood' | 'fading' | 'parked' | 'here' | 'not-yet';
export interface Station {
  /** Its place in the lesson, from 0. */
  at: number;
  idea: string | undefined;
  title: string;
  state: State;
  /** How its part ended, as the server says it. */
  was: Lesson['states'][number];
  /** Cards of its idea that wait for a review now. */
  cards: number;
  /** It was not lit yet when this device last showed the road. */
  fresh: boolean;
}
export interface Road {
  lesson: Lesson;
  stations: Station[];
  /** Where the learner stands. Nowhere, when nothing is left of the lesson. */
  here: Station | null;
  /** The lesson to go on with after this one. */
  next: Lesson | null;
  /** Lessons that are not finished yet, besides this one. */
  left: number;
  /** For one part. */
  minutes: number;
}
/** The ideas that were lit when this device last showed the road, for each lesson. */
export type Before = Record<string, string[]>;

/** The subjects that have a world so far, by what their learners call them. Any other subject keeps the page that it has. */
export const worldOf = (subject: { title: string }): 'switching' | null => (/switching/i.test(subject.title) ? 'switching' : null);

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
/** By the calendar: a review that opens at midnight is tomorrow's, also at five to twelve. */
export const daysUntil = (day: Date, now: Date): number => Math.round((midnight(day) - midnight(now)) / 86_400_000);

const isDue = (now: Date) => (card: { due_at: string }) => Date.parse(card.due_at) <= now.getTime();
/** Cards of all subjects that wait for a review now. */
export const dueIn = (queue: Queue | undefined, now: Date) => queue?.cards.filter(isDue(now)).length ?? 0;
const cardsOf = (queue: Queue | undefined, now: Date) => {
  const waiting = new Map<string, number>();
  for (const card of queue?.cards.filter(isDue(now)) ?? []) if (card.concept_id) waiting.set(card.concept_id, (waiting.get(card.concept_id) ?? 0) + 1);
  return waiting;
};

const lit = (lesson: Lesson) => lesson.concept_ids.filter((_, i) => lesson.states[i] === 'done');
export const litIn = (lessons: Lesson[]): Before => Object.fromEntries(lessons.map((l) => [l.id, lit(l)]));

/** The lesson that is open, or the first that is not finished, or one with a part that was left for later, or the last. */
export function standAt(lessons: Lesson[], home: Pick<Home, 'continue_lesson'>, subjectId: string): Lesson | null {
  const open = home.continue_lesson;
  // The answer about today can be the older of the two: a lesson that is over is not gone on with.
  return (open?.subject_id === subjectId ? lessons.find((l) => l.id === open.lesson_id && (l.session_id || l.status !== 'completed')) : undefined)
    ?? lessons.find((l) => l.session_id) ?? lessons.find((l) => l.status !== 'completed') ?? lessons.find((l) => l.parked > 0) ?? lessons.at(-1) ?? null;
}

interface Answers { lessons: Lesson[]; queue: Queue | undefined; home: Pick<Home, 'continue_lesson'>; subjectId: string; /** The lesson that was picked from the list. */ chosen: string | undefined; before: Before | undefined; now: Date }
export function roadOf({ lessons, queue, home, subjectId, chosen, before, now }: Answers): Road | null {
  const stand = standAt(lessons, home, subjectId);
  if (!stand) return null;
  const isNew = (l: Lesson, idea: string) => before?.[l.id] !== undefined && !before[l.id]!.includes(idea);
  // Whoever has just finished a lesson sees all of it lit, once, before the next one.
  const finished = stand.status === 'new' ? lessons.find((l) => l.status === 'completed' && lit(l).some((idea) => isNew(l, idea))) : undefined;
  const lesson = lessons.find((l) => l.id === chosen) ?? finished ?? stand;
  const waiting = cardsOf(queue, now);
  const stop = [lesson.states.indexOf('now'), lesson.states.indexOf('left'), lesson.states.indexOf('parked')].find((i) => i >= 0);
  const stations = lesson.concepts.map((title, at): Station => {
    const idea = lesson.concept_ids[at];
    const was = lesson.states[at] ?? 'left';
    const cards = (idea && waiting.get(idea)) || 0;
    const state: State = at === stop ? 'here' : was === 'done' ? (cards > 0 ? 'fading' : 'understood') : was === 'parked' ? 'parked' : 'not-yet';
    return { at, idea, title, state, was, cards, fresh: was === 'done' && idea !== undefined && isNew(lesson, idea) };
  });
  return {
    lesson, stations, here: stations.find((s) => s.state === 'here') ?? null,
    next: stand.id !== lesson.id && stand.states.some((s) => s !== 'done') ? stand : null,
    left: lessons.filter((l) => l.id !== lesson.id && l.status !== 'completed').length,
    minutes: Math.max(1, Math.ceil(lesson.minutes / Math.max(1, stations.length))),
  };
}

/** What stands beside the one gold button. */
export type Card =
  | { kind: 'part'; lead: 'first' | 'turn' | 'parked'; station: Station }
  | { kind: 'lit'; lit: Station[]; station: Station }
  | { kind: 'lesson'; next: Lesson }
  | { kind: 'all' };
export function cardOf({ stations, here, next }: Road): Card {
  if (!here) return next ? { kind: 'lesson', next } : { kind: 'all' };
  const fresh = stations.filter((s) => s.fresh);
  if (fresh.length > 0) return { kind: 'lit', lit: fresh, station: here };
  return { kind: 'part', lead: here.was === 'parked' ? 'parked' : here.at === 0 && stations.every((s) => s.was !== 'done') ? 'first' : 'turn', station: here };
}

/** The one line under it, for the review whose turn it is. It always says something. */
export type Line = { kind: 'idea'; station: Station } | { kind: 'due'; count: number } | { kind: 'next' | 'first'; days: number } | { kind: 'none' };
export function lineOf(road: Road, { queue, home, ladder, now }: { queue: Queue | undefined; home: Pick<Home, 'due' | 'next_review_at'>; ladder: number[]; now: Date }): Line {
  const fading = road.stations.filter((s) => s.state === 'fading').sort((a, b) => b.cards - a.cards)[0];
  if (fading) return { kind: 'idea', station: fading };
  const count = queue ? dueIn(queue, now) : home.due;
  if (count > 0) return { kind: 'due', count };
  const soon = queue?.cards.map((c) => c.due_at).sort()[0] ?? queue?.next_due_at ?? home.next_review_at;
  if (soon) return { kind: 'next', days: daysUntil(new Date(soon), now) };
  return road.stations.some((s) => s.was === 'done') ? { kind: 'none' } : { kind: 'first', days: ladder[0] ?? 1 };
}

/** The fewer lessons are left, the nearer the exam stands. Its own date says more, when it has one. */
export type Exam = { left: number } & ({ kind: 'day'; days: number } | { kind: 'lessons' | 'ready' });
export function examOf(road: Road, home: Pick<Home, 'next_exam'>, subjectId: string): Exam {
  const { left } = road;
  if (home.next_exam?.subject_id === subjectId) return { kind: 'day', days: home.next_exam.days_left, left };
  return { kind: left === 0 && road.lesson.status === 'completed' ? 'ready' : 'lessons', left };
}

/** Where the button of a station leads. */
export type Way =
  | { kind: 'review' | 'practice'; idea: string }
  | { kind: 'start'; lesson: string; at?: number; onlyParked?: true; /** The lesson is open further back, and goes on from there. */ from?: Station };
export function wayInto({ lesson, here }: Road, { state, idea, at, was }: Station): Way {
  const open = Boolean(lesson.session_id);
  if (idea && state === 'fading') return { kind: 'review', idea };
  if (idea && (state === 'understood' || (state === 'parked' && open))) return { kind: 'practice', idea };
  if (state === 'here') return { kind: 'start', lesson: lesson.id, ...(was === 'parked' ? { onlyParked: true } : {}) };
  return { kind: 'start', lesson: lesson.id, ...(open && here ? { from: here } : { at }) };
}

export type Level = Record<'understood' | 'fading' | 'not-yet', number>;
/** All parts of all lessons of a subject. What was left for later is not understood yet. */
export function levelOf(lessons: Lesson[], queue: Queue | undefined, now: Date): Level {
  const waiting = cardsOf(queue, now);
  const level: Level = { understood: 0, fading: 0, 'not-yet': 0 };
  for (const l of lessons) l.concept_ids.forEach((idea, i) => { level[l.states[i] !== 'done' ? 'not-yet' : waiting.has(idea) ? 'fading' : 'understood'] += 1; });
  return level;
}
