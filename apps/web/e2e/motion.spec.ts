/** Movement: it follows what moved, and nothing depends on it. */
import { expect, test, type Page } from '@playwright/test';
import { Person } from './helpers';

declare global { interface Window { __morphs: number; __parts: string[] } }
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
