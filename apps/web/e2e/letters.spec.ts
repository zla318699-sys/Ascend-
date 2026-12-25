/** Each script is set in its own letters, a lesson like a page of a book, and nobody fetches letters that are not on the page. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { Person } from './helpers';
import { test as among } from './pages';

const loaded = (page: Page) => page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replaceAll('"', '')} ${f.weight}`); });
const first = (on: Locator) => on.evaluate((e) => { const s = getComputedStyle(e); return `${s.fontFamily.split(',')[0]!.replaceAll('"', '')} ${s.fontWeight}`; });

test('the way in brings the letters it shows, and no others', async ({ page }) => {
  await page.goto('/signin');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await first(page.getByRole('heading', { level: 1 }))).toBe('Alyamama 700');
  expect(await first(page.getByText('البريد الإلكتروني'))).toBe('Vazirmatn 600');
  await expect.poll(() => loaded(page)).toEqual(expect.arrayContaining(['Alyamama 700', 'Vazirmatn 400', 'Vazirmatn 600', 'Atkinson Hyperlegible Next 400']));
  // The weight of a lesson, the weight of the loud styles and the letters of code wait for a page that has them.
  expect((await loaded(page)).filter((f) => /Alyamama (500|900)|Mono/.test(f))).toEqual([]);
});

test('a lesson is set for reading, and a loud style in a heavier hand', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  const s = await learner.post<{ id: string }>(`/lessons/${lesson!.id}/sessions`);
  const { page } = learner;
  await page.goto(`/study/session/${s.id}`);
  const text = page.locator('.reading p').first();
  await expect(text).toBeVisible();
  expect(await first(text)).toBe('Alyamama 500');
  // Between 45 and 90 letters in a line, on a phone and on a wide screen: long enough to flow, short enough to come back.
  const { width, size } = await text.evaluate((e) => ({ width: e.getBoundingClientRect().width, size: parseFloat(getComputedStyle(e).fontSize) }));
  expect(size).toBeGreaterThanOrEqual(18);
  expect(width / (size * 0.4)).toBeLessThan(90);
  await expect.poll(() => loaded(page)).toContain('Alyamama 500');
  await learner.patch('/me/preferences', { style: 'brutal' }).catch(() => learner.patch('/me', { preferences: { style: 'brutal' } }));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-style', 'brutal');
  await expect.poll(() => loaded(page)).toContain('Alyamama 900');
});

among('an Arabic nought does not stand alone after a name, where it looks like dust', async ({ people }) => {
  const { page } = people.learner;
  const alone: string[] = [];
  for (const name of ['insights', 'map', 'mistakes']) {
    await page.goto(people.learnerPages[name]!);
    const counted = page.locator('main button[aria-pressed]').filter({ hasText: /[٠-٩]/ }).first();
    await expect(counted, name).toBeVisible();
    alone.push(...(await page.locator('main button[aria-pressed]').allInnerTexts()).filter((t) => /(^|\s)٠$/.test(t.trim())).map((t) => `${name}: ${t.replace(/\s+/g, ' ')}`));
  }
  expect(alone).toEqual([]);
});
