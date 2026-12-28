/** Exams: the clock is the server's, answers survive a reload, and the key comes only after handing in. */
import { expect, test } from '@playwright/test';
import { answerInPage, answerKey, Person } from './helpers';

interface Paper { id: string; questions: Parameters<typeof answerInPage>[1][]; status: string; result: { ratio: number } | null }

test('an exam keeps answers through a reload and shows the result at the end', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  await page.goto('/exams');
  await page.getByRole('button', { name: 'اعمل امتحان' }).click();
  await page.getByLabel('عدد الأسئلة').selectOption('5');
  await page.getByRole('dialog').getByRole('button', { name: 'اعمل امتحان' }).click();
  await page.getByRole('list', { name: 'امتحانات التدريب' }).getByRole('button', { name: 'ابدأ', exact: true }).click();
  const opened = page.waitForResponse((r) => r.url().endsWith('/attempts') && r.ok());
  await page.getByRole('dialog').getByRole('button', { name: 'ابدأ الوقت' }).click();
  const paper = (await (await opened).json()) as Paper;
  expect(JSON.stringify(paper)).not.toMatch(/"(solution|accept|points)":\s*[[{"]/);
  const key = await answerKey(...paper.questions.map((q) => q.id));

  await expect(page.getByRole('timer')).toBeVisible();
  for (const [i, q] of paper.questions.slice(0, 4).entries()) {
    const saved = page.waitForResponse((r) => r.url().endsWith('/answers') && r.ok());
    if (i === 0) await answerInPage(page, q, q.kind === 'choice' ? { option: q.options.find((o) => o.id !== key[q.id]!.option)!.id } : key[q.id]!);
    else await answerInPage(page, q, key[q.id]!);
    await saved;
    await page.getByRole('button', { name: 'السؤال اللي بعده' }).click();
  }
  await page.reload();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'كل الأسئلة' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: /متجاوب/ })).toHaveCount(4);
  await page.getByRole('dialog').getByRole('button', { name: 'سلّم الامتحان' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'سلّم الامتحان' }).click();
  await expect(page.getByRole('heading', { name: 'راجع الإجابات' })).toBeVisible();
  const closed = await learner.get<Paper>(`/exam-attempts/${paper.id}`);
  expect(closed.status).toBe('submitted');
  expect(closed.result!.ratio).toBeGreaterThan(0.4);
  expect(closed.result!.ratio).toBeLessThan(1);
});

test('an answer written while the connection is down is sent when it returns', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/databases');
  const exam = await learner.post<{ id: string }>('/exams', { subject_id: subject.id, title: 'انقطاع', minutes: 20, count: 5, focus: 'balanced' });
  const paper = await learner.post<Paper>(`/exams/${exam.id}/attempts`);
  const { page } = learner;
  await page.goto(`/exams/attempt/${paper.id}`);
  const first = paper.questions[0]!;
  const key = (await answerKey(first.id))[first.id]!;
  await page.context().setOffline(true);
  await answerInPage(page, first, key);
  await expect(page.getByText('آخر إجابة ما اتحفظتش', { exact: false })).toBeVisible();
  await page.context().setOffline(false);
  await expect.poll(async () => Object.keys((await learner.get<{ answers: Record<string, unknown> }>(`/exam-attempts/${paper.id}`)).answers).length, { timeout: 15_000 }).toBe(1);
});
