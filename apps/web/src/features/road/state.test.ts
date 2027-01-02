import type { Schemas } from '@/api/types';
import { daysUntil } from '@/i18n/days';
import { cardOf, examOf, levelOf, lineOf, litIn, roadOf, standAt, subjectOn, wayInto, type Before, type Home, type Lesson, type Queue } from './state';

const NOW = new Date('2026-12-29T10:00:00');
const SUBJECT = 'sw';
const day = (n: number) => { const d = new Date(NOW); d.setDate(d.getDate() + n); return d.toISOString(); };
type Part = Lesson['states'][number];

/** A lesson of Switching. The idea of its part `n` is called `<id>.<n>`. */
const lesson = (id: string, states: Part[], more: Partial<Lesson> = {}): Lesson => {
  const open = states.includes('now');
  const over = !open && !states.includes('left');
  return {
    id, subject_id: SUBJECT, document_id: null, title: `درس ${id}`, minutes: 14, origin: 'starter', exam_hits: 0, source: null, needs: [],
    concepts: states.map((_, i) => `جزء ${id}.${i}`), concept_ids: states.map((_, i) => `${id}.${i}`), states,
    done: states.filter((s) => s === 'done').length, parked: states.filter((s) => s === 'parked').length,
    status: over ? 'completed' : open || states.some((s) => s !== 'left') ? 'active' : 'new', session_id: open ? `s-${id}` : null, ...more,
  } as Lesson;
};
const card = (idea: string | null, due: number, id = `${idea}/${due}/${Math.random()}`) => ({ id, concept_id: idea, due_at: day(due) });
const queue = (...cards: ReturnType<typeof card>[]) => ({ due: cards.filter((c) => c.due_at <= NOW.toISOString()).length, cards, next_due_at: null }) as unknown as Queue;
const home = (more: Partial<Home> = {}) => ({ continue_lesson: null, due: 0, next_review_at: null, next_exam: null, subjects: [], ...more }) as unknown as Home;
const at = (lessonId: string, subject = SUBJECT) => ({ lesson_id: lessonId, subject_id: subject, session_id: 's', title: '', subject: '', part: 1, total: 4 });
const road = (lessons: Lesson[], more: { queue?: Queue; home?: Home; chosen?: string; before?: Before } = {}) => roadOf({ lessons, queue: more.queue ?? queue(), home: more.home ?? home(), subjectId: SUBJECT, chosen: more.chosen, before: more.before, now: NOW })!;
const L4: Part[] = ['left', 'left', 'left', 'left'];
const D4: Part[] = ['done', 'done', 'done', 'done'];

describe('which subject stands on the road', () => {
  const subject = (id: string, concepts = 4) => ({ id, title: id, concepts }) as Schemas['SubjectGrowth'];
  const of = (subjects: Schemas['SubjectGrowth'][], more: Partial<Home> = {}, last: string | null = null) => subjectOn(home({ subjects, ...more }), last)?.id;
  const ALL = [subject('linux'), subject('wan'), subject('kab')];
  it('is the one that was there last on this device', () => { expect(of(ALL, {}, 'kab')).toBe('kab'); });
  it('is the one with the open lesson on a new device, and else the first', () => {
    expect(of(ALL, { continue_lesson: at('a', 'wan') as Home['continue_lesson'] })).toBe('wan');
    expect(of(ALL)).toBe('linux');
  });
  it('is another one when the last was deleted, or belongs to somebody else who signed in here', () => { expect(of(ALL, {}, 'gone')).toBe('linux'); });
  it('is none that has no idea yet, such as one whose files have not been read', () => {
    expect(of([subject('mine', 0), subject('wan')], {}, 'mine')).toBe('wan');
    expect(of([subject('mine', 0)])).toBeUndefined();
  });
});

describe('the lesson that the road opens with', () => {
  it('is the one that is open now, when it is of this subject', () => {
    const all = [lesson('a', D4), lesson('b', L4), lesson('c', ['done', 'now', 'left', 'left'])];
    expect(standAt(all, home({ continue_lesson: at('c') }), SUBJECT)?.id).toBe('c');
  });
  it('is not one of another subject: then it is the one of this subject that has been opened, or the first that is left', () => {
    const other = home({ continue_lesson: at('x', 'db') });
    expect(standAt([lesson('a', D4), lesson('b', L4), lesson('c', ['now', 'left', 'left', 'left'])], other, SUBJECT)?.id).toBe('c');
    expect(standAt([lesson('a', D4), lesson('b', L4), lesson('c', L4)], other, SUBJECT)?.id).toBe('b');
  });
  it('is one with a part that was left for later, when all are finished, and else the last', () => {
    expect(standAt([lesson('a', D4), lesson('b', ['done', 'parked', 'done', 'done']), lesson('c', D4)], home(), SUBJECT)?.id).toBe('b');
    expect(standAt([lesson('a', D4), lesson('b', D4)], home(), SUBJECT)?.id).toBe('b');
  });
  it('is not one that is over, also while the answer about today still says that it is open', () => {
    const all = [lesson('a', D4), lesson('b', L4), lesson('c', D4)];
    expect(standAt(all, home({ continue_lesson: at('c') }), SUBJECT)?.id).toBe('b');
    const road = roadOf({ lessons: all, queue: queue(), home: home({ continue_lesson: at('c') }), subjectId: SUBJECT, chosen: 'c', before: undefined, now: NOW })!;
    expect(cardOf(road)).toMatchObject({ kind: 'lesson', next: { id: 'b' } });
  });
  it('is none where there is no lesson', () => { expect(standAt([], home(), SUBJECT)).toBeNull(); expect(roadOf({ lessons: [], queue: queue(), home: home(), subjectId: SUBJECT, chosen: undefined, before: undefined, now: NOW })).toBeNull(); });
});

describe('the stations', () => {
  const states = (...args: Parameters<typeof road>) => road(...args).stations.map((s) => s.state);
  it('stand in the order of study, each with its idea', () => {
    expect(road([lesson('a', L4)]).stations.map((s) => [s.at, s.idea, s.title])).toEqual([[0, 'a.0', 'جزء a.0'], [1, 'a.1', 'جزء a.1'], [2, 'a.2', 'جزء a.2'], [3, 'a.3', 'جزء a.3']]);
  });
  it('are understood while their idea is remembered, and fade when a card of it is due', () => {
    const waiting = queue(card('a.1', -1), card('a.1', 0), card('a.0', 1), card('zz', -1), card(null, -1));
    expect(states([lesson('a', ['done', 'done', 'now', 'left'])], { queue: waiting })).toEqual(['understood', 'fading', 'here', 'not-yet']);
    expect(road([lesson('a', ['done', 'done', 'now', 'left'])], { queue: waiting }).stations.map((s) => s.cards)).toEqual([0, 2, 0, 0]);
  });
  it('say where someone stands once, and never twice', () => {
    expect(states([lesson('a', L4)])).toEqual(['here', 'not-yet', 'not-yet', 'not-yet']);
    expect(states([lesson('a', ['done', 'left', 'left', 'left'])])).toEqual(['understood', 'here', 'not-yet', 'not-yet']);
    // Somebody began at the third part: the first one is still to come.
    expect(states([lesson('a', ['left', 'left', 'done', 'now'])])).toEqual(['not-yet', 'not-yet', 'understood', 'here']);
    for (const s of [L4, D4, ['done', 'parked', 'now', 'left'], ['parked', 'parked', 'done', 'done']] as Part[][]) expect(states([lesson('a', s)]).filter((x) => x === 'here').length).toBeLessThanOrEqual(1);
  });
  it('keep a part that was left for later apart from one that fades, also when a card of it is due', () => {
    expect(states([lesson('a', ['done', 'parked', 'now', 'left'])], { queue: queue(card('a.1', -1)) })).toEqual(['understood', 'parked', 'here', 'not-yet']);
  });
  it('stand at the part that was left for later when nothing else is left of the lesson', () => {
    expect(states([lesson('a', ['done', 'parked', 'parked', 'done'])])).toEqual(['understood', 'here', 'parked', 'understood']);
  });
  it('do not light a part that was only asked about in practice', () => {
    expect(states([lesson('a', L4)], { queue: queue(card('a.2', -1)) })).toEqual(['here', 'not-yet', 'not-yet', 'not-yet']);
  });
  it('do without the queue when it could not be read', () => {
    expect(roadOf({ lessons: [lesson('a', ['done', 'now', 'left', 'left'])], queue: undefined, home: home(), subjectId: SUBJECT, chosen: undefined, before: undefined, now: NOW })!.stations.map((s) => s.state)).toEqual(['understood', 'here', 'not-yet', 'not-yet']);
  });
  it('take part in a lesson of any length', () => { for (const n of [1, 2, 3, 5, 9]) expect(road([lesson('a', Array<Part>(n).fill('left'))]).stations).toHaveLength(n); });
});

describe('what has just been lit', () => {
  const now = lesson('a', ['done', 'done', 'now', 'left']);
  it('is what was not lit when this device last showed the road', () => {
    expect(road([now], { before: { a: ['a.0'] } }).stations.map((s) => s.fresh)).toEqual([false, true, false, false]);
    expect(road([now], { before: { a: ['a.0', 'a.1'] } }).stations.some((s) => s.fresh)).toBe(false);
  });
  it('is nothing on a device that never showed this lesson', () => {
    expect(road([now]).stations.some((s) => s.fresh)).toBe(false);
    expect(road([now], { before: { b: [] } }).stations.some((s) => s.fresh)).toBe(false);
  });
  it('keeps the road at a lesson that was finished a moment ago, until someone goes on', () => {
    const all = [lesson('a', D4), lesson('b', L4)];
    const before = { a: ['a.0', 'a.1', 'a.2'], b: [] };
    expect(road(all, { before }).lesson.id).toBe('a');
    expect(road(all, { before, chosen: 'b' }).lesson.id).toBe('b');
    expect(road(all, { before: { a: ['a.0', 'a.1', 'a.2', 'a.3'], b: [] } }).lesson.id).toBe('b');
    // It was finished somewhere else, and the next one is under way already.
    expect(road([lesson('a', D4), lesson('b', ['done', 'now', 'left', 'left'])], { before }).lesson.id).toBe('b');
  });
});

describe('what the device keeps of the road', () => {
  it('is which ideas of each lesson were lit', () => { expect(litIn([lesson('a', ['done', 'parked', 'done', 'now']), lesson('b', L4)])).toEqual({ a: ['a.0', 'a.2'], b: [] }); });
});

describe('the one button', () => {
  it('begins the first part, or the one whose turn it is', () => {
    expect(cardOf(road([lesson('a', L4)]))).toMatchObject({ kind: 'part', lead: 'first', station: { at: 0 } });
    expect(cardOf(road([lesson('a', ['done', 'done', 'now', 'left'])]))).toMatchObject({ kind: 'part', lead: 'turn', station: { at: 2 } });
    expect(cardOf(road([lesson('a', ['done', 'parked', 'done', 'done'])]))).toMatchObject({ kind: 'part', lead: 'parked', station: { at: 1 } });
  });
  it('goes on after a part that has just been lit, and names it', () => {
    const lit = cardOf(road([lesson('a', ['done', 'done', 'now', 'left'])], { before: { a: ['a.0'] } }));
    expect(lit).toMatchObject({ kind: 'lit', lit: [{ at: 1 }], station: { at: 2 } });
  });
  it('goes on to the next lesson after a finished one, and to questions after the last', () => {
    const all = [lesson('a', D4), lesson('b', L4)];
    expect(cardOf(road(all, { chosen: 'a' }))).toMatchObject({ kind: 'lesson', next: { id: 'b' } });
    expect(cardOf(road([lesson('a', D4), lesson('b', D4)]))).toEqual({ kind: 'all' });
  });
  it('says how long one part takes, rounded up', () => {
    expect(road([lesson('a', L4)]).minutes).toBe(4);
    expect(road([lesson('a', L4, { minutes: 13 })]).minutes).toBe(4);
    expect(road([lesson('a', ['left'], { minutes: 0 })]).minutes).toBe(1);
  });
});

describe('the line under it', () => {
  const line = (lessons: Lesson[], more: Parameters<typeof road>[1] = {}, ladder = [1, 4, 7]) => lineOf(road(lessons, more), { queue: more.queue, home: more.home ?? home(), ladder, now: NOW });
  const mid = [lesson('a', ['done', 'done', 'now', 'left'])];
  it('leads to the station that fades with the most cards', () => {
    expect(line(mid, { queue: queue(card('a.0', -1), card('a.1', -1), card('a.1', -2)) })).toMatchObject({ kind: 'idea', station: { at: 1, cards: 2 } });
  });
  it('leads to what is due elsewhere when nothing fades here', () => {
    expect(line(mid, { queue: queue(card('zz', -1), card(null, -1)) })).toEqual({ kind: 'due', count: 2 });
  });
  it('says when the next review is, and on the first day when the first one will be', () => {
    expect(line(mid, { queue: queue(card('a.0', 1)) })).toEqual({ kind: 'next', days: 1 });
    expect(line(mid, { queue: queue(), home: home({ next_review_at: day(6) }) })).toEqual({ kind: 'next', days: 6 });
    expect(line([lesson('a', L4)])).toEqual({ kind: 'first', days: 1 });
    expect(line([lesson('a', L4)], {}, [2, 4, 7])).toEqual({ kind: 'first', days: 2 });
  });
  it('does not promise a first review to someone who has learned something', () => { expect(line(mid, { queue: queue() })).toEqual({ kind: 'none' }); });
  it('trusts the count of the home page while the queue cannot be read', () => {
    expect(lineOf(roadOf({ lessons: mid, queue: undefined, home: home({ due: 3 }), subjectId: SUBJECT, chosen: undefined, before: undefined, now: NOW })!, { queue: undefined, home: home({ due: 3 }), ladder: [1], now: NOW })).toEqual({ kind: 'due', count: 3 });
  });
});

describe('the exam at the end of the road', () => {
  const all = [lesson('a', L4), lesson('b', L4), lesson('c', L4)];
  const exam = (days: number, subject = SUBJECT) => home({ next_exam: { id: 'e', day: '2027-01-05', days_left: days, subject: '', subject_id: subject, title: '' } as Home['next_exam'] });
  it('says its days when it has a date', () => { expect(examOf(road(all), exam(7), SUBJECT)).toEqual({ kind: 'day', days: 7, left: 2 }); });
  it('says how many lessons are left when the date is of another subject, or there is none', () => {
    expect(examOf(road(all), exam(7, 'db'), SUBJECT)).toEqual({ kind: 'lessons', left: 2 });
    expect(examOf(road([lesson('a', D4), lesson('b', D4), lesson('c', ['now', 'left', 'left', 'left'])]), home(), SUBJECT)).toEqual({ kind: 'lessons', left: 0 });
  });
  it('can be tried when all is finished', () => { expect(examOf(road([lesson('a', D4)]), home(), SUBJECT)).toEqual({ kind: 'ready', left: 0 }); });
});

describe('what the button of a station does', () => {
  const into = (lessons: Lesson[], i: number, more: Parameters<typeof road>[1] = {}) => { const r = road(lessons, more); return wayInto(r, r.stations[i]!); };
  const open = [lesson('a', ['done', 'done', 'now', 'left'])];
  it('opens the review of an idea that fades', () => { expect(into(open, 1, { queue: queue(card('a.1', -1)) })).toEqual({ kind: 'review', idea: 'a.1' }); });
  it('asks questions on one that is understood', () => { expect(into(open, 0)).toEqual({ kind: 'practice', idea: 'a.0' }); });
  it('goes on with the lesson where someone stands', () => { expect(into(open, 2)).toEqual({ kind: 'start', lesson: 'a' }); });
  it('goes on from there for a later part too: the server keeps one open sitting for a lesson, and begins no second one', () => { expect(into(open, 3)).toEqual({ kind: 'start', lesson: 'a', from: expect.objectContaining({ at: 2 }) }); });
  it('begins at any part while the lesson is not open', () => {
    const closed = [lesson('a', ['done', 'left', 'left', 'left'], { session_id: null })];
    expect(into(closed, 1)).toEqual({ kind: 'start', lesson: 'a' });
    expect(into(closed, 3)).toEqual({ kind: 'start', lesson: 'a', at: 3 });
  });
  it('takes a part that was left for later again, or asks questions on it while the lesson is open', () => {
    expect(into([lesson('a', ['done', 'parked', 'parked', 'done'])], 1)).toEqual({ kind: 'start', lesson: 'a', onlyParked: true });
    expect(into([lesson('a', ['done', 'parked', 'parked', 'done'])], 2)).toEqual({ kind: 'start', lesson: 'a', at: 2 });
    expect(into([lesson('a', ['parked', 'done', 'now', 'left'])], 0)).toEqual({ kind: 'practice', idea: 'a.0' });
  });
});

describe('the level in a subject', () => {
  it('counts every part of every lesson once', () => {
    const all = [lesson('a', D4), lesson('b', D4), lesson('c', ['done', 'parked', 'now', 'left'])];
    expect(levelOf(all, queue(card('b.2', -1), card('c.1', -1)), NOW)).toEqual({ understood: 8, fading: 1, 'not-yet': 3 });
  });
});

describe('days', () => {
  it('are counted by the calendar, not by hours', () => {
    expect(daysUntil(new Date('2026-12-30T00:01:00'), new Date('2026-12-29T23:59:00'))).toBe(1);
    expect(daysUntil(new Date('2026-12-29T23:59:00'), new Date('2026-12-29T00:01:00'))).toBe(0);
    expect(daysUntil(new Date('2026-12-25T12:00:00'), NOW)).toBe(-4);
  });
});
