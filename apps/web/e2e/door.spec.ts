/**
 * A learner comes in with a code (docs/adr/0024): the four pictures that the owner approved, walked through by two people. The
 * new look is locked, so the page of a code is opened by its address.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { passTime, Person } from './helpers';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const NIGHT = 'اكتب الكود اللي وصلك';
interface Made { id: string; name: string; code: string }

async function owner(browser: Browser, baseURL: string) {
  const who = await Person.create(browser, baseURL, { still: true, name: 'يوسف تجربة' });
  await passTime(who, 'update users set app_owner = true where id = (select user_id from memberships where user_id = :u limit 1)');
  return who;
}
const phone = async (browser: Browser, baseURL: string) => (await browser.newContext({ baseURL, reducedMotion: 'reduce', ignoreHTTPSErrors: baseURL.startsWith('https://localhost') })).newPage();
async function type(page: Page, code: string) {
  await page.goto('/code');
  await page.getByRole('textbox', { name: NIGHT }).fill(code);
  await page.getByRole('button', { name: 'ادخل' }).click();
}
/** Nothing is cut, nothing asks to be scrolled sideways, and nothing is hard to read. */
async function sound(page: Page, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name}: sideways`).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page: page as never }).withTags(TAGS).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), name).toEqual([]);
  await test.info().attach(name, { body: await page.screenshot(), contentType: 'image/png' });
}

test('the owner makes a code, and the learner comes in with it alone', async ({ browser, baseURL }) => {
  const boss = await owner(browser, baseURL!);
  await boss.page.goto('/students/new');
  await boss.page.getByRole('textbox', { name: 'اسم الطالب' }).fill('نور');
  await sound(boss.page, 'a new code');
  await boss.page.getByRole('button', { name: 'اعمل الكود' }).click();
  const code = (await boss.page.getByLabel('كود نور').innerText()).replace(/\s/g, '');
  expect(code).toMatch(/^[A-Z2-9]{12}$/);
  await sound(boss.page, 'the code, once');

  const page = await phone(browser, baseURL!);
  await page.goto('/code');
  await expect(page.getByRole('heading', { name: NIGHT })).toBeVisible();
  await sound(page, 'the door');
  await page.getByRole('textbox', { name: NIGHT }).pressSequentially(code.toLowerCase());
  await page.getByRole('button', { name: 'ادخل' }).click();
  await expect(page.getByRole('heading', { name: 'اختار غرفتك' })).toBeVisible();
  // The code stands in no address that this page has been at.
  expect(page.url().toUpperCase()).not.toContain(code);

  await boss.page.goto('/students');
  await expect(boss.page.getByRole('region', { name: 'كل الطلبة' }).getByRole('button', { name: /نور/ })).toContainText('شغال');
  await sound(boss.page, 'the learners');
});

test('another phone waits, opens by itself once it is allowed, and the old one is signed out', async ({ browser, baseURL }) => {
  const boss = await owner(browser, baseURL!);
  const made = await boss.post<Made>('/students', { name: `سلمى ${Date.now() % 10_000}` });
  const [old, fresh] = await Promise.all([phone(browser, baseURL!), phone(browser, baseURL!)]);
  await type(old, made.code);
  await expect(old.getByRole('heading', { name: 'اختار غرفتك' })).toBeVisible();
  await type(fresh, made.code);
  await expect(fresh.getByRole('heading', { name: 'الموبايل ده جديد' })).toBeVisible();
  await sound(fresh, 'a phone that waits');
  // Closed and opened again, it still waits.
  await fresh.goto('/code');
  await expect(fresh.getByRole('heading', { name: 'الموبايل ده جديد' })).toBeVisible();

  await boss.page.goto('/students');
  const card = boss.page.getByRole('region', { name: 'مستني موافقتك' }).getByRole('article').filter({ hasText: made.name });
  await expect(card).toBeVisible();
  await sound(boss.page, 'somebody waits');
  await card.getByRole('button', { name: /^اسمح/ }).click();
  await expect(card).toHaveCount(0);
  await expect(fresh.getByRole('heading', { name: 'اختار غرفتك' })).toBeVisible({ timeout: 25_000 });
  await old.reload();
  await expect(old).toHaveURL(/\/(signin|code)$/);
});

test('a wrong code says so and keeps what was typed, and nobody else sees the page of learners', async ({ browser, baseURL }) => {
  const page = await phone(browser, baseURL!);
  await type(page, 'AAAA-BBBB-CCCC');
  await expect(page.getByText(/الكود ده مش بيفتح حاجة/)).toBeVisible();
  await expect(page.getByRole('textbox', { name: NIGHT })).toHaveValue('AAAABBBBCCCC');
  await sound(page, 'a wrong code');
  const other = await Person.create(browser, baseURL!, { still: true });
  await other.page.goto('/students');
  await expect(other.page.getByRole('button', { name: /اسمح/ })).toHaveCount(0);
  await expect(other.page.getByRole('link', { name: 'اعمل كود لطالب جديد' })).toHaveCount(0);
});
