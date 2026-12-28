/** The lessons of a subject as a way to go: what is next, what it stands on, where it comes from, and where someone stopped. */
import { expect, test, type Page } from '@playwright/test';
import { answerKey, Person } from './helpers';
import { squeezed } from './squeezed';

interface Lesson { id: string; title: string; concepts: string[]; states: string[]; status: string }
interface Sitting { id: string; version: number; step: string; question: { id: string } | null }
test.use({ actionTimeout: 10_000 });
const stop = (page: Page, title: string) => page.locator('main ol > li').filter({ has: page.getByRole('heading', { name: title, exact: true }) });

/** Goes on in an open session to its end, always right. */
async function finish(learner: Person, session: string) {
  let s = await learner.get<Sitting>(`/study-sessions/${session}`);
  for (let i = 0; s.step !== 'summary' && i < 80; i += 1) {
    const kind = s.step === 'recall' ? 'answer' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
    const answer = kind === 'answer' ? { answer: (await answerKey(s.question!.id))[s.question!.id], confidence: 3, response_ms: 5000 } : {};
    s = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: `p-${s.id}-${i}`.slice(-60), version: s.version, kind, ...answer });
  }
}

test('a lesson can begin at a part someone chooses, says where it goes on, and is finished when all of it is', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const read = () => learner.get<Lesson[]>(`/subjects/${subject.id}/lessons`);
  const [first, second] = await read();
  const { page } = learner;
  await page.goto(`/library/${subject.id}/lessons`);
  const row = stop(page, first!.title);
  await expect(row).toContainText('عليه الدور');
  await expect(row).toContainText('تمهيدي من ASCEND');
  await expect(page.locator('main')).not.toContainText('من ملفك');
  await row.getByText('أجزاء الدرس').click();
  const parts = row.getByRole('list', { name: 'أجزاء الدرس' }).locator('li');
  await expect(parts).toHaveCount(first!.concepts.length);
  await parts.nth(1).getByRole('button', { name: /ابدأ من هنا/ }).click();
  await expect(page).toHaveURL(/\/study\/session\//);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(first!.concepts[1]!);
  const session = page.url().split('/').at(-1)!;
  await page.goto(`/library/${subject.id}/lessons`);
  await expect(row).toContainText(`هتكمّل من «${first!.concepts[1]!}»`);
  await finish(learner, session);
  await page.reload();
  // The end of the lesson was reached, and its first part was not: it goes on from there.
  await expect(row).toContainText(`هتكمّل من «${first!.concepts[0]!}»`);
  expect((await read())[0]!.status).toBe('active');
  await expect(stop(page, second!.title)).not.toContainText('عليه الدور');
  await row.getByRole('button', { name: /^كمّل/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(first!.concepts[0]!);
  await finish(learner, page.url().split('/').at(-1)!);
  await page.goto(`/library/${subject.id}/lessons`);
  await expect(row).toContainText('خلص');
  await expect(stop(page, second!.title)).toContainText('عليه الدور');
});

test('a lesson made from a file names its pages and opens them, and a change of its words can be taken back', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات ٢' });
  await learner.upload(subject.id, 'guide.pdf', 'study_guide', 'ملزمة السويتش');
  const { page } = learner;
  await page.goto(`/library/${subject.id}/lessons`);
  const row = page.locator('main ol > li').first();
  await expect(row).not.toContainText('تمهيدي من ASCEND');
  await row.getByRole('button', { name: /من ملفك «ملزمة السويتش»/ }).click();
  await expect(page.getByRole('dialog')).toContainText('ملزمة السويتش');
  await expect(page.getByRole('dialog').locator('canvas')).toBeVisible();
  await page.keyboard.press('Escape');
  await row.getByRole('button', { name: /عدّل الشرح/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('summary').first().click();
  const field = dialog.getByLabel('التوضيح', { exact: true }).first();
  const before = await field.inputValue();
  await field.fill('شرحي أنا للجزء ده.');
  await dialog.getByRole('button', { name: 'احفظ' }).first().click();
  await expect(dialog.getByText('متعدّل').first()).toBeVisible();
  await dialog.getByRole('button', { name: 'رجّع الأصل' }).first().click();
  await expect(field).toHaveValue(before);
  await expect(dialog.getByText('متعدّل')).toHaveCount(0);
});

test('the longest names are whole at 320 px and with letters twice as large', async ({ browser, baseURL }) => {
  test.skip(test.info().project.name !== 'phone', 'the narrow window is the hard one');
  const learner = await Person.create(browser, baseURL!, { still: true });
  const long = 'بروتوكول شجرة الامتداد Spanning Tree Protocol واختيار الجسر الجذر Root Bridge وأدوار المنافذ وحالاتها في شبكة فيها حلقات وتلات سويتشات متوصلين ببعض';
  const subject = await learner.post<{ id: string }>('/subjects', { title: long.slice(0, 118) });
  await learner.upload(subject.id, 'guide.pdf', 'study_guide', long);
  for (const l of await learner.get<Lesson[]>(`/subjects/${subject.id}/lessons`)) await learner.patch(`/lessons/${l.id}`, { title: long });
  const { page } = learner;
  for (const path of [`/library/${subject.id}/lessons`, `/library/${subject.id}`, '/library', '/library?view=files', '/study']) {
    await page.goto(path);
    await expect(page.locator('main li').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(await squeezed(page), path).toEqual([]);
    const cut = await page.locator('main :is(h1, h2, h3)').evaluateAll((all) => all.filter((h) => h.scrollHeight > h.clientHeight + 3 && getComputedStyle(h).overflowY !== 'visible').map((h) => h.textContent));
    expect(cut, path).toEqual([]);
  }
});
