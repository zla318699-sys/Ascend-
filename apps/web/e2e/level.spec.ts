/** Where someone stands: what is learned, what comes next and why, and what every number rests on. */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { answerKey, Person } from './helpers';

test.use({ actionTimeout: 10_000 });
interface Leaf { concept_id: string; title: string; level: 'new' | 'weak' | 'growing' | 'mastered'; answers: number; mastery: number }
interface Insights { leaves: Leaf[]; estimate: { low: number; high: number } | null; forgetting: { in_days: number; recall: number }[]; next: { kind: string } | null; calendar: { day: string; minutes: number }[] }
interface Question { id: string; kind: string; options: { id: string }[] }
const arabic = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);

/** Answers every question of a subject that practice asks, some right and some wrong, and says what the server thinks of it. */
async function answered(browser: Browser, baseURL: string, count: number, right: (n: number) => boolean) {
  const learner = await Person.create(browser, baseURL, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const recent: string[] = [];
  for (let n = 0; n < count; n += 1) {
    const { question } = await learner.post<{ question: Question | null }>('/practice/next', { subject_id: subject.id, recent });
    if (!question) break;
    recent.push(question.id);
    const key = (await answerKey(question.id))[question.id];
    await learner.post('/practice/answers', { question_id: question.id, client_id: `level-${n}-${question.id}`.slice(0, 60), answer: right(n) ? key : question.kind === 'boolean' ? { value: !key!.value } : { text: 'كلام تاني خالص' }, confidence: 2 });
  }
  const read = () => learner.get<Insights>(`/insights?subject_id=${subject.id}`);
  return { learner, subject, read };
}
const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
/** On a phone a part of the record is one line with its fact, and opens when it is asked for. */
const part = async (page: Page, name: string) => {
  const shut = region(page, name).getByRole('button', { name: new RegExp(`^${name.replace('؟', '.')}`), expanded: false });
  await region(page, name).scrollIntoViewIfNeeded();
  if (await shut.count()) await shut.click();
  return region(page, name);
};

test('the first window says what is learned, what is next and why, and how much an estimate is worth', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner, read } = await answered(browser, baseURL!, 5, (n) => n % 2 === 0);
  const { page } = learner;
  await page.goto('/insights');
  const facts = await read();
  const stands = region(page, 'وصلت لفين');
  const seen = facts.leaves.filter((l) => l.answers > 0).length;
  await expect(stands).toContainText(`شفت ${arabic(seen)} من ${arabic(facts.leaves.length)} مفهوم`);
  for (const [level, word] of [['mastered', 'متقن'], ['growing', 'بيتحسّن'], ['weak', 'محتاج شرح'], ['new', 'لسه']] as const) {
    const many = facts.leaves.filter((l) => l.level === level).length;
    await expect(stands.getByRole('button', { name: new RegExp(`${word}.*${many ? arabic(many) : 'ولا واحد'}`) })).toBeVisible();
  }
  const next = region(page, 'الخطوة الجاية');
  expect(facts.next).not.toBeNull();
  await expect(next.getByRole('link').or(next.getByRole('button')).first()).toBeInViewport();
  const estimate = region(page, 'لو دخلت الامتحان النهارده');
  await expect(estimate).toContainText('لسه محتاج بيانات');
  expect(await estimate.innerText()).not.toMatch(/[%٪]/);
  await expect(estimate.getByRole('heading')).toBeInViewport();
});

test('from the subject to a lesson, an idea, its answers, and the step that mends it', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner, subject, read } = await answered(browser, baseURL!, 9, (n) => n > 6);
  const { page } = learner;
  await page.goto('/insights');
  const weak = (await read()).leaves.filter((l) => l.level === 'weak').sort((a, b) => a.mastery - b.mastery);
  await region(page, 'وصلت لفين').getByRole('button', { name: /محتاج شرح/ }).click();
  const list = page.getByRole('list', { name: 'محتاج شرح' });
  await expect(list.locator('> li')).toHaveCount(weak.length);
  // By key: the weakest comes first, Enter opens it, and its action is about that idea and no other.
  const first = list.getByRole('button', { name: new RegExp(weak[0]!.title.replace(/[()]/g, '.')) }).first();
  await first.focus();
  await page.keyboard.press('Enter');
  const evidence = list.getByRole('group', { name: weak[0]!.title });
  await expect(evidence).toContainText(new RegExp(`إتقانك ${arabic(Math.round(weak[0]!.mastery * 100))}`));
  await expect(evidence.getByRole('list', { name: 'آخر الإجابات' }).getByRole('listitem')).toHaveCount(Math.min(5, weak[0]!.answers));
  await expect(evidence.getByRole('link', { name: 'اتدرّب عليه' })).toHaveAttribute('href', `/practice?subject=${subject.id}&concepts=${weak[0]!.concept_id}`);
  // All of them again, by lesson.
  await page.getByRole('button', { name: /^الكل/ }).click();
  const lessons = page.getByRole('list', { name: 'المادة درس درس' });
  await lessons.getByRole('button').first().click();
  await expect(lessons.getByRole('list').first().getByRole('listitem').first()).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(lessons.getByRole('button', { name: /ابدأ من الجزء/ }).or(lessons.getByRole('link', { name: 'اتدرّب عليه' })).first()).toBeVisible();
});

test('time runs the way the page is read, and a chart says what its table says', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner, read } = await answered(browser, baseURL!, 9, () => true);
  const { page } = learner;
  const facts = await read();
  const at = (days: number) => Math.round(facts.forgetting.find((p) => p.in_days === days)!.recall * 100);
  await page.goto('/insights');
  const chart = await part(page, 'لو ما راجعتش');
  for (const days of [0, 7, 14]) await expect(chart.getByTestId('goes')).toContainText(`${arabic(at(days))}٪`);
  const spots = async () => chart.locator('svg [data-days]').evaluateAll((all) => all.map((g) => [Number((g as SVGElement).dataset.days), g.getBoundingClientRect().x, g.textContent] as const));
  await expect.poll(async () => (await spots()).length).toBe(3);
  const right = await spots();
  expect(right.map(([d]) => d)).toEqual([0, 7, 14]);
  // Arabic: today is on the right, and two weeks from now on the left.
  expect(right[0]![1]).toBeGreaterThan(right[1]![1]);
  expect(right[1]![1]).toBeGreaterThan(right[2]![1]);
  await chart.getByText('كجدول').click();
  const rows = await chart.getByRole('row').allInnerTexts();
  for (const [days, , said] of right) expect(rows.some((r) => r.startsWith(arabic(days)) && r.includes(String(said)))).toBe(true);
  await learner.patch('/me/preferences', { locale: 'en' });
  await page.evaluate(() => { const kept = JSON.parse(localStorage.getItem('ascend.look.v1') ?? '{}') as object; localStorage.setItem('ascend.look.v1', JSON.stringify({ ...kept, locale: 'en' })); });
  await page.goto('/insights');
  const other = await part(page, 'If you did not review');
  await expect.poll(async () => other.locator('svg [data-days]').count()).toBe(3);
  const left = await other.locator('svg [data-days]').evaluateAll((all) => all.map((g) => g.getBoundingClientRect().x));
  expect(left[0]!).toBeLessThan(left[2]!);
});

test('a day of the calendar says its name and its minutes, by finger and by key', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner } = await answered(browser, baseURL!, 3, () => true);
  const { page } = learner;
  await page.goto('/insights');
  await part(page, 'أيام المذاكرة');
  const calendar = page.getByRole('slider', { name: 'أيام المذاكرة' });
  await calendar.focus();
  await page.keyboard.press('End');
  const today = await calendar.getAttribute('aria-valuetext');
  expect(today).toMatch(/النهارده|ديسمبر|يناير|\d|[٠-٩]/);
  await page.keyboard.press('ArrowUp');
  const before = await calendar.getAttribute('aria-valuetext');
  expect(before).not.toBe(today);
  // What is read out is also written on the page, and stays there.
  await expect(page.getByTestId('day-said')).toHaveText(before!);
  await calendar.locator('[data-i="3"]').click();
  await expect(calendar).toHaveAttribute('aria-valuenow', '3');
  await page.mouse.move(2, 2);
  await expect(page.getByTestId('day-said')).toHaveText((await calendar.getAttribute('aria-valuetext'))!);
  await expect(region(page, 'أيام المذاكرة')).toContainText('٦٠ دقيقة وأكتر');
});

test('one review is not a hundred per cent, and an empty paper is not a nought', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { learner, subject } = await answered(browser, baseURL!, 3, () => true);
  const exam = await learner.post<{ id: string }>('/exams', { subject_id: subject.id, minutes: null, count: 5, title: 'تجربة' });
  const paper = await learner.post<{ id: string }>(`/exams/${exam.id}/attempts`);
  await learner.post(`/exam-attempts/${paper.id}/submit`);
  const { page } = learner;
  await page.goto('/insights');
  await expect(await part(page, 'نتايج الامتحانات')).toContainText('اتسلّم فاضي');
  await expect(region(page, 'نتايج الامتحانات')).not.toContainText(/[%٪]/);
  await expect(page.getByText(/بتفتكر .*٪ من اللي بتراجعه/)).toHaveCount(0);
});
