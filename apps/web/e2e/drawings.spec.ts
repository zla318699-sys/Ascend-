/** What is not here yet, and how something works, is drawn. The drawing says nothing that the words do not say. */
import { expect, test } from '@playwright/test';
import { PASSWORD, Person } from './helpers';

test('the studio is an atlas: every simulation has a drawing of its own', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!);
  await page.goto('/studio');
  // One is offered first, on a sheet of its own. The others are rows.
  const plates = page.locator('main a[href^="/studio/"] [data-sketch]');
  await expect(plates).toHaveCount(27);
  await expect(page.locator('main [data-sketch]')).toHaveCount(28);
  const names = await page.locator('main [data-sketch]').evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.sketch));
  expect(new Set(names).size).toBe(28);
  // Only what is seen is drawn: the sheet that is offered first is, and what is further down is not.
  await expect(page.locator('main [data-sketch]').first().locator('svg')).toHaveCount(1);
  expect(await page.locator('main [data-sketch]:not(:has(svg))').count()).toBeGreaterThan(5);
  // It answers a pointer.
  const one = plates.and(page.locator('[data-sketch="relay"]'));
  // On a phone each subject is one line until it is opened.
  const group = page.locator('main details', { has: page.locator('[data-sketch="relay"]') });
  if (!(await group.evaluate((e: HTMLDetailsElement) => e.open))) { expect(await one.locator('svg').count()).toBe(0); await group.locator('summary').click(); }
  await one.scrollIntoViewIfNeeded();
  await expect(one.locator('svg')).toHaveCount(1);
  const still = await one.locator('svg').innerHTML();
  const box = (await one.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
  await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.55, { steps: 6 });
  await expect.poll(async () => (await one.locator('svg').innerHTML()) !== still).toBe(true);
  // Nobody who listens to the page hears of it.
  await expect(page.getByRole('img', { name: /./ }).and(page.locator('[data-sketch]'))).toHaveCount(0);
});

test('an empty page draws what will be there, and leads on', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!);
  for (const [path, name] of [['/nowhere', 'loupe'], ['/notes', 'format'], ['/exams', 'plot']] as const) {
    await page.goto(path);
    const drawing = page.locator(`[data-sketch="${name}"]`);
    await drawing.scrollIntoViewIfNeeded();
    await expect(drawing.locator('svg'), path).toHaveCount(1);
  }
  await page.goto('/nowhere');
  await page.getByRole('link', { name: 'روح لليوم' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('devices have the names people give them, and a long list begins short', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
  for (let i = 0; i < 6; i++) { const other = await browser.newContext({ baseURL: baseURL!, ignoreHTTPSErrors: true, userAgent: phone }); expect((await other.request.post('/api/v1/auth/login', { headers: { Origin: baseURL! }, data: { email: learner.email, password: PASSWORD } })).ok()).toBe(true); await other.close(); }
  await page.goto('/settings/account');
  const list = page.locator('section', { has: page.getByRole('heading', { name: 'الأجهزة المفتوحة' }) });
  await expect(list.getByRole('listitem')).toHaveCount(5);
  await expect(list.getByRole('listitem').first()).toContainText(/^Chrome على /);
  await expect(list.getByRole('listitem').nth(1)).toContainText('Safari على آيفون');
  await list.getByRole('button', { name: 'ورّيني الباقي (٢)' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(7);
  // All of them but the one in the hand, in one go.
  await list.getByRole('button', { name: 'اخرج من كل الأجهزة التانية' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'اخرج من كل الأجهزة التانية' }).click();
  await expect(list.getByRole('listitem')).toHaveCount(1);
  expect((await learner.get<unknown[]>('/auth/sessions')).length).toBe(1);
});
