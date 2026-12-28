/**
 * Today: one step with its reason, and what waits, before anyone scrolls. The same page for the first day, a full one and
 * a day without a network. The house style shows it as an open book, the other eight as tiles: what holds for one holds for both.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { dayIn, Person, serviceWorkerReady, withDueCards } from './helpers';
import { test } from './pages';

const SMALL = { width: 390, height: 844 };
/** All of it is in the window, and above the bar that floats there. */
async function inFirstWindow(page: Page, what: Record<string, Locator>) {
  const bar = await page.getByRole('navigation', { name: 'التنقل الأساسي' }).filter({ visible: true }).boundingBox();
  const wide = page.viewportSize()!.width > 1000;
  const low: string[] = [];
  for (const [name, it] of Object.entries(what)) {
    await expect(it, name).toBeVisible();
    const box = (await it.boundingBox())!;
    if (box.y < 0 || box.y + box.height > (wide ? page.viewportSize()!.height : bar!.y)) low.push(`${name} ends at ${Math.round(box.y + box.height)}`);
  }
  expect(low).toEqual([]);
}
const step = (page: Page) => page.locator('.stage, .sun-top');
const strip = (page: Page) => page.getByRole('list', { name: 'اللي مستنيك النهارده' }).getByRole('link');

for (const [arrangement, style] of [['as a book', 'botanical'], ['in tiles', 'bento']] as const) test(`a full day, ${arrangement}: the step, why, one button, the cards, the exam and the time are in the first window`, async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await withDueCards(learner, 'switching');
  const [subject] = await learner.get<{ id: string }[]>('/subjects');
  const lessons = await learner.get<{ id: string; status: string }[]>(`/subjects/${subject!.id}/lessons`);
  await learner.post(`/lessons/${lessons.find((l) => l.status === 'new')!.id}/sessions`);
  await learner.post('/milestones', { subject_id: subject!.id, title: 'امتحان الشبكات', day: dayIn(8) });
  await learner.post('/plan/rebuild');
  await learner.patch('/me/preferences', { style });
  const home = await learner.get<{ due: number; continue_lesson: { title: string }; next_exam: { days_left: number }; free_minutes: number }>('/home');
  if (test.info().project.name === 'phone') await page.setViewportSize(SMALL);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-style', style);
  await expect(page.locator(style === 'botanical' ? '.sun-book' : '.home-bento')).toBeVisible();
  const cells = strip(page);
  await expect(cells).toHaveCount(3);
  await inFirstWindow(page, {
    'the step': step(page).getByRole('heading', { name: home.continue_lesson.title }), 'why': step(page).getByText('ومكانك محفوظ'),
    'its button': step(page).getByRole('button', { name: 'كمّل الدرس' }), 'the cards': cells.nth(0), 'the exam': cells.nth(1), 'the time': cells.nth(2),
  });
  await expect(cells.nth(0)).toContainText(home.due.toLocaleString('ar-EG'));
  await expect(cells.nth(1)).toContainText(home.next_exam.days_left.toLocaleString('ar-EG'));
  // One loud button on the whole page: whoever looks does not have to choose between three.
  expect(await page.locator('main .control').evaluateAll((all) => all.filter((e) => e.checkVisibility()).map((e) => e.textContent))).toEqual(['كمّل الدرس']);
  // The scene of the plant is not fetched for someone who has not asked for it.
  await page.waitForTimeout(3500);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /scene|three|\.glb/.test(n)))).toEqual([]);
});

test('the first day says where to begin, and invents no number', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  if (test.info().project.name === 'phone') await page.setViewportSize(SMALL);
  await page.goto('/');
  await inFirstWindow(page, { 'the step': step(page).getByRole('heading', { level: 2 }), 'its button': step(page).locator('.control') });
  await expect(strip(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^ضيفها: / }).first()).toBeVisible();
  // Nothing was studied, so there is no share of anything.
  await expect(page.locator('main')).not.toContainText(/٪|%/);
});

test('a week in which nothing was studied yet says so in words, with its goal', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  await learner.post(`/lessons/${lesson!.id}/sessions`);
  for (const path of ['/', '/plan']) {
    await page.goto(path);
    const goal = page.locator('section').filter({ has: page.getByRole('heading', { name: 'هدف الأسبوع' }) }).last();
    await expect(goal, path).toContainText('لسه ما بدأتش الأسبوع ده');
    // An Arabic nought alone is a dot, and a share of nothing says nothing.
    expect((await goal.locator('p').allInnerTexts()).join(' '), path).not.toMatch(/(^| )٠( |٪)/);
  }
});

test('without a network Today is as it was last seen, and says that there is none', async ({ people }) => {
  const { page } = people.learner;
  await page.goto('/');
  await serviceWorkerReady(page);
  const title = await step(page).getByRole('heading', { level: 2 }).textContent();
  await page.context().setOffline(true);
  await page.reload();
  await expect(step(page).getByRole('heading', { level: 2 })).toHaveText(title!);
  await expect(strip(page)).toHaveCount(3);
  await expect(page.getByText('مفيش نت دلوقتي')).toBeVisible();
  await page.context().setOffline(false);
});
