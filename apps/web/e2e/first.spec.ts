/** The first visit: the welcome is in the page itself, and the app takes over without moving it. */
import { expect, test, type Page } from '@playwright/test';
import { Person } from './helpers';

const CODE = '**/assets/index-*.js';
const places = (page: Page) => page.evaluate(() => ['h1', 'header p'].map((what) => { const box = document.querySelector(what)!.getBoundingClientRect(); return [Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)]; }));

test('a first visitor reads the welcome before the app is here, and nothing moves when it comes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL: baseURL!, serviceWorkers: 'block', ignoreHTTPSErrors: true });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/401/.test(m.text())) problems.push(m.text()); });
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  let arrive = () => {};
  const held = new Promise<void>((done) => { arrive = done; });
  await page.route(CODE, async (route) => { await held; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('أهلًا بيك في ASCEND');
  await expect(page.locator('form')).toHaveCount(0);
  // The files with the form and its fields are on their way as well. Asked for by the code, they would come one round trip later.
  for (const file of [/\/assets\/auth-/, /\/assets\/field-/]) await expect.poll(() => asked.some((url) => file.test(url)), String(file)).toBe(true);
  // The object is there as well, in the room that this browser has.
  await expect.poll(() => page.locator('.first-thing').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('/objects/sage-whiskers/seed');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const before = await places(page);
  arrive();
  await expect(page.getByLabel('البريد الإلكتروني')).toBeVisible();
  await expect(page.locator('.first')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-first');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await places(page)).toEqual(before);
  await expect(title).toHaveCount(1);
  // The page's one script is allowed by its hash, and nothing else in it needed a permission.
  expect(problems).toEqual([]);
});

test('the welcome is not shown to someone who is signed in, nor in a language it is not written in', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const welcome = () => page.evaluate(() => document.documentElement.dataset.first !== undefined || document.querySelector('.first')?.checkVisibility() === true);
  await page.context().route(CODE, (route) => route.abort());
  await page.evaluate(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
  // Nothing is painted before the style is here, so that is when it counts.
  await page.reload({ waitUntil: 'domcontentloaded' });
  expect(await welcome()).toBe(false);
  await page.evaluate(() => { localStorage.removeItem('ascend.here'); localStorage.setItem('ascend.look.v1', JSON.stringify({ locale: 'en' })); });
  await page.reload({ waitUntil: 'domcontentloaded' });
  expect(await welcome()).toBe(false);
});

test('a lesson opened by its address asks for its answer, its files and its letters before the app is here, and once', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  const { id } = await learner.post<{ id: string }>(`/lessons/${lesson!.id}/sessions`);
  await learner.page.goto('/');
  await expect(learner.page.getByRole('heading', { level: 1 })).toBeVisible();
  const context = await browser.newContext({ baseURL: baseURL!, serviceWorkers: 'block', storageState: await learner.page.context().storageState() });
  const page = await context.newPage();
  const asked: string[] = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  let arrive = () => {};
  const held = new Promise<void>((done) => { arrive = done; });
  await page.route(CODE, async (route) => { await held; await route.continue(); });
  await page.goto(`/study/session/${id}`, { waitUntil: 'commit' });
  const answer = `/api/v1/study-sessions/${id}`;
  for (const what of [answer, '/assets/session-', '/assets/task-', '/assets/field-', '/assets/scene-for-', '/assets/alyamama-arabic-500-', '/assets/alyamama-latin-500-']) await expect.poll(() => asked.some((path) => path.startsWith(what)), what).toBe(true);
  arrive();
  await expect(page.locator('main .reading').first()).toBeVisible();
  expect(asked.filter((path) => path === answer)).toHaveLength(1);
  await context.close();
});

test('a lesson in its lab asks for the photograph together with the code of the lab, and for no drawing', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const lesson = (await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`)).find((l) => l.title.includes('STP'))!;
  const { id } = await learner.post<{ id: string }>(`/lessons/${lesson.id}/sessions`);
  const { page } = learner;
  const asked: string[] = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  let arrive = () => {};
  const held = new Promise<void>((done) => { arrive = done; });
  await page.context().route('**/assets/room-*.js', async (route) => { await held; await route.continue(); });
  await page.goto(`/study/session/${id}`);
  const photographs = () => asked.filter((path) => path.startsWith('/objects/stp/'));
  await expect.poll(photographs).toHaveLength(1);
  arrive();
  // It is the one that the lab shows, and no second one was needed.
  await expect(page.locator('.stp-picture')).toHaveAttribute('src', new RegExp(photographs()[0]!));
  await expect(page.locator('main .reading').first()).toBeVisible();
  expect(asked.filter((path) => /\/assets\/(visual|player|fold)-/.test(path))).toEqual([]);
});
