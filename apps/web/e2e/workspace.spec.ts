/** The place where a lesson is read: the text, the experiment and the source, and someone to ask beside them. */
import { expect, type Page } from '@playwright/test';
import { Person } from './helpers';
import { test } from './pages';

interface Sitting { id: string; version: number; step: string; track: { title: string }[]; explain: { title: string; contrasts: string[]; visual: { kind: string } | null } | null }

/** A sitting that stands at the first part with a simulation in it. */
async function atAnExperiment(learner: Person) {
  const subject = await learner.post<{ id: string }>('/starters/switching');
  for (const lesson of await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`)) {
    let s = await learner.post<Sitting>(`/lessons/${lesson.id}/sessions`);
    for (let i = 0; i < 60 && s.step !== 'summary'; i += 1) {
      if (s.step === 'explain' && s.explain?.visual?.kind === 'simulation') return s;
      const kind = s.step === 'recall' ? 'answer' : (s as unknown as { can_park: boolean }).can_park ? 'park' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
      s = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: `w-${i}-${s.id}`.slice(0, 60), version: s.version, kind, ...(kind === 'answer' ? { answer: { text: 'مش عارف' }, confidence: 1, response_ms: 3000 } : {}) });
    }
  }
  throw new Error('no part of this introduction has a simulation');
}
const views = (page: Page) => page.getByRole('tablist', { name: 'الدرس قدامك' });

test('the text, and the experiment beside it or one press away, which stays as it was left', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const s = await atAnExperiment(learner);
  const { page } = learner;
  await page.goto(`/study/session/${s.id}`);
  const text = page.getByRole('heading', { level: 1, name: s.explain!.title });
  const player = page.locator('figure[data-player]');
  await expect(text).toBeVisible();
  const wide = test.info().project.name === 'desktop';
  if (wide) {
    // Side by side, and a line of the text is no longer than a line of a book.
    await expect(player).toBeVisible();
    const [a, b] = [(await text.boundingBox())!, (await player.boundingBox())!];
    expect(b.x + b.width).toBeLessThan(a.x + a.width);
    expect((await page.locator('.reading p').first().boundingBox())!.width).toBeLessThanOrEqual(660);
  } else {
    await expect(views(page).getByRole('tab')).toHaveText(['الشرح', 'التجربة']);
    await expect(player).toBeHidden();
    await views(page).getByRole('tab', { name: 'التجربة' }).click();
    await expect(text).toBeHidden();
  }
  await player.getByRole('button', { name: /^(الخطوة اللي بعدها|اللي بعده)$/ }).click();
  const at = await player.locator('[aria-live]').first().textContent();
  if (wide) {
    // Whoever wants the text alone puts the rest away, and finds it put away next time.
    await page.getByRole('button', { name: 'اقفل اللي جنب الشرح' }).click();
    await expect(player).toBeHidden();
    await page.reload();
    await expect(text).toBeVisible();
    await expect(player).toBeHidden();
    await page.getByRole('button', { name: 'افتح التجربة جنب الشرح' }).click();
    await expect(player).toBeVisible();
  } else {
    await page.keyboard.press('ArrowRight');
    await views(page).getByRole('tab', { name: 'الشرح' }).click();
    await expect(text).toBeVisible();
    await views(page).getByRole('tab', { name: 'التجربة' }).click();
    expect(await player.locator('[aria-live]').first().textContent()).toBe(at);
    // One button above the thumb. The rest is in the text, where it belongs.
    await expect(page.getByRole('button', { name: 'فهمت، اسألني' })).toBeInViewport({ ratio: 1 });
  }
});

test('the parts of a lesson are one press away, and the one that is asked about has no name', async ({ people }) => {
  const learner = people.learner;
  const { page } = learner;
  const s = await learner.get<Sitting>(`/study-sessions/${people.learnerPages.session!.split('/').at(-1)!}`);
  await page.goto(people.learnerPages.session!);
  await page.getByRole('button', { name: /^أجزاء الدرس/ }).click();
  const parts = page.getByRole('list', { name: 'أجزاء الدرس' });
  await expect(parts.getByRole('listitem')).toHaveCount(s.track.length);
  await expect(parts.locator('[aria-current="step"]')).toContainText(s.explain!.title);
  await page.keyboard.press('Escape');
  await expect(parts).toBeHidden();
});

test('someone to ask beside the lesson: about this part, and only a hint while a question is open', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  const s = await learner.post<Sitting>(`/lessons/${lesson!.id}/sessions`);
  await page.goto(`/study/session/${s.id}`);
  await page.getByRole('button', { name: 'اسأل عن الجزء ده' }).click();
  const beside = page.getByRole(test.info().project.name === 'desktop' ? 'complementary' : 'dialog', { name: 'اسأل عن الجزء ده' });
  await beside.getByRole('button', { name: `وضّح «${s.explain!.title}»` }).click();
  await expect(beside.locator('blockquote').first()).toBeVisible();
  // The lesson has not moved, and what was asked is kept with the other talks.
  expect((await learner.get<Sitting>(`/study-sessions/${s.id}`)).version).toBe(s.version);
  expect(await learner.get<unknown[]>('/tutor/conversations')).toHaveLength(1);
  await beside.getByRole('button', { name: 'اسألني فيه' }).click();
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();

  const answers: string[] = [];
  page.on('response', async (r) => { if (r.url().includes('/tutor/') && r.request().method() === 'POST') answers.push(await r.text().catch(() => '')); });
  await page.getByRole('button', { name: 'اسأل عن السؤال ده' }).click();
  const aside = page.getByRole(test.info().project.name === 'desktop' ? 'complementary' : 'dialog', { name: 'اسأل عن السؤال ده' });
  await expect(aside.getByRole('button', { name: /^وضّح/ })).toHaveCount(0);
  await aside.getByRole('button', { name: 'اديني تلميح' }).click();
  await expect(aside.getByText('السؤال مفتوح')).toBeVisible();
  await expect.poll(() => answers.join()).toContain('"method":"hint"');
  await expect(aside.getByText('جرّب الأول، وخد أول الخيط')).toBeVisible();
});

test('with a keyboard on the glass, the field and its button are both there', async ({ people }) => {
  test.skip(test.info().project.name !== 'phone', 'only a phone has its keyboard on the glass');
  const { page } = people.learner;
  // What Chrome on Android leaves of a window of 844 when the keyboard is up. The page is told so by its viewport.
  expect(await page.request.get('/').then((r) => r.text())).toContain('interactive-widget=resizes-content');
  const size = page.viewportSize()!;
  for (const [path, field, button] of [['/ask', 'اسأل عن أي حاجة في موادك', 'اسأل'], ['/review', 'اكتب اللي فاكره', 'قارن إجابتي']] as const) {
    await page.setViewportSize(size);
    await page.goto(path);
    const box = page.getByLabel(field);
    if (path === '/review' && !(await box.isVisible().catch(() => false))) continue;
    await box.fill('كلام بيتكتب');
    await page.setViewportSize({ width: 390, height: 500 });
    await box.focus();
    await expect(page.getByRole('navigation', { name: 'التنقل الأساسي' }).filter({ visible: true })).toHaveCount(0);
    await expect(box).toBeInViewport({ ratio: 0.6 });
    await page.locator('main').getByRole('button', { name: button, exact: true }).scrollIntoViewIfNeeded();
    await expect(box).toBeInViewport();
    await expect(page.locator('main').getByRole('button', { name: button, exact: true })).toBeInViewport({ ratio: 1 });
    await box.blur();
    await expect(page.getByRole('navigation', { name: 'التنقل الأساسي' }).filter({ visible: true })).toBeVisible();
  }
  await page.setViewportSize(size);
});
