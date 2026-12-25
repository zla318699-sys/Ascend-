/** The exam centre: a real date and an estimate are two things, an estimate says what it rests on, and a paper may have no clock. */
import { expect, test, type Page } from '@playwright/test';
import { answerInPage, answerKey, Person } from './helpers';

test.use({ actionTimeout: 10_000 });
interface Paper { id: string; questions: Parameters<typeof answerInPage>[1][]; status: string; remaining_seconds: number | null; answers: Record<string, unknown> }
const real = (page: Page) => page.getByRole('region', { name: 'الامتحان الحقيقي' });
const ready = (page: Page) => page.getByRole('region', { name: 'استعدادك' });

test('the real exam and the estimate stand apart, and too few answers are not a number', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const { page } = learner;
  await page.goto('/exams');
  await expect(real(page)).toContainText('من غير ميعاد');
  await expect(ready(page)).toContainText('لسه محتاج بيانات');
  await expect(ready(page)).toContainText('جاوبت ٠ من ٨');
  // Neither nought per cent nor any other: nothing is known yet.
  expect(await ready(page).innerText()).not.toMatch(/[%٪]/);
  // The sand is for a clock that runs, and none does here.
  await expect(page.locator('main img[src*="hourglass"]')).toHaveCount(0);
  const day = new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10);
  await learner.post('/milestones', { subject_id: subject.id, title: 'نهائي الشبكات', day });
  await page.reload();
  await expect(real(page)).toContainText('نهائي الشبكات');
  await expect(real(page)).toContainText('٩');
  await expect(ready(page)).not.toContainText('نهائي الشبكات');
});

test('a topic opens to what its number rests on and to the next thing to do', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات ٢' });
  await learner.upload(subject.id, 'guide.pdf', 'study_guide', 'ملزمة السويتش');
  await learner.upload(subject.id, 'exam.pdf', 'exam', 'امتحان يناير');
  const { page } = learner;
  await page.goto('/exams');
  const topics = page.getByRole('list', { name: 'المقرر بالأوزان' });
  const asked = (await learner.get<{ topics: { title: string; asked: number }[] }[]>('/readiness'))[0]!.topics.find((t) => t.asked > 0)!;
  await topics.getByRole('button', { name: new RegExp(asked.title) }).click();
  const open = topics.getByRole('group', { name: asked.title });
  await expect(open).toContainText('لسه ما جاوبتش عليه');
  // A question of a real paper names its paper and its page.
  await expect(open.getByRole('button', { name: /امتحان يناير/ }).first()).toBeVisible();
  await open.getByRole('link', { name: 'اتدرّب عليه' }).click();
  await expect(page).toHaveURL(/\/practice\?.*concepts=/);
});

test('an exam without a clock has none, waits through a visit elsewhere, and is marked when handed in', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  const { page } = learner;
  await page.goto('/exams');
  await page.getByRole('button', { name: 'اعمل امتحان' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('عدد الأسئلة').selectOption('5');
  await dialog.getByRole('radio', { name: 'من غير وقت' }).check({ force: true });
  await expect(dialog.getByLabel('المدة')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'اعمل امتحان' }).click();
  const row = page.getByRole('list', { name: 'امتحانات التدريب' }).locator('li').first();
  await expect(row).toContainText('من غير وقت');
  // It says what it is made of, and does not pass for a real paper.
  await expect(row).toContainText('٥ من مقدمات ASCEND');
  await row.getByRole('button', { name: /^ابدأ/ }).click();
  await expect(dialog).toContainText('مفيش وقت بيعد');
  await expect(dialog.locator('img[src*="hourglass"]')).toHaveCount(0);
  const opened = page.waitForResponse((r) => r.url().endsWith('/attempts') && r.ok());
  await dialog.getByRole('button', { name: /^ابدأ/ }).click();
  const paper = (await (await opened).json()) as Paper;
  expect(paper.remaining_seconds).toBeNull();
  await expect(page).toHaveURL(new RegExp(`/exams/attempt/${paper.id}`));
  await expect(page.locator('header').getByText('من غير وقت')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveCount(0);
  const key = await answerKey(...paper.questions.map((q) => q.id));
  const saved = page.waitForResponse((r) => r.url().endsWith('/answers') && r.ok());
  await answerInPage(page, paper.questions[0]!, key[paper.questions[0]!.id]!);
  await saved;
  await page.getByRole('button', { name: 'اخرج' }).first().click();
  await expect(row).toContainText('مفتوح، ومستنيك');
  await row.getByRole('button', { name: /^كمّل/ }).click();
  await page.getByRole('button', { name: 'كل الأسئلة' }).click();
  await expect(dialog.getByRole('button', { name: /متجاوب/ })).toHaveCount(1);
  await dialog.getByRole('button', { name: 'سلّم الامتحان' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'سلّم الامتحان' }).click();
  await expect(page.getByText('١ من ٥').first()).toBeVisible();
  await expect(page.getByText('استخدمت')).toHaveCount(0);
});

test('while a paper is open its questions are nowhere else, and practice says why', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/databases');
  const exam = await learner.post<{ id: string }>('/exams', { subject_id: subject.id, minutes: null, count: 60 });
  const paper = await learner.post<Paper>(`/exams/${exam.id}/attempts`);
  const { page } = learner;
  await page.goto(`/practice?subject=${subject.id}`);
  await expect(page.getByRole('heading', { name: /في امتحان مفتوح/ })).toBeVisible();
  await page.getByRole('link', { name: 'افتح الامتحانات' }).click();
  await expect(page.getByRole('list', { name: 'امتحانات التدريب' })).toContainText('مفتوح، ومستنيك');
  await learner.post(`/exam-attempts/${paper.id}/submit`);
  await page.goto(`/practice?subject=${subject.id}`);
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
});

test('the clock is the server’s: another time on the device changes nothing, and the end hands in what was saved', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/databases');
  const exam = await learner.post<{ id: string }>('/exams', { subject_id: subject.id, minutes: 20, count: 5 });
  const paper = await learner.post<Paper>(`/exams/${exam.id}/attempts`);
  const { page } = learner;
  // Somebody sets the clock of the computer back by a day.
  await page.addInitScript(() => { const now = Date.now; Date.now = () => now() - 86_400_000; });
  await page.goto(`/exams/attempt/${paper.id}`);
  await expect(page.getByRole('timer')).toHaveText(/^(١٩|٢٠):/);
  await page.context().setOffline(true);
  const first = paper.questions[0]!;
  await answerInPage(page, first, (await answerKey(first.id))[first.id]!);
  await expect(page.getByText('آخر إجابة ما اتحفظتش', { exact: false })).toBeVisible();
  // The page is closed before the network returns. What was written is still on the device, and goes when it can.
  await page.goto('about:blank');
  await page.context().setOffline(false);
  await page.goto(`/exams/attempt/${paper.id}`);
  await expect.poll(async () => Object.keys((await learner.get<Paper>(`/exam-attempts/${paper.id}`)).answers).length, { timeout: 15_000 }).toBe(1);
});
