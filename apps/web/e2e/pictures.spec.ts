/**
 * Pictures for the owner, who decides about the look and has no copy of it: each screen of the new look as the running app draws
 * it, on a phone and on a computer. CI keeps them for five days. What each screen does is asked elsewhere. Here it is only asked
 * that it stands whole, so that no picture shows a page that had not come yet.
 */
import { expect, test, type Page } from '@playwright/test';
import { answerKey, passTime, Person } from './helpers';

interface Sitting { id: string; version: number; step: string; part: number; question: { id: string } | null; trial: { devices: { name: string }[]; best: string | null } | null }
interface Lesson { id: string; concepts: string[]; concept_ids: string[] }
/** What a server offers that has not turned the older subjects on (ASCEND_OLD_STARTERS), as the real one will. */
const TERM = ['kab', 'linux', 'advanced-databases', 'wan', 'applied-labs', 'office-apps'];

test.beforeEach(() => { test.setTimeout(120_000); });
const size = () => (test.info().project.name === 'phone' ? { width: 390, height: 844 } : { width: 1440, height: 900 });
async function shot(page: Page, name: string) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name}: sideways`).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => [...document.images].filter((i) => i.checkVisibility() && i.loading !== 'lazy' && i.complete && i.naturalWidth === 0).map((i) => i.src)), `${name}: a picture that did not come`).toEqual([]);
  await page.screenshot({ path: `pictures/${test.info().project.name}-new-${name}.png` });
}
async function person(...[browser, baseURL, mode]: [Parameters<typeof Person.create>[0], string, string]) {
  const who = await Person.create(browser, baseURL, { still: true });
  await who.page.setViewportSize(size());
  await who.patch('/me/preferences', { mode, daylight: 'steady' });
  await who.page.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  return who;
}
/** A sitting that is led through the engine, one step at a time. */
async function sitting(who: Person, lesson: Lesson) {
  let s = await who.post<Sitting>(`/lessons/${lesson.id}/sessions`, { tries: true });
  const act = async (kind: string, more: Record<string, unknown> = {}) => (s = await who.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: crypto.randomUUID(), version: s.version, kind, ...more }));
  const right = async () => act('answer', { answer: (await answerKey(s.question!.id))[s.question!.id], confidence: 3, response_ms: 9000 });
  const on = async () => (s.step === 'recall' ? right() : act(s.step === 'try' ? 'skip' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue'));
  return { act, right, on, now: async () => (s = await who.get<Sitting>(`/study-sessions/${s.id}`)), get is() { return s; } };
}

for (const mode of ['dark', 'light']) test(`the road, a part of a lesson and the learner's own page, ${mode}`, async ({ browser, baseURL }) => {
  const who = await person(browser, baseURL!, mode), { page } = who;
  const subject = await who.post<{ id: string }>('/starters/switching');
  const lesson = (await who.get<Lesson[]>(`/subjects/${subject.id}/lessons`)).find((l) => l.concepts.includes('Root Bridge'))!;
  const at = lesson.concepts.indexOf('Root Bridge'), s = await sitting(who, lesson);
  while (s.is.part < at) await s.on();
  await passTime(who, "update cards set due_at = now() - interval '1 hour', last_reviewed_at = last_reviewed_at - interval '2 days' where user_id = :u and concept_id = any(cast(:ideas as uuid[]))", { ideas: lesson.concept_ids.slice(0, 1) });
  await who.post('/milestones', { subject_id: subject.id, title: 'امتحان', day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(Date.now() + 7 * 86_400_000) });
  const open = async (path: string) => { await page.goto(path); await expect(page.locator('main h1').first()).toBeVisible(); };
  await open('/');
  // The exam at the end of the road is no station of the lesson.
  await expect(page.locator('.road-station[data-state]')).toHaveCount(lesson.concepts.length);
  await shot(page, `${mode}-1-road`);
  await open('/me');
  await shot(page, `${mode}-2-me`);
  const part = `/study/session/${s.is.id}`;
  await open(part);
  await shot(page, `${mode}-3-try`);
  await page.getByRole('radio', { name: new RegExp(`^${(await s.now()).trial!.devices[0]!.name}`) }).check({ force: true });
  await page.locator('.part-gold').click();
  await expect(page.locator('.part-card')).toBeVisible();
  await shot(page, `${mode}-4-wrong`);
  await s.now(); await s.act('skip');
  await open(part);
  await shot(page, `${mode}-5-explained`);
  await s.act('ready');
  await open(part);
  await shot(page, `${mode}-6-asked`);
  await s.right();
  await open(part);
  await shot(page, `${mode}-7-right`);
  await open('/review');
  await shot(page, `${mode}-8-review`);
});

test('the six subjects of the term, and a lesson of one', async ({ browser, baseURL }) => {
  const who = await person(browser, baseURL!, 'light'), { page } = who;
  const subject = await who.post<{ id: string }>('/starters/wan');
  await page.route(/\/api\/v1\/starters$/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: ((await response.json()) as { slug: string }[]).filter((one) => TERM.includes(one.slug)) });
  });
  await page.goto('/library');
  await expect(page.getByRole('region', { name: 'مواد من ASCEND' }).locator('li')).toHaveCount(TERM.length);
  await shot(page, 'term-1-subjects');
  await page.goto(`/library/${subject.id}`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await shot(page, 'term-2-subject');
  const [first] = await who.get<Lesson[]>(`/subjects/${subject.id}/lessons`);
  const s = await sitting(who, first!);
  for (const name of ['3-begins', '4-goes-on', '5-and-on']) {
    await page.goto(`/study/session/${s.is.id}`);
    await expect(page.locator('main h1, main h2').first()).toBeVisible();
    await shot(page, `term-${name}`);
    await s.now(); await s.on();
  }
  for (const slug of ['linux', 'kab', 'advanced-databases']) await who.post(`/starters/${slug}`);
  await page.goto('/');
  await expect(page.locator('.road-station button').first()).toBeVisible();
  await shot(page, 'term-6-road');
  await page.locator('.road-subject').click();
  await expect(page.getByRole('list', { name: 'موادك التانية' })).toBeVisible();
  await shot(page, 'term-7-other-subjects');
});

for (const mode of ['dark', 'light']) test(`the road of each of the six subjects, ${mode}`, async ({ browser, baseURL }) => {
  const who = await person(browser, baseURL!, mode), { page } = who;
  await page.goto('/');
  for (const slug of TERM) {
    const subject = await who.post<{ id: string }>(`/starters/${slug}`);
    const [first] = await who.get<Lesson[]>(`/subjects/${subject.id}/lessons`);
    // One station is behind the learner, so that the picture has one that is lit.
    const s = await sitting(who, first!);
    while (s.is.part < 1) await s.on();
    await page.evaluate((id) => localStorage.setItem('ascend.road.of', id), subject.id);
    await page.goto('/');
    await expect(page.locator('.road-station[data-state]')).toHaveCount(first!.concepts.length);
    await shot(page, `road-${slug}-${mode}`);
  }
});

test('the labs of the six subjects', async ({ browser, baseURL }) => {
  const who = await person(browser, baseURL!, 'light'), { page } = who;
  await page.route(/\/api\/v1\/starters$/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: ((await response.json()) as { slug: string }[]).filter((one) => TERM.includes(one.slug)) });
  });
  await page.goto('/studio');
  // Nothing of an older subject is on the page of somebody who was never offered one.
  await expect.poll(() => page.locator('main a[href^="/studio/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!.slice(8)).sort())).toEqual(['formula-table', 'macro-run', 'port-b', 'serial-line', 'shell-tree', 'workshop']);
  await shot(page, 'labs-0-all');
  for (const id of ['workshop', 'shell-tree', 'macro-run', 'serial-line', 'port-b', 'formula-table']) {
    await page.goto(`/studio/${id}`);
    await page.getByRole('slider', { name: 'الخط الزمني' }).press('End');
    await shot(page, `labs-${id}`);
  }
});

test('the door that a code opens, and the page where the owner gives codes', async ({ browser, baseURL }) => {
  const boss = await person(browser, baseURL!, 'dark');
  await passTime(boss, 'update users set app_owner = true where id = (select user_id from memberships where user_id = :u limit 1)');
  const names = ['نور', 'سلمى', 'كريم'], made: { code: string }[] = [];
  for (const name of names) made.push(await boss.post<{ code: string }>('/students', { name }));
  const phone = async () => (await browser.newContext({ baseURL: baseURL!, reducedMotion: 'reduce', colorScheme: 'dark', viewport: size(), ignoreHTTPSErrors: baseURL!.startsWith('https://localhost') })).newPage();
  const box = (page: Page) => page.getByRole('textbox', { name: 'اكتب الكود اللي وصلك' });
  const enter = async (page: Page, code: string) => { await page.goto('/code'); await box(page).fill(code); await page.getByRole('button', { name: 'ادخل' }).click(); };
  const [own, other] = [await phone(), await phone()];
  await own.goto('/code');
  await expect(box(own)).toBeVisible();
  await shot(own, 'code-1-door');
  await enter(own, made[0]!.code);
  await expect(own.getByRole('heading', { name: 'اختار غرفتك' })).toBeVisible();
  await enter(other, made[0]!.code);
  await expect(other.getByRole('heading', { name: 'الموبايل ده جديد' })).toBeVisible();
  await shot(other, 'code-2-new-phone');
  await boss.page.goto('/students');
  await expect(boss.page.getByRole('region', { name: 'مستني موافقتك' })).toContainText('نور');
  await shot(boss.page, 'code-3-students');
  await boss.page.goto('/students/new');
  await boss.page.getByRole('textbox', { name: 'اسم الطالب' }).fill('ملك');
  await shot(boss.page, 'code-4-new-code');
});
