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

test('a subject carries its name into its page, and a new section arrives', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  await count(page);
  await page.goto('/library');
  // The first page of a visit is simply there.
  await expect(page.locator('main .arrive')).toHaveCount(0);
  await page.getByRole('link', { name: /^Switching/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Switching' })).toBeVisible();
  expect(await page.evaluate(() => window.__morphs)).toBe(1);
  // The name left the card and reached the title: both ends took part.
  const parts = await page.evaluate(() => window.__parts);
  expect(parts).toEqual(expect.arrayContaining(['::view-transition-old(subject)', '::view-transition-new(subject)']));
  await page.getByRole('link', { name: 'ذاكر' }).first().click();
  await expect(page).toHaveURL(/\/study$/);
  await expect(page.locator('main .arrive')).toHaveCount(1);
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
  expect(await page.evaluate(() => Math.max(0, ...document.getAnimations().map((a) => Number(a.effect?.getComputedTiming().duration ?? 0))))).toBeLessThan(1);
});
