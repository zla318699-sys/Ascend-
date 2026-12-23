/** Files: what was uploaded is read, searched, cited by page, and removed. */
import { expect, test } from '@playwright/test';
import { fixture, Person } from './helpers';

test('a PDF becomes searchable, cites its page and opens there', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!);
  await page.goto('/library');
  await page.getByRole('button', { name: 'ضيف مادة' }).click();
  await page.getByLabel('اسم المادة').fill('شبكات');
  await page.getByRole('button', { name: 'ضيف', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'شبكات' })).toBeVisible();

  await page.getByRole('button', { name: 'ارفع ملف' }).click();
  await page.locator('input[type=file]').setInputFiles(fixture('guide.pdf'));
  await expect(page.getByText('جاهز', { exact: true })).toBeVisible({ timeout: 25_000 });

  // The same file again is recognised, not stored twice.
  await page.getByRole('button', { name: 'ارفع ملف' }).click();
  await page.locator('input[type=file]').setInputFiles(fixture('guide.pdf'));
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('جاهز', { exact: true })).toHaveCount(1);

  await page.getByRole('searchbox', { name: 'دوّر جوه ملفاتك' }).fill('جدول MAC');
  const hit = page.getByRole('link', { name: /صفحة/ }).first();
  await expect(hit).toBeVisible();
  const href = await hit.getAttribute('href');
  await hit.click();
  await expect(page).toHaveURL(new RegExp(`${href!.split('?')[1]}$`));
  await expect(page.locator('canvas')).toBeVisible();
  await expect.poll(() => page.locator('canvas').evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, Math.min(400, c.height));
    let dark = 0;
    for (let i = 0; i < data.length; i += 16) if (data[i]! < 120 && data[i + 3]! > 0) dark += 1;
    return dark;
  }), { message: 'the page is drawn, not blank' }).toBeGreaterThan(100);
  await page.getByRole('radio', { name: 'اقراها كنص' }).check({ force: true });
  await expect(page.locator('article')).toContainText('السويتش');
});

test('a file that is not a PDF is refused with a reason', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'تجربة' });
  const { page } = learner;
  await page.goto(`/library/${subject.id}`);
  await page.getByRole('button', { name: 'ارفع ملف' }).first().click();
  await page.locator('input[type=file]').setInputFiles({ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('<html>not a pdf</html>') });
  await expect(page.getByText(/PDF/).last()).toBeVisible();
  expect(await learner.get<unknown[]>(`/subjects/${subject.id}/documents`)).toEqual([]);
});

test('one person cannot open the files of another', async ({ browser, baseURL }) => {
  const [owner, stranger] = await Promise.all([Person.create(browser, baseURL!), Person.create(browser, baseURL!)]);
  const subject = await owner.post<{ id: string }>('/subjects', { title: 'خاص بيا' });
  expect(await stranger.refused(`/subjects/${subject.id}`)).toBe(404);
  await stranger.page.goto(`/library/${subject.id}`);
  await expect(stranger.page.getByRole('alert')).toBeVisible();
  await expect(stranger.page.getByText('خاص بيا')).toHaveCount(0);
});

test('the concept map can be read as a list', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const { page } = learner;
  await page.goto(`/library/${subject.id}/map`);
  await page.getByText('المفاهيم كقايمة').click();
  await page.getByRole('button', { name: /جدول MAC/ }).last().click();
  await expect(page.getByRole('heading', { name: 'جدول MAC' })).toBeVisible();
});
