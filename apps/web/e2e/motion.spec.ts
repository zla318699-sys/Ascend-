/** Movement: it follows what moved, and nothing depends on it. */
import { expect, type Page } from '@playwright/test';
import { Person } from './helpers';
import { test } from './pages';

declare global { interface Window { __morphs: number; __parts: string[]; __grew: string[]; __began: string[] } }
const count = (page: Page) => page.addInitScript(() => {
  window.__morphs = 0;
  window.__parts = [];
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = ((...given: Parameters<typeof start>) => { window.__morphs += 1; const t = start(...given); void t.ready.then(() => { window.__parts = document.getAnimations().map((a) => (a.effect as KeyframeEffect | null)?.pseudoElement ?? ''); }, () => undefined); return t; }) as typeof start;
});

test('a subject carries its name and its object into its page, and sections hand over to each other', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  await count(page);
  await page.goto('/library');
  await page.getByRole('link', { name: /^Switching/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Switching' })).toBeVisible();
  expect(await page.evaluate(() => window.__morphs)).toBe(1);
  // The name and the object left the card and reached the top of the page: both ends of both took part.
  // The browser names them once both pictures are taken, which can be after the page itself is there.
  for (const what of ['subject', 'thing']) await expect.poll(() => page.evaluate(() => window.__parts), { message: what }).toEqual(expect.arrayContaining([`::view-transition-old(${what})`, `::view-transition-new(${what})`]));
  await page.getByRole('link', { name: 'ذاكر' }).first().click();
  await expect(page).toHaveURL(/\/study$/);
  await expect.poll(() => page.evaluate(() => window.__morphs)).toBe(2);
  // One movement for one change of page. A second entrance on top of it would be noise.
  await expect(page.locator('main .arrive')).toHaveCount(0);
});

test('with movement turned off, pages and names change at once', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  await learner.patch('/me/preferences', { motion: 'none' });
  const { page } = learner;
  await count(page);
  await page.goto('/library');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'none');
  await page.getByRole('link', { name: /^Switching/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Switching' })).toBeVisible();
  expect(await page.evaluate(() => window.__morphs)).toBe(0);
  await page.getByRole('link', { name: 'ذاكر' }).first().click();
  await expect(page).toHaveURL(/\/study$/);
  // What follows the hand that scrolls, such as the soft edge of the tabs, has no time of its own: its length is 100%.
  expect(await page.evaluate(() => Math.max(0, ...document.getAnimations().filter((a) => a.timeline === document.timeline).map((a) => Number(a.effect?.getComputedTiming().duration ?? 0))))).toBeLessThan(1);
});

/** Every bar, glass, ring and petal by the share of its place that it takes, and every number, from the first moment that each is there. */
const watchMeasures = (page: Page) => page.addInitScript(() => {
  const first = new Map<Element, { share: number[]; text: string }>();
  window.__grew = [];
  const share = (e: Element) => {
    if (e instanceof SVGCircleElement) return [Number.parseFloat(getComputedStyle(e).strokeDashoffset) / 100];
    const [a, b] = [e.getBoundingClientRect(), (e instanceof SVGElement ? e.ownerSVGElement! : e.parentElement!).getBoundingClientRect()];
    return [a.width / b.width, a.height / b.height];
  };
  const look = () => {
    for (const e of document.querySelectorAll('main :is([style*="%"], [style*="flex-grow"], circle[stroke-dashoffset], path[transform*="scale"], path[style*="scale"], p, strong, span)')) {
      const drawn = e.matches('[style*="%"], [style*="flex-grow"], circle, path'); const text = e.childElementCount === 0 && /^[\d\u0660-\u0669٪%٫.,]+$/.test(e.textContent.trim()) ? e.textContent.trim() : '';
      if ((!drawn && !text) || !e.checkVisibility()) continue;
      const now = { share: drawn ? share(e) : [], text }; if (!now.share.every(Number.isFinite)) continue;
      const was = first.get(e);
      if (!was) { first.set(e, now); continue; }
      if (was.text !== now.text || now.share.some((n, i) => Math.abs(n - was.share[i]!) > 0.03)) { window.__grew.push(`${e.tagName.toLowerCase()} ${e.getAttribute('class')?.slice(0, 40) ?? ''}: ${was.text || was.share.map((n) => n.toFixed(2)).join('x')} then ${now.text || now.share.map((n) => n.toFixed(2)).join('x')}`); first.set(e, now); }
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
});

test('the mark of what is open glides there from the last place', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  await page.addInitScript(() => {
    window.__began = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...given: Parameters<typeof animate>) {
      const [first] = given[0] as { inset?: string }[];
      const run = animate.apply(this, given);
      if (first?.inset) { const { duration, easing } = run.effect!.getTiming(); window.__began.push(`${first.inset} in ${String(duration)} ms by ${easing!.split('(')[0]}`); }
      return run;
    };
  });
  await page.goto('/study');
  const nav = page.getByRole('navigation').first();
  await expect(nav.locator('a[aria-current="page"] [aria-hidden].absolute')).toHaveCount(1);
  expect(await page.evaluate(() => window.__began), 'nothing moves because a page was opened').toEqual([]);
  await nav.getByRole('link', { name: 'المراجعة' }).click();
  await expect(page).toHaveURL(/\/review$/);
  await expect.poll(() => page.evaluate(() => window.__began.length)).toBe(1);
  // It began in another place, moved by the spring that ADE has for it, and stands behind the open one now.
  const how = await page.evaluate(() => window.__began[0]!);
  expect(how).toMatch(/ in 181 ms by linear$/);
  expect(how).not.toMatch(/^(0px ?)+in/);
  await expect.poll(() => nav.locator('a[aria-current="page"]').evaluate((link) => {
    const mark = link.querySelector('[aria-hidden].absolute')!;
    const [a, b] = [mark, mark.parentElement!].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); });
    return a === b;
  })).toBe(true);
});

test('a figure is whole from its first moment: nothing grows, fills or counts up because a page was opened', async ({ people }) => {
  test.setTimeout(90_000);
  const { learner, learnerPages, teacher, teacherPages } = people;
  const found: string[] = [];
  for (const [{ page }, pages] of [[learner, ['today', 'plan', 'insights', 'exams', 'result', 'mistakes', 'library', 'lessons'].map((name) => learnerPages[name]!)], [teacher, [teacherPages.class!, teacherPages.student!]]] as const) {
    const tab = await page.context().newPage();
    await tab.emulateMedia({ reducedMotion: 'no-preference' });
    await watchMeasures(tab);
    for (const path of pages) {
      await tab.goto(path);
      await tab.locator('main h1').first().waitFor();
      await tab.waitForLoadState('networkidle');
      await tab.waitForTimeout(500);
      found.push(...(await tab.evaluate(() => window.__grew)).slice(0, 4).map((what) => `${path} ${what}`));
    }
    await tab.close();
  }
  expect(found).toEqual([]);
});

test('what has changed moves from what it was', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  // The week as the server tells it, with ten minutes today, and then with an hour.
  let today = 10;
  await page.route('**/api/v1/home', async (route) => {
    const response = await route.fetch(); const home = await response.json() as { today: string; week: { done_minutes: number; days: { day: string; minutes: number }[] } };
    for (const d of home.week.days) d.minutes = d.day === home.today ? today : 0;
    home.week.done_minutes = today;
    await route.fulfill({ response, json: home });
  });
  await page.addInitScript(() => { window.__began = []; addEventListener('transitionrun', (e) => window.__began.push(`${(e.target as Element).tagName} ${e.propertyName}`), true); });
  await page.goto('/');
  const petal = page.locator('.t-week path[fill="var(--accent)"]');
  await expect(petal).toHaveCount(1);
  const before = (await petal.boundingBox())!;
  // Something was done elsewhere in the app, and it was fifty minutes of work.
  await page.getByRole('link', { name: 'الخطة كلها' }).click();
  today = 60;
  await page.getByRole('button', { name: /^اعمل خطتي$|^رتّب من جديد$/ }).click();
  await expect(page.getByText('الخطة اتظبطت على اللي حصل فعلًا.')).toBeVisible();
  await page.evaluate(() => { window.__began = []; });
  await page.getByRole('link', { name: 'اليوم' }).first().click();
  await expect.poll(() => page.evaluate(() => window.__began)).toContain('path transform');
  await expect.poll(async () => (await petal.boundingBox())!.height).toBeGreaterThan(before.height * 1.3);
});

for (const [arrangement, style, top, welcome] of [['the book', 'botanical', '.sun-top', ['daylight']], ['the tiles', 'clay', '.stage-thing', ['daylight', 'set-down']]] as const) test(`the light on ${arrangement} welcomes somebody once, not at every return`, async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await learner.patch('/me/preferences', { style });
  await page.addInitScript(() => { window.__began = []; addEventListener('animationstart', (e) => window.__began.push(e.animationName), true); });
  await page.goto('/');
  await expect(page.locator(top)).toBeVisible();
  const welcomes = () => page.evaluate(() => window.__began.filter((name) => ['set-down', 'daylight'].includes(name)).sort());
  await expect.poll(welcomes).toEqual(welcome);
  await page.getByRole('link', { name: 'المكتبة' }).first().click();
  await expect(page).toHaveURL(/\/library$/);
  await page.getByRole('link', { name: 'اليوم' }).first().click();
  await expect(page.locator(top)).toBeVisible();
  await page.waitForTimeout(400);
  expect(await welcomes()).toEqual(welcome);
});
