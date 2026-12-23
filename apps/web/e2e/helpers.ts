import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'olive-branch-27';
export const newEmail = () => `e2e-${randomUUID().slice(0, 12)}@example.com`;

/** Creates a fictional account through the real form. */
export async function register(page: Page, email = newEmail(), kind: 'طالب' | 'مدرّس' | 'معهد' = 'طالب') {
  await page.goto('/register');
  await page.getByRole('radio', { name: kind }).check({ force: true });
  await page.getByLabel('اسمك').fill('زين تجربة');
  if (kind !== 'طالب') await page.getByLabel('اسم المعهد أو المجموعة').fill('معهد تجريبي');
  await page.getByLabel('البريد الإلكتروني').fill(email);
  await page.getByLabel('كلمة السر', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'اعمل حساب' }).click();
  await expect(page.getByRole('heading', { name: 'اختار غرفتك' })).toBeVisible();
  return email;
}

export async function finishWelcome(page: Page) {
  await page.getByRole('button', { name: 'كمّل' }).click();
  await page.getByRole('button', { name: 'كمّل' }).click();
  await page.getByRole('button', { name: 'عدّي دلوقتي' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
}

export async function signIn(page: Page, email: string) {
  await page.goto('/signin');
  await signInHere(page, email);
}

export async function signInHere(page: Page, email: string) {
  await page.getByLabel('البريد الإلكتروني').fill(email);
  await page.getByLabel('كلمة السر', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'ادخل' }).click();
}

export const serviceWorkerReady = (page: Page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }));
    return registration.active?.state;
  });
