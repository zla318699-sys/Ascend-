/** The learning cycle: explain, stop, recall without the answer, mark, repair, link, and only then move on. */
import { expect, test, type Page } from '@playwright/test';
import { answerInPage, answerKey, finishWelcome, Person, register } from './helpers';

interface Session { id: string; version: number; step: string; part: number; question: Parameters<typeof answerInPage>[1] | null; track: { title: string; result: string }[] }

/** Follows the session through the responses the page itself receives. */
function follow(page: Page) {
  const state: { now: Session | null; raw: string } = { now: null, raw: '' };
  page.on('response', async (r) => {
    if (!/\/(sessions|study-sessions\/[^/]+(\/actions)?)$/.test(new URL(r.url()).pathname) || !r.ok()) return;
    state.raw = await r.text();
    state.now = JSON.parse(state.raw) as Session;
  });
  return state;
}

test('a new learner finishes the first lesson and gets review dates', async ({ page }) => {
  test.setTimeout(90_000);
  await register(page);
  await finishWelcome(page, ['Switching']);
  const session = follow(page);
  await page.goto('/study');
  await page.getByRole('button', { name: /ابدأ الدرس/ }).first().click();
  await expect(page).toHaveURL(/study\/session/);

  await expect.poll(() => session.now).not.toBeNull();
  let missed = false;
  for (let i = 0; i < 60 && session.now?.step !== 'summary'; i += 1) {
    const { step, version } = session.now!;
    if (step === 'explain') {
      await page.getByRole('button', { name: 'فهمت، اسألني' }).click();
    } else if (step === 'recall') {
      const { question, part, track } = session.now!;
      // The explanation is gone, and so is the title, because the title can be the answer.
      await expect(page.getByRole('button', { name: 'فهمت، اسألني' })).toHaveCount(0);
      expect(track[part]!.title).toBe('');
      const key = (await answerKey(question!.id))[question!.id]!;
      if (key.text && question!.kind !== 'numeric') expect(session.raw).not.toContain(`"accept"`);
      expect(session.raw).not.toMatch(/"(answer|solution|points|accept)":\s*[[{"]/);
      if (!missed) {
        missed = true;
        await page.getByRole('button', { name: 'مش فاكر' }).click();
      } else {
        await answerInPage(page, question!, key);
        await page.getByRole('radio', { name: 'متأكد', exact: true }).check({ force: true });
        await page.getByRole('button', { name: 'سجّل إجابتك' }).click();
      }
    } else if (step === 'repair') {
      await expect(page.getByText('نشرحها من زاوية تانية')).toBeVisible();
      await page.getByRole('button', { name: 'تمام، اسألني تاني' }).click();
    } else if (step === 'link') {
      const field = page.getByLabel('اكتبها بجملة من عندك');
      if (await field.isVisible()) await field.fill('كل واحد فيهم مبني على التاني.');
      await page.getByRole('button', { name: 'كمّل', exact: true }).click();
    } else {
      await page.getByRole('button', { name: /^(كمّل|اشرحهالي تاني|جرّب سؤال تاني عليها)$/ }).click();
    }
    // The next step is here when its answer has been read, however long that takes.
    await expect.poll(() => session.now!.version, { timeout: 15_000 }).toBeGreaterThan(version);
  }
  await expect(page.getByRole('heading', { name: 'خلصت الدرس' })).toBeVisible();
  // The plant opens its leaves because the lesson has just been finished. Whoever comes later finds it open.
  const opening = (tab: Page) => tab.evaluate(() => document.querySelectorAll('main .unfurl').length);
  await expect.poll(() => opening(page)).toBeGreaterThan(0);
  const later = await page.context().newPage();
  for (const path of [new URL(page.url()).pathname, '/insights']) {
    await later.goto(path);
    await expect(later.locator('main [data-leaf]').first()).toBeVisible();
    expect(await opening(later), path).toBe(0);
  }
  await later.close();
  await expect(page.getByText('مواعيد المراجعة')).toBeVisible();
  expect(missed).toBe(true);

  await page.goto('/insights');
  await expect(page.getByRole('heading', { name: 'مستواك' })).toBeVisible();
  await expect(page.getByText('لو دخلت الامتحان النهارده')).toBeVisible();
});

test('leaving keeps the place, on this device and on another', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/databases');
  const lessons = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  const { page } = learner;
  await page.goto('/study');
  await page.getByRole('button', { name: /ابدأ الدرس/ }).first().click();
  await page.getByRole('button', { name: 'فهمت، اسألني' }).click();
  await expect(page.getByRole('button', { name: 'سجّل إجابتك' })).toBeVisible();
  const other = await learner.post<Session>(`/lessons/${lessons[0]!.id}/sessions`);
  expect(other.step).toBe('recall');
  await page.reload();
  await expect(page.getByRole('button', { name: 'سجّل إجابتك' })).toBeVisible();
  // The address of a later step does not open it.
  await page.goto('/study');
  await expect(page.getByRole('button', { name: /كمّل الدرس/ }).first()).toBeVisible();
});

test('a lesson works from the keyboard alone', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  await learner.post('/starters/switching');
  const { page } = learner;
  await page.goto('/study');
  await page.getByRole('button', { name: /ابدأ الدرس/ }).first().focus();
  await page.keyboard.press('Enter');
  const ready = page.getByRole('button', { name: 'فهمت، اسألني' });
  await expect(ready).toBeVisible();
  await page.waitForTimeout(150);
  for (let i = 0; i < 25 && !(await ready.evaluate((n) => n === document.activeElement)); i += 1) await page.keyboard.press('Tab');
  await expect(ready).toBeFocused();
  await page.keyboard.press('Enter');
  const forget = page.getByRole('button', { name: 'مش فاكر' });
  await expect(forget).toBeVisible();
  await page.waitForTimeout(150);
  for (let i = 0; i < 25 && !(await forget.evaluate((n) => n === document.activeElement)); i += 1) await page.keyboard.press('Tab');
  await expect(forget).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'ولا يهمك، هنشرحها تاني' })).toBeVisible();
});

test('a slow connection does not bring back the step before', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const { page } = learner;
  // The session opens with the state it was given and asks for it once more. Here that answer is slow, and old when it comes.
  await page.route('**/api/v1/study-sessions/*', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const response = await route.fetch();
    await new Promise((done) => setTimeout(done, 2000));
    return route.fulfill({ response }).catch(() => undefined);
  });
  await page.goto(`/library/${subject.id}/lessons`);
  await page.getByRole('button', { name: /ابدأ/ }).first().click();
  await page.getByRole('button', { name: 'فهمت، اسألني' }).click();
  const forgot = page.getByRole('button', { name: 'مش فاكر' });
  await expect(forgot).toBeVisible();
  await page.waitForTimeout(2600);
  await expect(forgot).toBeVisible();
});

test('a fault is traced to its part inside the computer', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/computer-services');
  const { page } = learner;
  await page.goto(`/library/${subject.id}/lessons`);
  await page.getByRole('button', { name: /ابدأ/ }).first().click();
  const computer = page.getByRole('figure', { name: 'جوه الكمبيوتر' });
  // On a phone the text and the experiment take turns.
  if (test.info().project.name === 'phone') await page.getByRole('tab', { name: 'التجربة' }).click();
  await expect(computer.getByText('الجهاز ميت خالص: لا نور ولا مروحة.')).toBeVisible();
  // Pressing a part, in the drawing or by its name, tells what it does.
  await computer.getByRole('button', { name: 'القرص' }).click();
  await expect(computer.getByText('بيحفظ ويندوز وملفاتك حتى بعد القفل.')).toBeVisible();
  const diagnose = computer.getByRole('radio', { name: 'شخّص' });
  // Away from the bar at the bottom of a phone, which would take the press.
  await diagnose.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await diagnose.check({ force: true });
  await expect(computer.getByText('الجهاز بيصفّر ومفيش صورة.')).toBeVisible();
  await computer.getByRole('button', { name: 'القرص' }).click();
  await expect(computer.getByText(/مش القرص/)).toBeVisible();
  await computer.locator('svg text', { hasText: 'الرامات' }).click();
  await expect(computer.getByText(/صح، الرامات/)).toBeVisible();
  await computer.getByRole('button', { name: 'الخطوة اللي بعدها' }).click();
  await expect(computer.getByText('الجهاز ميت خالص: لا نور ولا مروحة.')).toBeVisible();
});
