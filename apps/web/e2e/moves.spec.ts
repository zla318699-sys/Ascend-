/** What comes in also goes out, what is wrong says so, and whoever asked for stillness has the end of it at once. */
import { expect, test } from '@playwright/test';
import { Person } from './helpers';

for (const still of [false, true]) {
  test(`a sheet ${still ? 'is gone at once for someone who asked for stillness' : 'keeps what it holds while it goes back'}`, async ({ browser, baseURL }) => {
    const learner = await Person.create(browser, baseURL!, { still });
    await learner.post('/starters/switching');
    const { page } = learner;
    await page.goto('/library');
    await page.getByRole('button', { name: 'ضيف مادة' }).first().click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await expect.poll(() => sheet.evaluate((d) => d.getAnimations().length)).toBe(0);
    const after = await sheet.evaluate(async (d: HTMLDialogElement) => {
      d.querySelector<HTMLButtonElement>('header button')!.click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { open: d.open, seen: getComputedStyle(d).display !== 'none', words: d.textContent!.length, quiet: d.inert && d.getAttribute('aria-hidden') === 'true' };
    });
    expect(after.open).toBe(false);
    if (still) expect(after.seen).toBe(false);
    else expect(after).toMatchObject({ seen: true });
    if (!still) expect(after.words, 'the sheet left empty').toBeGreaterThan(10);
    await expect(page.locator('dialog:not([open]) header')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // One that leaves is not there for anybody who presses or listens.
    expect(after.quiet).toBe(true);
    // The hand is where it was before.
    await expect(page.getByRole('button', { name: 'ضيف مادة' }).first()).toBeFocused();
  });
}

test('a field that is not right says no once, and its words say why', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('كلمة السر', { exact: true }).fill('قصيرة');
  await page.getByRole('button', { name: 'اعمل حساب' }).click();
  const field = page.getByLabel('كلمة السر', { exact: true });
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  expect(await field.evaluate((e) => getComputedStyle(e).animationName)).toBe('refuse');
  await expect(field).toHaveAccessibleDescription(/\S/);
});

test('the open tab is in view, also when the page is opened at its address', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات' });
  const { page } = learner;
  await page.goto(`/library/${subject.id}/questions`);
  const open = page.getByRole('navigation', { name: 'شبكات' }).locator('[aria-current="page"]');
  await expect(open).toHaveText('الأسئلة');
  await expect.poll(() => open.evaluate((a) => { const r = a.getBoundingClientRect(), n = a.parentElement!.getBoundingClientRect(); return r.left >= n.left - 1 && r.right <= n.right + 1; })).toBe(true);
});

test('a file held over its place is answered', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات' });
  const { page } = learner;
  await page.goto(`/library/${subject.id}`);
  await page.getByRole('button', { name: 'ارفع ملف' }).first().click();
  const place = page.getByRole('dialog').locator('.drop');
  const files = await page.evaluateHandle(() => new DataTransfer());
  await place.dispatchEvent('dragover', { dataTransfer: files });
  await expect(place).toHaveAttribute('data-over', 'true');
  await place.dispatchEvent('dragleave', { dataTransfer: files });
  await expect(place).not.toHaveAttribute('data-over');
});

test('a finished sitting offers a break that breathes', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/focus');
  await page.getByRole('button', { name: 'ابدأ التركيز' }).click();
  await page.getByRole('button', { name: 'خلصت' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'خد راحة' })).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText(/^٠٤:|^٠٥:٠٠$/);
  const chest = page.locator('.breath');
  await expect(chest).toHaveAttribute('data-in', 'true');
  await expect(chest).not.toHaveAttribute('data-in', { timeout: 6000 });
  expect(await chest.evaluate((e) => e.getAnimations().length)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'عدّي الراحة' }).click();
  await expect(page.getByRole('button', { name: 'ابدأ التركيز' })).toBeVisible();
});
