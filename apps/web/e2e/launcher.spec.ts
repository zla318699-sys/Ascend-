/** The way into the simulations: one for now with its reason, the rest by subject, and filters that stay in the address. */
import { expect, type Page } from '@playwright/test';
import { test } from './pages';

const rows = (page: Page) => page.locator('main details a[href^="/studio/"]');
const hrefs = (page: Page) => page.locator('main a[href^="/studio/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')));

test('one is for now and says why, and nothing stands on the page twice', async ({ people }) => {
  const { page } = people.learner;
  await page.goto('/studio');
  const now = page.getByRole('region', { name: 'ابدأ بدي' });
  await expect(now).toContainText(/عشان «.+» محتاجة شغل/);
  await expect(now.getByRole('link', { name: 'جرّبها دلوقتي' })).toBeVisible();
  const all = await hrefs(page);
  expect(all).toHaveLength(28);
  expect(new Set(all).size).toBe(28);
  // Any of them is two presses away, also on a phone, where a subject opens first.
  const group = page.locator('main details').filter({ has: page.getByRole('heading', { name: 'قواعد البيانات', exact: true, includeHidden: true }) });
  if (test.info().project.name === 'phone') { await expect(rows(page).filter({ visible: true }).filter({ hasText: 'JOIN' })).toHaveCount(0); await group.locator('summary').click(); }
  await group.getByRole('link', { name: /JOIN صف صف/ }).click();
  await expect(page).toHaveURL('/studio/sql-join');
});

test('the filters narrow by subject, time, what one does and depth, and survive a look inside', async ({ people }) => {
  const { page } = people.learner;
  await page.goto('/studio');
  await page.getByLabel('المادة', { exact: true }).selectOption('databases');
  await expect(rows(page)).toHaveCount(5);
  await page.getByLabel('الوقت', { exact: true }).selectOption('5');
  await expect(rows(page)).toHaveCount(4);
  await page.getByLabel('عايز إيه؟').selectOption('do');
  await expect(rows(page)).toHaveCount(1);
  await expect(page).toHaveURL(/field=databases/);
  await rows(page).first().click();
  await expect(page).toHaveURL('/studio/erd');
  await page.goBack();
  await expect(page.getByLabel('المادة', { exact: true })).toHaveValue('databases');
  await expect(rows(page)).toHaveCount(1);
  await page.getByLabel('المادة', { exact: true }).selectOption('reports');
  await expect(page.getByText('مفيش محاكاة بالاختيارات دي')).toBeVisible();
  await page.getByRole('button', { name: 'شيل الاختيارات' }).click();
  await page.getByRole('checkbox', { name: 'ليها مجسّم' }).check();
  await expect(rows(page)).toHaveCount(5);
});

test('on a phone the steps are under the thumb in every simulation, and what can be changed opens above them', async ({ people }) => {
  test.skip(test.info().project.name !== 'phone', 'a wide page shows all of it at once');
  test.setTimeout(100_000);
  const { page } = people.learner;
  await page.goto('/studio');
  const low: string[] = [];
  for (const href of await hrefs(page)) {
    await page.goto(href!);
    const play = page.locator('[data-player] .control').last();
    await expect(play).toBeVisible();
    const [box, bar] = [(await play.boundingBox())!, (await page.locator('[data-dock]').boundingBox())!];
    if (box.y + box.height > bar.y) low.push(`${href}: ${Math.round(box.y + box.height)} under ${Math.round(bar.y)}`);
  }
  expect(low).toEqual([]);
  await page.goto('/studio/stp');
  // It is on the page and folded away: asked before the page is there, "is it hidden?" would be true of nothing at all.
  await expect(page.getByLabel('SW3 priority')).toBeAttached();
  await expect(page.getByLabel('SW3 priority')).not.toBeInViewport();
  await page.getByRole('button', { name: 'غيّر فيها' }).click();
  await page.getByLabel('SW3 priority').selectOption('24576');
  // The drawing is still there to be seen answering.
  const drawing = page.locator('[data-player] svg[role=img]');
  await expect(drawing.getByText('24576:0C')).toBeInViewport();
  await expect.poll(async () => (await drawing.boundingBox())!.y).toBeGreaterThanOrEqual(0);
  const [box, panel] = [(await drawing.boundingBox())!, (await page.getByLabel('SW1 priority').boundingBox())!];
  expect(box.y + box.height, 'the drawing ends above what is being changed').toBeLessThanOrEqual(panel.y);
  await page.getByRole('button', { name: 'الخطوة اللي بعدها' }).click();
  await expect(drawing.getByText('SW3 ★')).toBeInViewport();
  expect((await drawing.boundingBox())!.y).toBe(box.y);
});
