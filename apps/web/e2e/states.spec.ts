/** Every page in the states that it can be in: waiting, refused and asked again, without a network, and opened by somebody it does not belong to. */
import { expect, type Browser, type Page } from '@playwright/test';
import { serviceWorkerReady } from './helpers';
import { test } from './pages';

/** The look studio draws Today as an example. Without the learner's own it takes a made-up one, and says so. */
const SPARE: Record<string, RegExp> = { settings: /^\/home$/ };
/** What the frame around every page asks for by itself. It may fail in silence, because the page is not made of it. The bell says it when it is opened. */
const FRAME = /\/(auth\/me|notifications|health|notes\/changes|reviews\/(pack|waiting)|search\/names|plan\/focus|focus)(\?|$)/;
const UNNAMED = ['session', 'result', 'talk', 'note', 'lessons', 'patterns', 'map', 'bank', 'class', 'student'];
const said = (page: Page) => page.locator('#main [role=alert]').first();
const again = (page: Page, where = '#main') => page.locator(where).getByRole('button', { name: /جرّب تاني|حاول تاني/ }).filter({ visible: true }).first();
/** The page of the app. Before its code is there, a first visitor is welcomed by the page of the server. */
const words = (page: Page) => page.evaluate(() => (document.querySelector<HTMLElement>('#main')?.innerText ?? '').replace(/\s+/g, ' ').trim());
/** Whether something in the window still says that it is waiting. What is further down waits until it is about to be seen. */
const waiting = (page: Page) => page.evaluate(() => [...document.querySelectorAll('#main .breathe, #main [aria-busy=true]')].some((e) => { const at = e.getBoundingClientRect(); return e.checkVisibility() && at.top < innerHeight && at.bottom > 0; }));

async function without(browser: Browser, from: Page, baseURL: string) {
  const context = await browser.newContext({ baseURL, storageState: await from.context().storageState(), serviceWorkers: 'block', reducedMotion: 'reduce' });
  return context.newPage();
}
/** In four parts, which can be looked at at the same time. */
const PARTS = [
  ['today', 'study', 'session', 'practice', 'review', 'palace', 'plan'], ['mistakes', 'focus', 'insights', 'ask', 'talk', 'result', 'library'],
  ['lessons', 'patterns', 'map', 'bank', 'exams', 'readiness', 'notes'], ['note', 'classes', 'settings', 'settings-study', 'settings-account', 'settings-data'],
] as const;

for (const [i, names] of PARTS.entries()) test(`a refusal is said in words, and asking again brings the page back: ${i + 1}`, async ({ people, browser, baseURL }) => {
  test.setTimeout(120_000);
  const page = await without(browser, people.learner.page, baseURL!);
  let down = false; let refused = new Set<string>(); let at = '';
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    if (!down || route.request().method() !== 'GET' || path === '/auth/me') { await route.continue().catch(() => undefined); return; }
    if (!FRAME.test(path) && !SPARE[at]?.test(path)) refused.add(path.replace(/[0-9a-f-]{36}/g, ':id'));
    await route.fulfill({ status: 503, contentType: 'application/problem+json', body: JSON.stringify({ type: 'about:blank', title: 'Down', status: 503, code: 'internal' }) }).catch(() => undefined);
  });
  const wrong: string[] = [];
  for (const name of names) {
    down = true; refused = new Set(); at = name;
    await page.goto(people.learnerPages[name]!);
    await page.waitForLoadState('networkidle');
    // The app asks three times by itself before it says that nothing came.
    await expect.poll(async () => await said(page).isVisible() || (refused.size === 0 && !(await waiting(page)) && (await words(page)).length > 20), { message: name, timeout: 15_000 }).toBe(true).catch(() => undefined);
    const shown = await words(page); const told = await said(page).isVisible();
    if (process.env.ASCEND_SHOW) console.log(`${name.padEnd(18)} refused: ${[...refused].join(' ') || '-'} | ${told ? 'SAID' : 'silent'} | ${shown.slice(0, 260)}`);
    down = false;
    if (refused.size === 0) continue;
    if (!told) { wrong.push(`${name}: says nothing about ${[...refused].join(' ')}`); continue; }
    // Whoever comes back to the tab must see which page this is, also when it has nothing to show. What is named after a thing that did not come has no name yet.
    if (!UNNAMED.includes(name) && !(await page.locator('#main h1').filter({ visible: true }).count())) wrong.push(`${name}: lost its name`);
    if (!(await again(page).isVisible())) { wrong.push(`${name}: no way to ask again`); continue; }
    // What lies in front is asked first: a dialog that was opened by the page's own address.
    if (await page.locator('dialog[open]').count() > 0) {
      await again(page, 'dialog[open]').click({ timeout: 3000 }).catch(() => wrong.push(`${name}: the dialog says nothing`));
      await expect(page.locator('dialog[open] [role=alert]'), name).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog[open]')).toHaveCount(0);
    }
    for (let press = 0; press < 5 && await again(page).isVisible(); press += 1) { await again(page).click(); await page.waitForTimeout(700); }
    await expect.poll(async () => !(await said(page).isVisible()) && !(await waiting(page)) && (await words(page)).length > 20, { message: name }).toBe(true).catch(() => wrong.push(`${name}: did not come back`));
  }
  await page.context().close();
  expect(wrong).toEqual([]);
});

test('the bell keeps quiet about a list that did not come, says so when it is opened, and asks again', async ({ people, browser, baseURL }) => {
  const page = await without(browser, people.learner.page, baseURL!);
  let [down, refused] = [true, 0];
  await page.route('**/api/v1/notifications', async (route) => {
    if (!down) { await route.continue(); return; }
    refused += 1;
    await route.fulfill({ status: 503, contentType: 'application/problem+json', body: JSON.stringify({ type: 'about:blank', title: 'Down', status: 503, code: 'internal' }) });
  });
  await page.goto('/');
  // The app asks by itself again before it takes no for an answer.
  await expect.poll(() => refused, { timeout: 15_000 }).toBeGreaterThan(2);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: 'التنبيهات' }).filter({ visible: true }).click();
  const list = page.getByRole('dialog', { name: 'التنبيهات' });
  await expect(list.getByRole('alert')).toBeVisible({ timeout: 15_000 });
  down = false;
  await list.getByRole('button', { name: /جرّب تاني|حاول تاني/ }).click();
  await expect(list).toContainText('مفيش تنبيهات');
  await expect(list.getByRole('alert')).toHaveCount(0);
  await page.context().close();
});

test('while nothing has come yet a page says that it waits, and never that there is nothing', async ({ people, browser, baseURL }) => {
  test.setTimeout(180_000);
  const page = await without(browser, people.learner.page, baseURL!);
  let held: (() => void)[] | null = [];
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (held && route.request().method() === 'GET' && !path.endsWith('/auth/me')) await new Promise<void>((go) => held!.push(go));
    await route.continue().catch(() => undefined);
  });
  const wrong: string[] = [];
  for (const name of PARTS.flat()) {
    held = [];
    await page.goto(people.learnerPages[name]!);
    await page.locator('main').waitFor();
    await page.waitForTimeout(700);
    const shown = await words(page); const asked = held.length;
    const waits = await waiting(page) || await page.locator('main [role=status]').first().isVisible();
    if (process.env.ASCEND_SHOW) console.log(`${name.padEnd(18)} held ${asked} | ${waits ? 'WAITS' : '-'} | ${shown.slice(0, 200)}`);
    // Only what is not known yet may be missing. "There is none" would be a guess. The look studio shows a made-up day.
    if (asked > 0 && !waits && shown.length < 20) wrong.push(`${name}: an empty page`);
    if (name !== 'settings' && /مفيش (مواد|دروس|ملفات|بطاقات|امتحانات|أخطاء|ملاحظات|أسئلة|فصول|حاجة)|لسه (ما)?مفيش|لسه معندكش/.test(shown)) wrong.push(`${name}: says that there is nothing: ${shown.slice(0, 160)}`);
    const go = held; held = null; for (const next of go) next();
    await page.waitForLoadState('networkidle');
    await expect.poll(() => waiting(page), { message: name }).toBe(false);
  }
  await page.context().close();
  expect(wrong).toEqual([]);
});

for (const [i, names] of PARTS.entries()) test(`without a network a page is itself or says what is missing, and never a page of the browser: ${i + 1}`, async ({ people }) => {
  test.setTimeout(120_000);
  const { page: first } = people.learner;
  const page = await first.context().newPage();
  await page.goto('/');
  await serviceWorkerReady(page);
  // Opened once with a network, as somebody would have.
  for (const name of names) { await page.goto(people.learnerPages[name]!); await page.waitForLoadState('networkidle'); }
  await page.context().setOffline(true);
  const wrong: string[] = [];
  try {
    for (const name of names) {
      await page.goto(people.learnerPages[name]!).catch(() => wrong.push(`${name}: did not open`));
      await expect.poll(async () => (await words(page)).length > 20 && !(await waiting(page)), { message: name, timeout: 15_000 }).toBe(true).catch(() => undefined);
      const shown = await words(page);
      if (process.env.ASCEND_SHOW) console.log(`${name.padEnd(18)} ${await said(page).isVisible() ? 'SAID' : 'itself'} | ${shown.slice(0, 220)}`);
      if (shown.length < 20 || await waiting(page)) wrong.push(`${name}: ${shown.slice(0, 80) || 'empty'}`);
      // The network is what is missing. Nobody is told that something of theirs is gone.
      if (/مش هنا|اتمسح/.test(shown.slice(0, 200)) && !/نت/.test(shown)) wrong.push(`${name}: says that it is gone`);
    }
  } finally { await page.context().setOffline(false); }
  await page.close();
  expect(wrong).toEqual([]);
});

test('a page with an address of its own is not there for somebody else', async ({ people }) => {
  test.setTimeout(120_000);
  const { learner, pupil, learnerPages, teacherPages } = people;
  const wrong: string[] = [];
  const own = Object.entries(learnerPages).filter(([, path]) => /[0-9a-f-]{36}/.test(path) && !path.startsWith('/practice'));
  expect(own.length).toBeGreaterThan(8);
  for (const [who, pages] of [[pupil, own], [learner, Object.entries(teacherPages).filter(([name]) => name !== 'teacher-classes')]] as const) {
    const page = await who.page.context().newPage();
    for (const [name, path] of pages) {
      await page.goto(path);
      const gone = page.getByRole('heading', { name: 'الحاجة دي مش هنا' });
      await gone.waitFor({ timeout: 8000 }).catch(() => undefined);
      if (!(await gone.isVisible())) wrong.push(`${name}: ${(await words(page)).slice(0, 160)}`);
    }
    await page.close();
  }
  expect(wrong).toEqual([]);
});
