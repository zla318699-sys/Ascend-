/** The tutor quotes what is written, admits what is not, and does not hand out an open question. */
import { expect, test } from '@playwright/test';
import { Person } from './helpers';

test('an answer is quoted with its source, and an unknown question gets an honest no', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  await page.goto('/ask');
  const box = page.getByLabel('اسأل عن أي حاجة في موادك');
  await box.fill('يعني إيه جدول MAC؟');
  await box.press('Enter');
  await expect(page.getByText('ده اللي مكتوب عندك:')).toBeVisible();
  await expect(page.getByRole('log').locator('blockquote').first()).toContainText('MAC');
  await expect(page).toHaveURL(/ask\/[0-9a-f-]{36}/);
  // How it got there, in steps that did happen.
  // In a low window it opens behind the box that floats above the page, so it is brought into view.
  const window = page.viewportSize()!;
  await page.setViewportSize({ width: window.width, height: 560 });
  await page.getByText('إزاي وصلت لها').click();
  for (const step of ['دوّرت في كل المواد', /^لقيت .*مقطع/, 'نقلت الكلام زي ما هو مكتوب، من غير ما أزوّد عليه']) await expect(page.getByRole('log').getByRole('listitem').filter({ hasText: step }).first()).toBeVisible();
  const last = page.getByRole('log').getByRole('listitem').filter({ hasText: 'نقلت الكلام زي ما هو مكتوب' });
  await expect.poll(async () => { const step = (await last.boundingBox())!; const writing = (await box.boundingBox())!; return step.y + step.height <= writing.y; }).toBe(true);
  await page.setViewportSize(window);
  await box.fill('مين كسب كاس العالم سنة ١٩٩٠؟');
  await page.getByRole('button', { name: 'اسأل', exact: true }).click();
  await expect(page.getByText('مش لاقي إجابة في ملفاتك', { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('log').locator('article')).toHaveCount(2);
});

test('while a question is open, the tutor gives only the first thread', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string; concepts: { title: string }[] }[]>(`/subjects/${subject.id}/lessons`);
  const s = await learner.post<{ id: string; version: number }>(`/lessons/${lesson!.id}/sessions`);
  await learner.post(`/study-sessions/${s.id}/actions`, { client_id: `ready-${s.id}`, version: s.version, kind: 'ready' });
  const { page } = learner;
  await page.goto('/ask');
  const box = page.getByLabel('اسأل عن أي حاجة في موادك');
  await box.fill('يعني إيه السويتش؟');
  await box.press('Enter');
  await expect(page.getByText('عندك سؤال مفتوح عن ده', { exact: false })).toBeVisible();
  await expect(page.getByRole('log').locator('blockquote')).toHaveCount(0);
});

test('talks are a list to find things in: the same question stands once, and a word narrows it', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  for (const body of ['يعني إيه الهَب؟', 'يعني إيه جدول MAC؟', 'يعني إيه جدول MAC؟', 'يعني إيه جدول MAC؟']) {
    const talk = await learner.post<{ id: string }>('/tutor/conversations', { subject_id: subject.id });
    await learner.post(`/tutor/conversations/${talk.id}/messages`, { body });
  }
  await page.goto('/ask');
  if (test.info().project.name === 'phone') await page.getByRole('button', { name: 'محادثاتك' }).click();
  const talks = page.getByRole('list', { name: 'محادثاتك' });
  await expect(talks.getByRole('link')).toHaveCount(2);
  await expect(talks.getByRole('link').first()).toContainText('جدول MAC');
  await talks.getByRole('button', { name: 'ورّيني ٢ زيها' }).click();
  await expect(talks.getByRole('link')).toHaveCount(4);
  await page.getByLabel('دوّر في محادثاتك').fill('هب');
  await expect(talks.getByRole('link')).toHaveCount(1);
  await page.getByLabel('دوّر في محادثاتك').fill('كيميا');
  await expect(page.getByText('مفيش محادثة فيها الكلام ده')).toBeVisible();
});

test('while an exam is open the tutor says so before anyone asks, and leads back to the paper', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const exam = await learner.post<{ id: string }>('/exams', { subject_id: subject.id, minutes: null, count: 4 });
  const paper = await learner.post<{ id: string }>(`/exams/${exam.id}/attempts`);
  await page.goto('/ask');
  await expect(page.getByText('عندك امتحان شغّال. هجاوبك أول ما تسلّم.')).toBeVisible();
  // Nothing is offered that would be refused.
  await expect(page.getByRole('button', { name: /^يعني إيه/ })).toHaveCount(0);
  await expect(page.getByLabel('اسأل عن أي حاجة في موادك')).toBeDisabled();
  await page.getByRole('link', { name: 'كمّل الامتحان' }).click();
  await expect(page).toHaveURL(new RegExp(`/exams/attempt/${paper.id}`));
  await learner.post(`/exam-attempts/${paper.id}/submit`);
  await page.goto('/ask');
  await expect(page.getByRole('button', { name: /^يعني إيه/ }).first()).toBeVisible();
  await expect(page.getByLabel('اسأل عن أي حاجة في موادك')).toBeEnabled();
});
