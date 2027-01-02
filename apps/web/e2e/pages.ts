import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test as base, type Browser } from '@playwright/test';
import { dayIn, fixture, Person } from './helpers';

const NOTE = { kind: 'note', title: 'من المحاضرة', base_rev: 0, doc: JSON.parse(readFileSync(fixture('written-note.json'), 'utf8')) as Record<string, unknown> };

/** Two people with work in every page: a learner, and a teacher with a class. */
export async function peopled(browser: Browser, baseURL: string) {
  const [learner, teacher, pupil] = await Promise.all([Person.create(browser, baseURL, { still: true }), Person.create(browser, baseURL, { still: true, kind: 'institute', name: 'سلمى تجربة' }), Person.create(browser, baseURL, { name: 'مريم تجربة' })]);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const lessons = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`);
  const [lesson] = lessons;
  // Every question is answered "I don't know", so each page has something to show and no answer key is needed.
  type S = { id: string; version: number; step: string; question: { kind: string } | null; can_park?: boolean };
  let s = await learner.post<S>(`/lessons/${lesson!.id}/sessions`);
  for (let i = 0; s.step !== 'summary' && i < 80; i += 1) {
    const kind = s.step === 'recall' ? 'answer' : s.can_park ? 'park' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
    s = await learner.post<S>(`/study-sessions/${s.id}/actions`, { client_id: `p-${i}-${s.id}`.slice(0, 60), version: s.version, kind, ...(kind === 'answer' ? { answer: { text: 'مش عارف' }, confidence: 1, response_ms: 4000 } : {}) });
  }
  const open = await learner.post<S>(`/lessons/${lesson!.id}/sessions`);
  // The lesson that happens in its lab, once while a part of it is explained and once while its question is open.
  const inLab = lessons.find((l) => l.title.includes('STP'))!;
  const stp = await learner.post<S>(`/lessons/${inLab.id}/sessions`);
  const pupilsOwn = await pupil.post<{ id: string }>('/starters/switching');
  const asked = await pupil.post<S>(`/lessons/${(await pupil.get<{ id: string; title: string }[]>(`/subjects/${pupilsOwn.id}/lessons`)).find((l) => l.title.includes('STP'))!.id}/sessions`);
  await pupil.post(`/study-sessions/${asked.id}/actions`, { client_id: `q-${asked.id}`.slice(0, 60), version: asked.version, kind: 'ready' });
  const service = await learner.post<{ id: string }>('/starters/computer-services');
  const [parts] = await learner.get<{ id: string }[]>(`/subjects/${service.id}/lessons`);
  const computer = await learner.post<S>(`/lessons/${parts!.id}/sessions`);
  const day = dayIn(9);
  await learner.post('/milestones', { subject_id: subject.id, title: 'امتحان الشبكات', day });
  await learner.post('/plan/rebuild');
  const exam = await learner.post<{ id: string }>('/exams', { subject_id: subject.id, title: 'تجريبي', minutes: 20, count: 5, focus: 'balanced' });
  const paper = await learner.post<{ id: string }>(`/exams/${exam.id}/attempts`);
  await learner.post(`/exam-attempts/${paper.id}/submit`);
  const talk = await learner.post<{ id: string }>('/tutor/conversations', { subject_id: subject.id });
  await learner.post(`/tutor/conversations/${talk.id}/messages`, { body: 'يعني إيه الإغراق؟' });

  const note = await learner.put<{ id: string }>(`/notes/${randomUUID()}`, { ...NOTE, subject_id: subject.id });
  const report = await learner.put<{ id: string }>(`/notes/${randomUUID()}`, { kind: 'report', title: 'تقرير الشبكة', doc: NOTE.doc, base_rev: 0 });

  const taught = await teacher.post<{ id: string }>('/starters/switching');
  const room = await teacher.post<{ id: string }>('/classes', { name: 'المجموعة أ', subject_id: taught.id });
  const { code } = await teacher.post<{ code: string }>(`/classes/${room.id}/codes`);
  await pupil.post('/join', { code });
  const [first] = await teacher.get<{ id: string }[]>(`/subjects/${taught.id}/lessons`);
  const work = await teacher.post<{ id: string }>(`/classes/${room.id}/assignments`, { kind: 'lesson', title: 'ذاكر الدرس الأول', lesson_id: first!.id });
  await teacher.post(`/assignments/${work.id}/publish`);
  const pupilId = (pupil.me.user as { id: string }).id;

  return {
    learner, teacher, pupil,
    learnerPages: {
      today: '/', study: '/study', session: `/study/session/${open.id}`, 'in-lab': `/study/session/${stp.id}`, computer: `/study/session/${computer.id}`, practice: `/practice?subject=${subject.id}`, library: '/library',
      lessons: `/library/${subject.id}/lessons`, patterns: `/library/${subject.id}/exams`, map: `/library/${subject.id}/map`, bank: `/library/${subject.id}/questions`,
      review: '/review', palace: '/review/palace', exams: '/exams', result: `/exams/attempt/${paper.id}`, plan: '/plan', ask: '/ask', talk: `/ask/${talk.id}`, insights: '/insights',
      classes: '/classes', settings: '/settings', 'settings-study': '/settings/study', 'settings-account': '/settings/account', 'settings-data': '/settings/data', missing: '/nowhere',
      mistakes: '/mistakes', notes: '/notes', note: `/notes/${note.id}`, report: `/notes/${report.id}`, focus: '/focus', studio: '/studio', simulation: '/studio/topology', code: '/studio/vb-lab', lab: '/lab', readiness: '/exams?new',
    } as Record<string, string>,
    pupilPages: { 'lab-asks': `/study/session/${asked.id}` } as Record<string, string>,
    teacherPages: { 'teacher-classes': '/classes', class: `/classes/${room.id}`, student: `/classes/${room.id}/students/${pupilId}`, institute: '/institute' } as Record<string, string>,
  };
}

/** The base look again: on the server, and in what the device remembers of it, or the next page would begin with the last one. */
export async function baseLook(person: Person) {
  await person.patch('/me/preferences', { style: 'botanical', mode: 'system', power: 'auto' });
  await person.page.goto('/');
  await expect(person.page.locator('html')).toHaveAttribute('data-style', 'botanical');
  await expect.poll(() => person.page.evaluate(() => (JSON.parse(localStorage.getItem('ascend.look.v1') ?? '{}') as { style?: string }).style)).toBe('botanical');
}

/**
 * One set of people for each worker, because making them takes longer than most checks. Their pages stay open from one
 * test to the next, so each test begins in the window of its project: some lengths are a part of its width, and after a
 * test in another window the same look was a pixel off.
 */
export const test = base.extend<{ window: undefined }, { people: Awaited<ReturnType<typeof peopled>> }>({
  window: [async ({ people, viewport }, use) => { if (viewport) for (const { page } of [people.learner, people.teacher, people.pupil]) await page.setViewportSize(viewport); await use(undefined); }, { auto: true }],
  people: [async ({ browser }, use, info) => { await use(await peopled(browser, info.project.use.baseURL!)); }, { scope: 'worker' }],
});
