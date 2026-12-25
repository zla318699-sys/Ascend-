/** Reviews: they work without a connection and nothing is counted twice when it returns. */
import { expect, test, type Page } from '@playwright/test';
import { Person, serviceWorkerReady, withDueCards } from './helpers';

const SAID = 'قلتها في سري، ورّيني';
/** Everything this device keeps for its owner, as text. */
const kept = (page: Page) => page.evaluate(() => new Promise<string>((done, fail) => {
  const request = indexedDB.open('ascend-device');
  request.onerror = () => fail(request.error);
  request.onsuccess = () => {
    const all = request.result.transaction('kv').objectStore('kv').getAll();
    all.onsuccess = () => { done(JSON.stringify(all.result)); request.result.close(); };
  };
}));

test('the answer is nowhere to be found until the learner has tried or said that it is gone', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const { page } = learner;
  const [first] = (await learner.get<{ cards: { id: string; front: string }[] }>('/reviews/queue')).cards;
  const { back } = await learner.post<{ back: string }>(`/cards/${first!.id}/turn`, { how: 'said' });
  const received: string[] = [];
  page.on('response', async (r) => { if (r.url().includes('/api/') && r.ok()) received.push(await r.text().catch(() => '')); });
  await page.goto('/review');
  await expect(page.getByRole('heading', { name: first!.front })).toBeVisible();
  await expect.poll(() => kept(page)).toContain('sealed');
  await page.waitForLoadState('networkidle');
  const words = back.slice(0, 24);
  expect(received.length).toBeGreaterThan(1);
  expect(received.filter((text) => text.includes(words))).toEqual([]);
  expect(await page.content()).not.toContain(words);
  expect(await kept(page)).not.toContain(words);

  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await expect(page.locator('main')).toContainText(words);
  // Whoever forgot has one way on, and the card comes back tomorrow.
  await expect(page.getByRole('button', { name: /^(نسيتها|صعبة|عارفها|سهلة)/ })).toHaveCount(0);
  const sent = page.waitForRequest((r) => r.url().endsWith('/reviews') && r.method() === 'POST');
  await page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' }).click();
  expect((await sent).postDataJSON()).toMatchObject({ reviews: [{ card_id: first!.id, grade: 1 }] });
});

test('what is written is compared, rated only afterwards, and what fell out comes back as other questions', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const { page } = learner;
  const { cards } = await learner.get<{ cards: { id: string; concept_id: string }[] }>('/reviews/queue');
  await page.goto('/review');
  await expect(page.getByText(`السؤال ١ من ${cards.length.toLocaleString('ar-EG')}`)).toBeVisible();
  // Nothing is claimed about a memory that was asked once.
  await expect(page.locator('main')).not.toContainText(/احتمال|٪/);
  await page.getByLabel('اكتب اللي فاكره').fill('مش متأكد خالص من الموضوع ده');
  await expect(page.getByRole('button', { name: /^(نسيتها|صعبة|عارفها|سهلة)/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'قارن إجابتي' }).click();
  await expect(page.getByText('اللي ناقص')).toBeVisible();
  await expect(page.getByText('مش متأكد خالص من الموضوع ده')).toBeVisible();
  await page.getByRole('button', { name: /^نسيتها/ }).click();
  for (let i = 1; i < cards.length; i += 1) {
    await expect(page.getByText(`السؤال ${(i + 1).toLocaleString('ar-EG')} من ${cards.length.toLocaleString('ar-EG')}`)).toBeVisible();
    await page.getByRole('button', { name: SAID }).click();
    await page.getByRole('button', { name: /^عارفها/ }).click();
  }
  await expect(page.getByRole('heading', { name: 'مراجعة النهارده خلصت' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'جرّب أسئلة تانية عليه' })).toHaveAttribute('href', `/practice?concepts=${cards[0]!.concept_id}`);
});

test('cards reviewed offline are sent once when the connection returns', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const before = await learner.get<{ cards: unknown[] }>('/reviews/queue');
  expect(before.cards.length).toBeGreaterThan(1);
  const { page } = learner;
  await page.goto('/review');
  await serviceWorkerReady(page);
  await expect(page.getByRole('button', { name: SAID })).toBeVisible();
  // The pack for a day without a network follows the page, once the page is there.
  await expect.poll(() => kept(page)).toContain('sealed');

  await page.context().setOffline(true);
  await page.reload();
  for (let i = 0; i < 2; i += 1) {
    await page.getByRole('button', { name: SAID }).click();
    await expect(page.getByRole('heading', { name: 'الإجابة' })).toBeVisible();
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
