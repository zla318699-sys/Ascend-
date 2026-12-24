/** A public address, where signing up needs the owner's code. The server's side of it is in apps/api/tests/api/test_identity.py. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { CODE, newEmail, PASSWORD } from './helpers';

test('the page asks for the code, says when it is wrong, and sends what was typed', async ({ page }) => {
  await page.route('**/auth/options', (route) => route.fulfill({ json: { signup: 'code' } }));
  const typed: string[] = [];
  await page.route('**/auth/register', async (route) => {
    typed.push((route.request().postDataJSON() as { code: string }).code);
    await (typed.length === 1 ? route.fulfill({ status: 403, json: { code: 'signup_code', title: 'x', status: 403 } }) : route.continue());
  });
  await page.goto('/register');
  const code = page.getByLabel('كود التسجيل');
  await expect(code).toBeVisible();
  await page.getByLabel('اسمك').fill('زين');
  await page.getByLabel('البريد الإلكتروني').fill(newEmail());
  await page.getByLabel('كلمة السر', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'اعمل حساب' }).click();
  await expect(code).toBeFocused();
  expect(typed).toEqual([]);
  await code.fill('k7qm-2xrt-9pwb');
  await page.getByRole('button', { name: 'اعمل حساب' }).click();
  await expect(page.getByRole('alert')).toContainText('الكود ده مش مظبوط');
  expect((await new AxeBuilder({ page: page as never }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await code.fill(CODE.toLowerCase() || 'k7qm-2xrt-9pwa');
  await page.getByRole('button', { name: 'اعمل حساب' }).click();
  await expect(page).toHaveURL(/\/welcome$/);
  expect(typed).toEqual(['k7qm-2xrt-9pwb', CODE.toLowerCase() || 'k7qm-2xrt-9pwa']);
});

test('a computer of one’s own asks for no code', async ({ page }) => {
  test.skip(Boolean(CODE), 'this server asks for one');
  await page.goto('/register');
  await expect(page.getByLabel('البريد الإلكتروني')).toBeVisible();
  await expect(page.getByLabel('كود التسجيل')).toHaveCount(0);
});
