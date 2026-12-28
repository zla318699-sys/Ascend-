/** Study: where someone is, what stands before it, and three ways to work. Two presses to a lesson for someone new, one for someone who comes back. */
import { expect } from '@playwright/test';
import { Person, withDueCards } from './helpers';
import { test } from './pages';

interface Sitting { id: string; version: number; step: string }

test('whoever comes back is one press from where they stopped', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`);
  const s = await learner.post<Sitting>(`/lessons/${lesson!.id}/sessions`);
  const at = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: `one-${s.id}`, version: s.version, kind: 'ready' });
  await page.goto('/study');
  const main = page.locator('main');
  await expect(main.getByRole('heading', { name: lesson!.title })).toBeVisible();
  await main.getByRole('button', { name: `كمّل الدرس: ${lesson!.title}` }).click();
  await expect(page).toHaveURL(`/study/session/${s.id}`);
  // The same step of the same sitting: opening it moved nothing.
  expect(await learner.get<Sitting>(`/study-sessions/${s.id}`)).toMatchObject({ version: at.version, step: at.step });
});

test('the lesson that was opened last is the one from the first moment, however late that is known', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [first, second] = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`);
  for (const lesson of [first!, second!]) await learner.post(`/lessons/${lesson.id}/sessions`);
  let go!: () => void;
  const gate = new Promise<void>((done) => { go = done; });
  await page.route('**/api/v1/home*', async (route) => { await gate; await route.continue().catch(() => undefined); });
  const lessons = page.waitForResponse((r) => r.url().endsWith(`/subjects/${subject.id}/lessons`));
  await page.goto('/study');
  await lessons;
  const buttons = page.locator('main').getByRole('button', { name: /^كمّل الدرس/ });
  await page.waitForTimeout(400);
  const early = await buttons.evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));
  go();
  await expect(buttons.first()).toHaveAccessibleName(`كمّل الدرس: ${second!.title}`);
  // Nothing at all, or the right one. Another lesson would change under the hand that reaches for it.
  expect(early.filter((label) => label !== `كمّل الدرس: ${second!.title}`).slice(0, 1)).toEqual([]);
});

test('what waits is said before the lesson, with its reason, and it closes nothing', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await withDueCards(learner, 'switching');
  const { due } = await learner.get<{ due: number }>('/reviews/queue');
  expect(due).toBeGreaterThan(1);
  await page.goto('/study');
  const main = page.locator('main');
  // The first way is the one that cannot wait. The lesson stays open to whoever wants it first.
  const ways = main.getByRole('list', { name: 'شغل تاني دلوقتي' }).getByRole('link');
  await expect(ways.first()).toHaveAttribute('href', '/review');
  await expect(ways.first()).toContainText(/معادهم جه|معادها جه/);
  await expect(main.getByRole('button', { name: /^(ابدأ|كمّل) الدرس: / })).toBeEnabled();
  for (const to of ['/practice', '/mistakes']) await expect(main.locator(`a[href="${to}"]`)).toHaveCount(1);
  // An experiment that belongs to what is being studied, not any one.
  await expect(main.locator('a[href^="/studio/"]')).toHaveCount(1);
});

test('a lesson says what it is built on, and where that is taught', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const lessons = await learner.get<{ id: string; title: string; needs: { title: string; lesson_id: string }[] }[]>(`/subjects/${subject.id}/lessons`);
  const later = lessons.find((l) => l.needs.length > 0)!;
  await learner.post(`/lessons/${later.id}/sessions`);
  await page.goto('/study');
  await expect(page.locator('main').getByText(`مبني على «${later.needs[0]!.title}»`)).toBeVisible();
});

test('someone new reaches a lesson in two presses', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/study');
  await page.getByRole('button', { name: 'ضيفها: Switching' }).click();
  await page.getByRole('button', { name: /^ابدأ الدرس: / }).click();
  await expect(page).toHaveURL(/study\/session/);
});

test('the subjects are one list that can be searched in either language, and says when nothing is found', async ({ people }) => {
  const { page } = people.learner;
  await page.goto('/study');
  const shelf = page.getByRole('list', { name: 'موادك' });
  await expect(shelf.getByRole('listitem')).toHaveCount(2);
  await page.getByLabel('دوّر في موادك').fill('computer');
  await expect(shelf.getByRole('listitem')).toHaveCount(1);
  await expect(shelf).toContainText('Computer Services');
  await page.getByLabel('دوّر في موادك').fill('كيميا');
  await expect(shelf.getByRole('listitem')).toHaveCount(0);
  await expect(page.locator('main').getByText('مفيش مادة أو درس بالاسم ده')).toBeVisible();
});
