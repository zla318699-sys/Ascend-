/** The library: what is the learner's own and what ASCEND wrote, how anything in it is found, and where a sentence comes from. */
import { expect, test, type Page } from '@playwright/test';
import { Person } from './helpers';

test.use({ actionTimeout: 10_000 });
const mine = (page: Page) => page.getByRole('region', { name: 'موادك' });
const ours = (page: Page) => page.getByRole('region', { name: 'مواد من ASCEND' });
const box = (page: Page) => page.getByRole('textbox', { name: 'دوّر في موادك وملفاتك' });
const drawer = (page: Page) => page.getByRole('dialog');
/** On a phone the order and the filters fold behind one button. */
const narrow = async (page: Page) => { await expect(page.getByRole('textbox', { name: 'دوّر في موادك وملفاتك' })).toBeVisible(); const button = page.getByRole('button', { name: /^رتّب وفلتر/ }); if (await button.isVisible() && await button.getAttribute('aria-expanded') !== 'true') await button.click(); };
const names = (page: Page) => page.locator('main li h3').allTextContents();

test('own subjects stand apart from what ASCEND wrote, each once, and none is a poster', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  // The same name twice: one is an introduction and one is the learner's. They are two things.
  await learner.post('/subjects', { title: 'Switching' }); await learner.post('/subjects', { title: 'شبكات ٢' });
  const { page } = learner;
  await page.goto('/library');
  await expect(mine(page).locator('li')).toHaveCount(2);
  // The six of the second term, and the seven before them, which this server still offers.
  await expect(ours(page).locator('li')).toHaveCount(13);
  await expect(ours(page)).toContainText('كتبها فريق ASCEND مش إنت');
  await expect(ours(page).getByRole('link', { name: /Switching/ })).toHaveCount(1);
  await expect(mine(page).getByRole('link', { name: /Switching/ })).toHaveCount(1);
  const heights = await page.locator('main li').evaluateAll((all) => all.map((li) => li.getBoundingClientRect().height));
  expect(Math.max(...heights)).toBeLessThan(200);
  // As a list each is one line, and the choice is remembered.
  await narrow(page);
  await page.getByRole('radio', { name: 'قايمة' }).check({ force: true });
  const lines = await mine(page).locator('li').evaluateAll((all) => all.map((li) => li.getBoundingClientRect().height));
  expect(Math.max(...lines)).toBeLessThan(90);
  await page.reload(); await narrow(page);
  await expect(page.getByRole('radio', { name: 'قايمة' })).toBeChecked();
  // Sorted by name.
  await page.getByLabel('الترتيب').selectOption('name');
  await expect.poll(async () => (await names(page)).slice(0, 2)).toEqual(['شبكات ٢', 'Switching']);
});

test('a search finds a subject by an idea in it, a file by its name, and the page that says it', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/databases');
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات ٢' });
  const id = await learner.upload(subject.id, 'guide.pdf', 'study_guide', 'مذكرة السويتشات');
  const { page } = learner;
  await page.goto('/library');
  await box(page).fill('MAC');
  await expect(mine(page).getByRole('link', { name: /شبكات ٢/ })).toContainText('MAC');
  await expect(ours(page).getByRole('link')).toHaveCount(0);
  const inside = page.getByRole('region', { name: 'جوه الملفات' });
  await inside.getByRole('button', { name: /صفحة/ }).first().click();
  await expect(drawer(page)).toContainText('مذكرة السويتشات');
  await expect(drawer(page).locator('blockquote')).toContainText(/MAC/);
  await expect(drawer(page).locator('canvas')).toBeVisible();
  // The address leads there again, the way back closes it, and the whole file is one press away.
  await expect(page).toHaveURL(new RegExp(`file=${id}`));
  await page.goBack();
  await expect(drawer(page)).toBeHidden();
  await expect(box(page)).toHaveValue('MAC');
  // Both scripts, and any form of the word.
  await box(page).fill('سويتش');
  await expect(mine(page).getByRole('link', { name: /شبكات ٢/ })).toBeVisible();
  await box(page).fill('كلمة مش موجودة خالص');
  await expect(page.getByText('مفيش حاجة عن «كلمة مش موجودة خالص»')).toBeVisible();
  // Someone else asks for the same word and is told of nothing.
  const other = await Person.create(browser, baseURL!, { still: true });
  await other.page.goto('/library');
  await box(other.page).fill('MAC');
  await expect(other.page.getByText('مفيش حاجة عن «MAC»')).toBeVisible();
});

test('files are listed by kind and state, and one says how each page was read and what was made of it', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات ٢' });
  await Promise.all([learner.upload(subject.id, 'guide.pdf', 'study_guide', 'مذكرة السويتشات'), learner.upload(subject.id, 'exam.pdf', 'exam', 'امتحان يناير'), learner.upload(subject.id, 'solution.pdf', 'exam_solution', 'حل يناير')]);
  const { page } = learner;
  await page.goto('/library');
  await page.getByRole('radio', { name: 'ملفات' }).check({ force: true });
  await expect.poll(() => names(page)).toHaveLength(3);
  // The first file is in the first window.
  expect((await page.locator('main li h3').first().boundingBox())!.y).toBeLessThan(page.viewportSize()!.height * 0.55);
  await narrow(page);
  await page.getByLabel('النوع').selectOption('exam');
  await expect.poll(() => names(page)).toEqual(['امتحان يناير']);
  await page.getByLabel('النوع').selectOption('');
  await page.getByLabel('الحالة').selectOption('failed');
  await expect(page.getByText('مفيش ملفات بالاختيارات دي')).toBeVisible();
  await expect(page).toHaveURL(/view=files&state=failed|state=failed.*view=files/);
  await page.getByRole('button', { name: 'شيل الاختيارات' }).click();
  await page.getByRole('button', { name: /مذكرة السويتشات/ }).click();
  await expect(drawer(page).locator('canvas')).toBeVisible();
  await expect(drawer(page)).toContainText('الكلام متاخد من الملف نفسه');
  await expect(drawer(page).getByRole('list', { name: 'الدروس اللي طلعت منه' }).getByRole('link').first()).toBeVisible();
  await drawer(page).getByRole('button', { name: 'الصفحة اللي بعدها' }).click();
  await expect(drawer(page)).toContainText('صفحة ٢ من');
  await drawer(page).getByRole('link', { name: 'اقراه كامل' }).click();
  await expect(page).toHaveURL(/\/read\/.+\?page=2/);
  await page.goBack();
  // It goes, and so does what the search knew of it.
  await drawer(page).getByRole('button', { name: 'امسح الملف' }).click();
  await drawer(page).last().getByRole('button', { name: 'امسح الملف' }).click();
  await expect.poll(() => names(page)).toHaveLength(2);
  await box(page).fill('جدول MAC');
  await expect(page.getByRole('region', { name: 'جوه الملفات' }).getByRole('button', { name: /مذكرة السويتشات/ })).toHaveCount(0);
});

test('the library asks for all that it shows at once, and not for one thing after another', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/subjects', { title: 'شبكات ٢' });
  const { page } = learner;
  let go!: () => void;
  const gate = new Promise<void>((done) => { go = done; });
  await page.route('**/api/v1/subjects', async (route) => { await gate; await route.continue().catch(() => undefined); });
  const introductions = page.waitForRequest((r) => r.url().endsWith('/api/v1/starters'), { timeout: 4000 }).then(() => 'asked', () => 'waited for the subjects');
  await page.goto('/library');
  expect(await introductions).toBe('asked');
  go();
  await expect(page.getByRole('heading', { name: 'مواد من ASCEND' })).toBeVisible();
});
