/** Reviews: they work without a connection and nothing is counted twice when it returns. */
import { expect, test } from '@playwright/test';
import { Person, serviceWorkerReady, withDueCards } from './helpers';

test('cards reviewed offline are sent once when the connection returns', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const before = await learner.get<{ cards: unknown[] }>('/reviews/queue');
  expect(before.cards.length).toBeGreaterThan(1);
  const { page } = learner;
  await page.goto('/review');
  await serviceWorkerReady(page);
  await expect(page.getByRole('button', { name: 'اقلب البطاقة' })).toBeVisible();

  await page.context().setOffline(true);
  await page.reload();
  for (let i = 0; i < 2; i += 1) {
    await page.getByRole('button', { name: 'اقلب البطاقة' }).click();
    await page.getByRole('button', { name: /^عارفها/ }).click();
  }
  await expect(page.getByText('مفيش نت دلوقتي')).toBeVisible();

  const batch = page.waitForResponse((r) => r.url().endsWith('/reviews') && r.request().method() === 'POST' && r.ok());
  await page.context().setOffline(false);
  await batch;
  await expect.poll(async () => (await learner.get<{ cards: { due_at: string }[] }>('/reviews/queue')).cards.filter((c) => new Date(c.due_at) < new Date()).length).toBe(before.cards.length - 2);
  await page.reload();
  await page.waitForTimeout(400);
  const after = await learner.get<{ cards: { due_at: string }[] }>('/reviews/queue');
  expect(after.cards.filter((c) => new Date(c.due_at) < new Date()).length).toBe(before.cards.length - 2);
});
