/** The plan follows the learner's hours and exams, and says what does not fit. */
import { expect, test } from '@playwright/test';
import { Person } from './helpers';

test('hours and an exam shape the week, and a block can be moved', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  await page.goto('/plan');
  await page.getByRole('button', { name: 'مواعيدك' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: /ضيف ميعاد: السبت/ }).click();
  await expect(dialog.getByRole('button', { name: 'شيل الميعاد' })).toHaveCount(8);
  await dialog.getByRole('button', { name: 'كرّر على كل الأيام' }).first().click();
  await dialog.getByRole('button', { name: 'احفظ' }).click();
  await expect(dialog).toBeHidden();
  const { windows } = await learner.get<{ windows: { weekday: number }[] }>('/availability');
  expect(new Set(windows.map((w) => w.weekday)).size).toBe(7);

  await page.getByRole('button', { name: 'ضيف امتحان' }).click();
  await dialog.getByLabel('اسم الامتحان').fill('امتحان الشبكات');
  const day = new Date(Date.now() + 6 * 86_400_000).toISOString().slice(0, 10);
  await dialog.getByLabel('يوم الامتحان').fill(day);
  await dialog.getByRole('button', { name: 'ضيف' }).click();
  await expect(page.getByText('امتحان الشبكات').first()).toBeVisible();

  const plan = await learner.get<{ days: { day: string; blocks: { id: string }[] }[] }>('/plan');
  const busy = plan.days.find((d) => d.blocks.length > 0)!;
  expect(busy).toBeTruthy();
  // Today is open from the start; another day opens when it is pressed.
  if (busy !== plan.days[0]) await page.locator(`[data-day="${busy.day}"]`).click();
  await page.getByRole('button', { name: /^عدّل/ }).first().click();
  await dialog.getByLabel('الساعة').fill('07:15');
  await dialog.getByRole('button', { name: 'انقلها' }).click();
  await expect.poll(async () => (await learner.get<{ days: { blocks: { start_minute: number }[] }[] }>('/plan')).days.flatMap((d) => d.blocks).some((b) => b.start_minute === 435)).toBe(true);
});

test('the focus timer survives closing the page', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  await learner.post('/plan/rebuild');
  const { page } = learner;
  await page.goto('/plan');
  await page.getByRole('radio', { name: '٢٥' }).check({ force: true });
  await page.getByRole('button', { name: 'ابدأ التركيز' }).click();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.waitForTimeout(1300);
  // Today knows about the clock, wherever it was started.
  await page.goto('/');
  await expect(page.getByText('جلسة تركيز شغّالة، باقي ٢٥ دقيقة')).toBeVisible();
  await page.getByRole('link', { name: 'ارجع لها' }).click();
  await expect(page).toHaveURL(/\/focus$/);
  await page.goto('/library');
  await page.goto('/plan');
  await expect(page.getByRole('timer')).toHaveText(/^٢٤:|^٢٥:٠٠$/);
  await page.getByRole('button', { name: 'الغيه' }).click();
  await expect(page.getByRole('button', { name: 'ابدأ التركيز' })).toBeVisible();
});
