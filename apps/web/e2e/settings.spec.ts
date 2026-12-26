/** Settings: a choice follows the person, data can be taken away, and an account can be erased. */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { PASSWORD, Person, signIn } from './helpers';

test('a room chosen on one device shows on another that is already signed in', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const other = await browser.newContext({ baseURL: baseURL! });
  const second = await other.newPage();
  await signIn(second, learner.email);
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'sage-whiskers');
  await learner.page.goto('/settings');
  // The first answer is slow, so the second choice is made before it comes back. The second one must stay.
  let slow = true;
  await learner.page.route('**/me/preferences', async (route) => { if (slow) { slow = false; await new Promise((done) => setTimeout(done, 1200)); } await route.continue(); });
  const use = learner.page.getByRole('button', { name: 'استخدمه', exact: true });
  await learner.page.getByRole('radio', { name: /أبيض ثلجي/ }).click({ force: true });
  await use.click();
  await expect(learner.page.locator('html')).toHaveAttribute('data-theme', 'snow-white');
  await learner.page.waitForTimeout(350);
  await learner.page.getByRole('radio', { name: /جرانيت/ }).click({ force: true });
  await use.click();
  await expect(learner.page.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
  for (let i = 0; i < 12; i += 1) { expect(await learner.page.locator('html').getAttribute('data-theme')).toBe('ocean-granite'); await learner.page.waitForTimeout(120); }
  await expect.poll(async () => ((await learner.get<{ user: { preferences: { theme: string } } }>('/auth/me')).user.preferences.theme)).toBe('ocean-granite');
  await expect(learner.page.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
  await second.reload();
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
});

test('looking at a room or a style changes nothing until it is used', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  const html = page.locator('html');
  // The page writes its look on <html> right after its first drawing.
  await expect(html).toHaveAttribute('data-hour', /.+/);
  const before = await html.evaluate((el) => ({ ...el.dataset }));
  const preview = page.getByRole('img', { name: /معاينة صفحة اليوم/ });
  await page.getByRole('radio', { name: /بن محمّص/ }).click({ force: true });
  await page.getByRole('radio', { name: /صلصال/ }).click({ force: true });
  await expect(preview).toHaveAccessibleName(/صلصال في بن محمّص/);
  await expect(preview.locator('[data-style]').first()).toHaveAttribute('data-style', 'clay');
  await expect(page.getByText('معاينة بس، لسه ما اتطبّقش.')).toBeVisible();
  expect(await html.evaluate((el) => ({ ...el.dataset }))).toEqual(before);
  expect((await learner.get<{ user: { preferences: { theme: string; style: string } } }>('/auth/me')).user.preferences).toMatchObject({ theme: 'sage-whiskers', style: 'botanical' });
  await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
  await expect(html).toHaveAttribute('data-style', 'clay');
  await expect(html).toHaveAttribute('data-theme', 'coffee-brown');
  await expect.poll(async () => (await learner.get<{ user: { preferences: { style: string } } }>('/auth/me')).user.preferences.style).toBe('clay');
  await page.reload();
  await expect(html).toHaveAttribute('data-style', 'clay');
});

test('quick choices of room all land, even on a slow computer', async ({ browser, baseURL }) => {
  // Six times slower on purpose, and slower still when the other tests use the same processor.
  test.setTimeout(100_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  const slow = await page.context().newCDPSession(page);
  await slow.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const rooms = [[/أبيض ثلجي/, 'snow-white'], [/جرانيت/, 'ocean-granite'], [/كراميل/, 'kitten-caramel'], [/بن محمّص/, 'coffee-brown'], [/أبيض ثلجي/, 'snow-white']] as const;
  // No waiting between them: the colours are still moving when the next one is chosen.
  for (const [name, id] of rooms) {
    await page.getByRole('radio', { name }).click({ force: true });
    await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', id, { timeout: 2000 });
  }
  await expect.poll(async () => ((await learner.get<{ user: { preferences: { theme: string } } }>('/auth/me')).user.preferences.theme)).toBe('snow-white');
});

test('the review ladder accepts Arabic digits and refuses a broken one', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings/study');
  const field = page.getByLabel('مواعيد المراجعة بالأيام');
  await field.fill('٧، ٣');
  await page.getByRole('button', { name: 'احفظ' }).click();
  await expect(page.getByText('اكتب من ٢ لـ ١٠ أرقام بتزيد')).toBeVisible();
  await field.fill('١، ٣، ١٠، ٣٠');
  await page.getByRole('button', { name: 'احفظ' }).click();
  await expect.poll(async () => ((await learner.get<{ user: { preferences: { ladder: number[] } } }>('/auth/me')).user.preferences.ladder)).toEqual([1, 3, 10, 30]);
});

test('a person downloads their data, then erases the account', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { name: 'هنا تجربة' });
  await learner.post('/starters/databases');
  const { page } = learner;
  await page.goto('/settings/data');
  await page.getByLabel('كلمة السر الحالية').fill(PASSWORD);
  await page.getByRole('button', { name: 'جهّز النسخة' }).click();
  const link = page.getByRole('link', { name: 'نزّلها' });
  await expect(link).toBeVisible({ timeout: 20_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  expect(bytes.includes(Buffer.from(PASSWORD))).toBe(false);

  await page.getByRole('button', { name: 'امسح حسابك' }).click();
  await page.getByRole('dialog').getByLabel('كلمة السر الحالية').fill('wrong-password-1');
  await page.getByRole('button', { name: 'امسح كل حاجة' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await page.getByRole('dialog').getByLabel('كلمة السر الحالية').fill(PASSWORD);
  await page.getByRole('button', { name: 'امسح كل حاجة' }).click();
  await expect(page).toHaveURL(/signin/);
  await signIn(page, learner.email);
  await expect(page.getByRole('alert')).toContainText('مش مظبوطين');
});


test('an uploaded colour identity previews, saves, and stays after reload', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  const chosen = page.getByRole('radio', { name: /بلاتين منتصف الليل/ });
  await chosen.click({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'sage-whiskers');
  await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'midnight-platinum');
  await expect.poll(async () => (await learner.get<{ user: { preferences: { theme: string } } }>('/auth/me')).user.preferences.theme).toBe('midnight-platinum');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'midnight-platinum');
});
