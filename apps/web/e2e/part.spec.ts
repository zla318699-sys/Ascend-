/**
 * One part of a lesson on its calm page, which is locked with the road (docs/adr/0023): a guess from a drawing, a few words,
 * a question from memory, the correction, and back to the road where the station has just been lit.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { covered } from './covered';
import { answerInPage, answerKey, Person, type Key } from './helpers';
import { faint, small } from './looked';
import { squeezed } from './squeezed';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
type Asked = Parameters<typeof answerInPage>[1];
interface Sitting { id: string; version: number; step: string; part: number; question: Asked | null; trial: { devices: { name: string }[]; wrong: string[]; left: number } | null }
interface Lesson { id: string; title: string; concepts: string[] }

const phone = () => test.info().project.name === 'phone';
const size = () => (phone() ? { width: 390, height: 844 } : test.info().project.name === 'desktop' ? { width: 1440, height: 900 } : { width: 820, height: 1180 });

/** Somebody whose next station is Root Bridge, which has a drawing. What came before it is done through the engine. */
async function learner(browser: Parameters<typeof Person.create>[0], baseURL: string, { mode = 'dark', locale = 'ar', still = true, open = true } = {}) {
  const who = await Person.create(browser, baseURL, { still }), { page } = who;
  await page.setViewportSize(size());
  await who.patch('/me/preferences', { mode, locale, daylight: 'steady' });
  const subject = await who.post<{ id: string }>('/starters/switching');
  const lesson = (await who.get<Lesson[]>(`/subjects/${subject.id}/lessons`)).find((l) => l.concepts.includes('Root Bridge'))!;
  const at = lesson.concepts.indexOf('Root Bridge');
  let s = await who.post<Sitting>(`/lessons/${lesson.id}/sessions`, { tries: true });
  const act = async (kind: string, more: Record<string, unknown> = {}) => (s = await who.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: crypto.randomUUID(), version: s.version, kind, ...more }));
  const right = async (): Promise<Key> => (await answerKey(s.question!.id))[s.question!.id]!;
  while (s.part < at) await (s.step === 'recall' ? act('answer', { answer: await right(), confidence: 3, response_ms: 9000 }) : act(s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue'));
  expect(s.step).toBe('try');
  if (open) await page.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  const now = async () => (s = await who.get<Sitting>(`/study-sessions/${s.id}`));
  return { who, page, lesson, act, right, now, id: s.id };
}
async function part(page: Page, id: string) {
  await page.goto(`/study/session/${id}`);
  await expect(page.locator('.part-step h1').first()).toBeVisible();
  await page.waitForLoadState('networkidle');
}
const gold = (page: Page) => page.locator('.part-gold');
const pick = (page: Page, name: string) => page.getByRole('radio', { name: new RegExp(`^${name}`) }).check({ force: true });
const axe = async (page: Page) => (await new AxeBuilder({ page: page as never }).withTags(TAGS).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);

test('the whole part with the keyboard alone: from the road, over two guesses and an answer, to a station that has just been lit', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { page, now } = await learner(browser, baseURL!);
  await page.goto('/');
  const start = page.getByRole('button', { name: /^(ابدأ|كمّل)$/ });
  await start.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/study\/session\//);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // The row of choices is the one stop, and the drawing above it is no second one.
  await page.getByRole('radio').first().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(page.locator('.part-card h2')).toBeFocused();
  await expect(page.locator('.part-card')).toContainText('ولا يهمك');
  await gold(page).press('Enter');
  await expect(page.locator('input[type=radio]:focus')).toHaveCount(1);
  await expect(page.locator('input[type=radio]:disabled')).toHaveCount(1);
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(page.locator('.part-line-up')).toBeVisible();
  await gold(page).press('Enter');
  // The question is there once the server has answered that the explanation was read.
  await expect.poll(async () => (await now()).step).toBe('recall');
  const { question } = await now();
  const key = (await answerKey(question!.id))[question!.id]!;
  await answerInPage(page, question!, key);
  await page.getByRole('radio', { name: 'متأكد' }).check({ force: true });
  await gold(page).press('Enter');
  await expect(page.locator('.part-verdict')).toBeVisible();
  await gold(page).press('Enter');
  // The tie to an idea before it comes when that idea is known, and it is there once the server has said so.
  await expect.poll(async () => (await now()).step).not.toBe('feedback');
  if ((await now()).step === 'link') {
    await expect(page.locator('.part')).toHaveAttribute('data-step', 'link');
    await gold(page).press('Enter');
  }
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 2, name: /Root Bridge/ })).toBeVisible();
  await expect(page.locator('.road-station', { hasText: 'Root Bridge' })).toContainText('أول مراجعة');
});

test('which one is right is in no answer of the server while the guess is open, and what was guessed stays after the page is loaded again', async ({ browser, baseURL }) => {
  const { page, id, now } = await learner(browser, baseURL!);
  const bodies: string[] = [];
  page.on('response', async (r) => { if (r.url().includes('/study-sessions/')) bodies.push(await r.text().catch(() => '')); });
  await part(page, id);
  const { trial } = await now();
  await pick(page, trial!.devices[0]!.name);
  await gold(page).click();
  await expect(page.locator('.part-card')).toBeVisible();
  expect(bodies.length).toBeGreaterThan(0);
  for (const body of bodies) {
    const sent = JSON.parse(body) as { trial: Record<string, unknown>; scene: unknown; explain: unknown };
    expect(Object.keys(sent.trial).sort()).toEqual(['about', 'ask', 'best', 'devices', 'example', 'hint', 'left', 'options', 'scene', 'shown', 'tag', 'wrong']);
    // What can be picked is every device by its name, and nothing tells them apart.
    expect(sent.trial.options).toEqual((sent.trial.devices as { name: string }[]).map((d) => d.name));
    expect([sent.scene, sent.explain]).toEqual([null, null]);
  }
  await page.reload();
  await expect(page.locator('.part-card')).toContainText(trial!.devices[0]!.name);
});

test('it is locked: whoever has not opened it gets the lesson that was there, and fetches nothing of this page', async ({ browser, baseURL }) => {
  const { page, id } = await learner(browser, baseURL!, { open: false });
  const fetched: string[] = [];
  page.on('request', (r) => fetched.push(r.url()));
  await page.goto(`/study/session/${id}`);
  // A guess needs the drawing, so this page goes on to the explanation by itself.
  await expect(page.getByRole('heading', { level: 1, name: 'Root Bridge' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.part')).toHaveCount(0);
  expect(fetched.filter((url) => /\/worlds\/|\/part-page-|baloo/i.test(url))).toEqual([]);
});

for (const mode of ['dark', 'light'] as const) test(`every state can be read and reached, ${mode === 'dark' ? 'by night' : 'by day'}`, async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const { page, id, act, now, right } = await learner(browser, baseURL!, { mode });
  const found: string[] = [];
  const look = async (what: string) => { found.push(...(await axe(page)).map((v) => `${what}: ${v}`), ...(await faint(page, '.part')).map((v) => `${what}: ${v}`), ...(phone() ? (await small(page, '.part')).map((v) => `${what}, small: ${v}`) : []), ...(await covered(page)).map((v) => `${what}, with the keyboard: ${v}`)); };
  await part(page, id);
  await look('the guess');
  const { trial } = await now();
  await pick(page, trial!.devices[0]!.name);
  await gold(page).click();
  await expect(page.locator('.part-card')).toBeVisible();
  await look('a wrong guess');
  await now();
  await act('skip');
  await part(page, id);
  await look('the explanation');
  await act('ready');
  await part(page, id);
  await look('the question');
  await act('answer', { answer: { text: 'مش عارف' }, confidence: 1, response_ms: 9000 });
  await part(page, id);
  await look('what is missing');
  await act('continue');
  await part(page, id);
  await look('from another side');
  await act('ready');
  await act('answer', { answer: await right(), confidence: 3, response_ms: 9000 });
  await part(page, id);
  await look('the mistake is a light');
  expect(found).toEqual([]);
});

test('letters twice as large, and a window of 320 px: nothing is cut, and nothing lies on anything', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { page, id, act } = await learner(browser, baseURL!);
  await part(page, id);
  expect(await squeezed(page, phone())).toEqual([]);
  await act('skip');
  await part(page, id);
  expect(await squeezed(page, phone())).toEqual([]);
  await act('ready');
  await part(page, id);
  expect(await squeezed(page, phone())).toEqual([]);
});

test('the pictures are really there, and light, and nothing moves for somebody who asked for stillness', async ({ browser, baseURL }) => {
  const { who, page, id } = await learner(browser, baseURL!);
  const context = await browser.newContext({ baseURL: baseURL!, storageState: await who.page.context().storageState(), serviceWorkers: 'block', viewport: page.viewportSize()!, reducedMotion: 'reduce' });
  const fresh = await context.newPage();
  await fresh.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  const weights = new Map<string, number>();
  fresh.on('response', async (r) => { if (r.url().includes('/worlds/')) weights.set(r.url(), (await r.body()).length); });
  await part(fresh, id);
  expect(await fresh.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.part img')].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src))).toEqual([]);
  expect([...weights.values()].reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(120 * 1024);
  expect(await fresh.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && Number(a.effect?.getComputedTiming().duration) > 20).length)).toBe(0);
  await context.close();
});

test('in English the page is turned round, and says the same', async ({ browser, baseURL }) => {
  const { page, id } = await learner(browser, baseURL!, { locale: 'en' });
  await part(page, id);
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByRole('list', { name: 'Steps of this part' })).toContainText('Try');
  expect(await axe(page)).toEqual([]);
});

test('the network falls in the middle of a guess: it is sent once when it is back, and counted once', async ({ browser, baseURL }) => {
  const { page, id, now } = await learner(browser, baseURL!);
  await part(page, id);
  const { trial } = await now();
  await pick(page, trial!.devices[0]!.name);
  await page.context().setOffline(true);
  await gold(page).click();
  await page.waitForTimeout(900);
  await page.context().setOffline(false);
  await expect(page.locator('.part-card')).toBeVisible({ timeout: 20_000 });
  const after = await now();
  expect([after.trial!.wrong.length, after.trial!.left]).toEqual([1, 1]);
});
