import type { Schemas } from '@/api/types';

/**
 * What the Style Lab shows. It is a made-up learner, the same in every style, so that only the style differs between two
 * pictures. The lab says so on the page, and none of this is ever mixed with anyone's own data.
 */
const day = (back: number) => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('en-CA'); };
const id = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;

export const SUBJECTS: Schemas['SubjectOut'][] = ['شبكات متسعة WAN', 'قواعد بيانات متقدمة', 'معامل تطبيقية', 'نظم تشغيل Linux'].map((title, i) => ({ id: id(i + 1), title, description: '', origin: 'user', archived_at: null, concepts: [12, 9, 14, 8][i]!, documents: [3, 2, 4, 1][i]! }));
const growth = SUBJECTS.map((s, i) => ({ id: s.id, title: s.title, origin: s.origin, concepts: s.concepts, seen: [9, 6, 3, 0][i]!, mastered: [5, 2, 1, 0][i]!, fading: [2, 1, 0, 0][i]!, mastery: [0.62, 0.41, 0.18, 0][i]! }));
export const GROWTH = new Map(growth.map((g) => [g.id, g]));

const block = (n: number, kind: Schemas['BlockOut']['kind'], title: string, start: number, minutes: number, status: Schemas['BlockOut']['status'], values: Record<string, unknown> = {}): Schemas['BlockOut'] =>
  ({ id: id(20 + n), day: day(0), kind, title, start_minute: start, minutes, status, lesson_id: kind === 'learn' ? id(40 + n) : null, subject_id: SUBJECTS[0]!.id, locked: false, reason: kind === 'review' ? 'fading' : 'next_lesson', values });

export const HOME: Schemas['HomeOut'] = {
  today: day(0), due: 7, unread: 0, free_minutes: 90, next_review_at: null, focus: null,
  steps: { subject: true, lesson: true, review: true },
  subjects: growth,
  continue_lesson: { lesson_id: id(41), session_id: id(51), title: 'Frame Relay', subject: SUBJECTS[0]!.title, subject_id: SUBJECTS[0]!.id, part: 3, total: 5 },
  blocks: [block(1, 'review', SUBJECTS[0]!.title, 960, 10, 'done', { count: 7 }), block(2, 'learn', 'Frame Relay', 975, 25, 'planned'), block(3, 'practice', SUBJECTS[1]!.title, 1005, 20, 'planned')],
  next_exam: { id: id(60), subject_id: SUBJECTS[0]!.id, subject: SUBJECTS[0]!.title, title: SUBJECTS[0]!.title, day: day(-9), days_left: 9, weight: 1 },
  week: { goal_minutes: 360, done_minutes: 214, days: [45, 0, 60, 25, 38, 12, 34].map((minutes, i) => ({ day: day(6 - i), minutes })) },
  overview: { new: 25, weak: 4, growing: 6, mastered: 8 },
  plant: { subject: { id: SUBJECTS[0]!.id, title: SUBJECTS[0]!.title }, leaves: ['HDLC', 'PPP', 'CHAP', 'Frame Relay', 'DTE', 'DCE'].map((title, i) => ({ concept_id: id(70 + i), title, answers: 6, mastery: [0.92, 0.55, 0.38, 0.6, 0.84, 0.72][i]!, level: (['mastered', 'growing', 'weak', 'growing', 'mastered', 'growing'] as const)[i]!, risk: [0.1, 0.62, 0.74, 0.35, 0.2, 0.44][i]!, due_at: null, last_seen_at: null })) } as unknown as Schemas['PlantOut'],
  recommendations: [{ key: 'sample', kind: 'weak_concept', subject_id: SUBJECTS[0]!.id, lesson_id: null, concepts: [{ id: id(72), title: 'CHAP', summary: '' }], evidence: { mastery: 0.38, answers: 6 } }],
};

export const QUESTION: Schemas['QuestionOut'] = {
  id: id(90), kind: 'choice', stem: 'What does CHAP send over the line in place of the password?',
  options: ['A value worked out from the password with MD5', 'The password as plain text', 'The name of the router, and nothing more', 'The clock rate of the line'].map((text, i) => ({ id: `o${i}`, text })),
};
