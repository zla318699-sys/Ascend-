/** Search and commands: one field, from the keyboard, with or without a connection. */
import { expect, test, type Page } from '@playwright/test';
import { answerKey, Person, serviceWorkerReady } from './helpers';

const field = (page: Page) => page.getByRole('combobox', { name: 'دوّر على مفهوم، درس، ملاحظة، أو صفحة' });

test('a concept is found by part of its name, however it is spelled, and opened', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await learner.post('/starters/databases');
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(field(page)).toBeFocused();
  // Without the hamza, as people type it.
  await field(page).fill('المفتاح الاساسي');
  const first = page.getByRole('option', { name: /المفتاح الأساسي/ }).first();
  await expect(first).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/map\?concept=/);
  await expect(page.getByRole('group', { name: 'المفتاح الأساسي', exact: true })).toBeInViewport();
});

test('it still finds names without a connection, and says what it cannot search', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await learner.post('/starters/switching');
  await page.goto('/');
  await serviceWorkerReady(page);
  await page.keyboard.press('ControlOrMeta+k');
  await field(page).fill('VLAN');
  await expect(page.getByRole('option', { name: /VLAN/ }).first()).toBeVisible();
  await page.context().setOffline(true);
  await page.keyboard.press('Escape');
  await page.keyboard.press('/');
  await field(page).fill('trunk');
  await expect(page.getByRole('option', { name: /trunk/i }).first()).toBeVisible();
  await expect(page.getByText('من غير نت بندوّر في الأسماء والملاحظات بس، مش جوه الملفات.')).toBeVisible();
});

test('it opens again the moment after it was closed', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(field(page)).toBeFocused();
  // On a slow computer the next key comes at once, and Chrome 153 still sends it to the field that has just closed.
  await page.evaluate(() => {
    const first = document.querySelector<HTMLDialogElement>('dialog[open]')!, typed = first.querySelector('input')!;
    first.close();
    typed.dispatchEvent(new KeyboardEvent('keydown', { key: '/', code: 'Slash', bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(300);
  await expect(field(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(field(page)).toHaveCount(0);
});

test('commands act, and the key that opens it can still be typed', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/ask');
  const question = page.getByRole('textbox').first();
  await question.fill('');
  await question.press('/');
  await expect(question).toHaveValue('/');
  await expect(field(page)).toHaveCount(0);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('ControlOrMeta+k');
  await field(page).fill('الداكن');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await expect(field(page)).toHaveCount(0);
});

test('a mistake stays in the notebook until two right answers, on two questions', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  interface Next { question: { id: string } | null }
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  await page.goto('/mistakes');
  await expect(page.getByRole('heading', { name: 'مفيش أخطاء هنا' })).toBeVisible();
  const { question: missed } = await learner.post<Next>('/practice/next', { subject_id: subject.id, focus: 'mixed' });
  await learner.post('/practice/answers', { question_id: missed!.id, client_id: `miss-${missed!.id}`, answer: { text: 'مش عارف' }, confidence: 1, response_ms: 4000 });
  await page.reload();
  const start = page.getByRole('link', { name: 'ابدأ جلسة علاج' }).first();
  await expect(start).toBeVisible();
  const asked: string[] = [];
  for (let i = 0; i < 2; i += 1) {
    const { question } = await learner.post<Next>('/practice/next', { subject_id: subject.id, focus: 'mistakes', recent: asked });
    expect(asked).not.toContain(question!.id);
    asked.push(question!.id);
    await learner.post('/practice/answers', { question_id: question!.id, client_id: `mend-${i}-${question!.id}`, answer: (await answerKey(question!.id))[question!.id], confidence: 3, response_ms: 6000 });
  }
  const book = await learner.get<{ items: { state: string }[] }>('/mistakes');
  expect(book.items.map((x) => x.state)).toEqual(['fixed']);
  await page.reload();
  await expect(page.getByRole('link', { name: 'ابدأ جلسة علاج' })).toHaveCount(0);
});

test('branches of the map open and fold from the keyboard', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  await page.goto(`/library/${subject.id}/map?view=draw`);
  const ideas = page.locator('.react-flow__node');
  await expect(ideas.first()).toBeVisible();
  const all = await ideas.count();
  await page.getByRole('button', { name: 'اطوي الفروع' }).click();
  await expect.poll(() => ideas.count()).toBeLessThan(all);
  const few = await ideas.count();
  const branch = page.getByRole('button', { name: /^افتح فرع/ }).first();
  await expect(branch).toHaveAttribute('aria-expanded', 'false');
  await branch.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => ideas.count()).toBeGreaterThan(few);
  await page.getByRole('button', { name: 'افتح كل الفروع' }).click();
  await expect(ideas).toHaveCount(all);
});
