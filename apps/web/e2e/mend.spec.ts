/** The mistake notebook: why, with its facts; two ideas side by side; and a way to put it right that is not the old question. */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { answerInPage, answerKey, Person } from './helpers';

test.use({ actionTimeout: 10_000 });
interface Question { id: string; kind: string; stem: string; options: { id: string; text: string }[] }
interface Book { open: number; healing: number; fixed: number; items: { concept: { id: string; title: string }; state: string; why: { kind: string; concept: { title: string } | null } }[] }

/** Somebody who mixes two ideas up, twice, and leaves another question empty. */
async function mixedUp(browser: Browser, baseURL: string) {
  const learner = await Person.create(browser, baseURL, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const recent: string[] = [];
  let choice: Question | null = null, blank = false;
  const send = (question: Question, answer: object, n: number) => learner.post<{ feedback: { confused_with: { title: string } | null } }>('/practice/answers', { question_id: question.id, client_id: `mend-${n}-${question.id}`.slice(0, 60), answer, confidence: 2, response_ms: 9000 });
  for (let n = 0; n < 40 && !(choice && blank); n += 1) {
    const { question } = await learner.post<{ question: Question | null }>('/practice/next', { subject_id: subject.id, recent });
    if (!question) break;
    recent.push(question.id);
    if (!choice && question.kind === 'choice') {
      const right = (await answerKey(question.id))[question.id]!.option;
      const wrong = question.options.find((o) => o.id !== right)!;
      const first = await send(question, { option: wrong.id }, 100 + n);
      if (first.feedback.confused_with) { await send(question, { option: wrong.id }, 200 + n); choice = question; }
    } else if (!blank && question.kind !== 'choice') { await send(question, { text: '' }, 300 + n); blank = true; }
  }
  expect(choice, 'a question whose wrong option is another idea').not.toBeNull();
  return { learner, subject, choice: choice!, book: () => learner.get<Book>('/mistakes') };
}
const row = (page: Page, title: string) => page.getByRole('list', { name: 'الأفكار' }).getByRole('listitem').filter({ has: page.getByRole('button', { name: new RegExp(title) }) });

test('a mistake says why with its facts, and the old solution comes only when it is asked for', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner, choice, book } = await mixedUp(browser, baseURL!);
  const { page } = learner;
  const sent: string[] = [];
  page.on('response', async (r) => { if (/\/api\/v1\/mistakes/.test(r.url())) sent.push(await r.text().catch(() => '')); });
  await page.goto('/mistakes');
  const mixed = (await book()).items.find((x) => x.why.kind === 'mix_up')!;
  const item = row(page, mixed.concept.title);
  await expect(item).toContainText(`اتلخبطت مع «${mixed.why.concept!.title}» مرتين`);
  expect(sent.join('')).not.toContain('"solution"');
  await item.getByRole('button', { name: new RegExp(mixed.concept.title) }).first().click();
  // Side by side, each with where it comes from.
  const table = item.getByRole('table');
  await expect(table.getByRole('columnheader')).toHaveCount(2);
  await expect(table).toContainText(mixed.why.concept!.title);
  await expect(table.getByRole('row', { name: /المصدر/ })).toBeVisible();
  // The old question and its solution are a thing apart, and it says that mending asks something else.
  await expect(item.getByText(choice.stem)).toHaveCount(0);
  await item.getByRole('button', { name: 'شوف السؤال القديم وحله' }).click();
  await expect(item.getByText(choice.stem)).toBeVisible();
  await expect(item).toContainText('الإصلاح بيسألك أسئلة غيره');
  await expect(item.getByRole('list', { name: 'من الغلط للصح' }).getByRole('listitem')).toHaveCount(2);
});

test('a short reminder, then two other questions put it right', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner, choice, book } = await mixedUp(browser, baseURL!);
  const { page } = learner;
  await page.goto('/mistakes');
  const mixed = (await book()).items.find((x) => x.why.kind === 'mix_up')!;
  const before = await book();
  await row(page, mixed.concept.title).getByRole('button', { name: new RegExp(mixed.concept.title) }).first().click();
  await row(page, mixed.concept.title).getByRole('link', { name: 'صلّحها: تذكير وسؤالين' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(mixed.concept.title);
  await expect(page.getByText(choice.stem)).toHaveCount(0);
  const asked: string[] = [];
  for (let i = 0; i < 2; i += 1) {
    const next = page.waitForResponse((r) => r.url().endsWith('/practice/next') && r.ok());
    await page.getByRole('button', { name: i === 0 ? 'جاهز للأسئلة' : 'السؤال اللي بعده' }).click();
    const { question } = (await (await next).json()) as { question: Question };
    expect([choice.id, ...asked]).not.toContain(question.id);
    asked.push(question.id);
    await answerInPage(page, question as Parameters<typeof answerInPage>[1], (await answerKey(question.id))[question.id]!);
    await page.getByRole('button', { name: 'سجّل إجابتك' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/صح|تمام/);
  }
  await page.getByRole('button', { name: 'شوف النتيجة' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('اتصلّحت');
  await page.getByRole('link', { name: 'شوف دفتر الأخطاء' }).click();
  // The counts of the filters are those of the list, without a reload.
  const after = await book();
  expect([after.open, after.fixed]).toEqual([before.open - 1, before.fixed + 1]);
  const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
  for (const [name, count] of [['مفتوحة', after.open], ['اتصلّحت', after.fixed]] as const) {
    await page.getByRole('button', { name: `${name} ${digits(count)}` }).click();
    await expect(page.getByRole('list', { name: 'الأفكار' }).locator('> li')).toHaveCount(count);
  }
});

test('on a phone the first idea and what to do about it are in the first window', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner } = await mixedUp(browser, baseURL!);
  const { page } = learner;
  await page.goto('/mistakes');
  await expect(page.getByRole('list', { name: 'الأفكار' }).getByRole('listitem').first()).toBeInViewport({ ratio: 0.9 });
  await expect(page.getByRole('link', { name: 'ابدأ جلسة علاج' })).toBeInViewport();
});

test('on a wide screen the causes stay beside the ideas while one goes down the list', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'desktop', 'One column has no side');
  test.setTimeout(90_000);
  const { learner } = await mixedUp(browser, baseURL!);
  const { page } = learner;
  // The same idea eight times over: how many ideas somebody mixes up is chance, and a short list has nowhere to go.
  await page.route(/\/api\/v1\/mistakes(\?|$)/, async (route) => {
    const response = await route.fetch();
    const book = (await response.json()) as Book;
    const idea = book.items[0]!;
    await route.fulfill({ response, json: { ...book, items: Array.from({ length: 8 }, (_, n) => ({ ...idea, concept: { ...idea.concept, id: `${idea.concept.id.slice(0, -1)}${n}` } })) } });
  });
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto('/mistakes');
  const causes = page.getByRole('heading', { name: 'شكل الغلط' });
  await expect(page.getByRole('list', { name: 'الأفكار' }).locator('> li')).toHaveCount(8);
  await expect(causes).toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 320));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await expect(causes).toBeInViewport();
});
