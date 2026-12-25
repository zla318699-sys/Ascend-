/** The ways in and the ways out: signing in on a small window, an invitation, a page that is not here, and a break. */
import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { newEmail, PASSWORD, Person, register, finishWelcome, signInHere } from './helpers';

const field = (page: Page) => page.getByLabel('البريد الإلكتروني');
const secret = (page: Page) => page.getByLabel('كلمة السر', { exact: true });
const enter = (page: Page) => page.getByRole('button', { name: 'ادخل', exact: true });

test('with a keyboard in the way, the two fields and the button are all in the window', async ({ page }) => {
  test.skip(test.info().project.name !== 'phone', 'a phone’s keyboard');
  await page.goto('/signin');
  const scene = page.locator('main > section').first();
  await expect(field(page)).toBeVisible();
  // The picture greets, and leaves the window to the form.
  expect((await scene.boundingBox())!.height / page.viewportSize()!.height).toBeLessThan(0.23);
  await expect(page.getByRole('link', { name: 'نسيت كلمة السر؟' })).toBeInViewport({ ratio: 1 });
  // What is left above a keyboard. The page is told, because the window itself gets lower.
  await page.setViewportSize({ width: 390, height: 430 });
  await secret(page).focus();
  for (const part of [field(page), secret(page), enter(page)]) await expect(part).toBeInViewport({ ratio: 1 });
  await expect(scene).toBeHidden();
});

test('the way in never says whether an address has an account, and keeps what was typed when nothing gets through', async ({ page, browser, baseURL }) => {
  const someone = await Person.create(browser, baseURL!);
  const said: string[] = [];
  for (const email of [someone.email, newEmail()]) {
    await page.goto('/signin');
    await field(page).fill(email);
    await secret(page).fill('not-this-one-at-all');
    await secret(page).press('Enter');
    said.push(await page.getByRole('alert').innerText());
  }
  expect(said[0]).toBe(said[1]);
  await page.route('**/auth/login', (route) => route.abort());
  await enter(page).click();
  await expect(page.getByRole('alert')).toContainText('مفيش اتصال');
  await expect(secret(page)).toHaveValue('not-this-one-at-all');
  await expect(enter(page)).toBeEnabled();
});

test('a session that ended by itself says so and comes back to its page, and a first visitor is told nothing', async ({ page, context }) => {
  await page.goto('/signin');
  await expect(field(page)).toBeVisible();
  const words = page.getByText('خرجت من حسابك عشان عدّى وقت');
  await expect(words).toHaveCount(0);
  const email = await register(page);
  await finishWelcome(page);
  await context.clearCookies();
  await page.goto('/plan?view=week');
  await expect(words).toBeVisible();
  await signInHere(page, email);
  await expect(page).toHaveURL(/\/plan\?view=week$/);
  // It can also end while a page is open. The next thing that is asked for finds out.
  await page.goto('/focus');
  const start = page.getByRole('button', { name: 'ابدأ التركيز' });
  await expect(start).toBeEnabled();
  await context.clearCookies();
  await start.click();
  await expect(words).toBeVisible();
  await signInHere(page, email);
  await expect(page).toHaveURL(/\/focus$/);
  // Whoever leaves on purpose knows it.
  await page.goto('/settings/account');
  await page.getByRole('button', { name: 'اخرج', exact: true }).first().click();
  await expect(field(page)).toBeVisible();
  await expect(words).toHaveCount(0);
});

test('an invitation waits for whoever has no account yet, through signing up and the welcome', async ({ page, browser, baseURL }) => {
  const teacher = await Person.create(browser, baseURL!, { kind: 'teacher' });
  const room = await teacher.post<{ id: string }>('/classes', { name: 'فصل الشبكات', subject_id: null });
  await teacher.page.goto(`/classes/${room.id}`);
  await teacher.page.getByRole('button', { name: 'اعمل كود' }).click();
  const code = (await teacher.page.locator('dialog[open] .select-all').innerText()).trim();
  await teacher.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await teacher.page.getByRole('button', { name: 'انسخ رابط الدعوة' }).click();
  const link = await teacher.page.evaluate(() => navigator.clipboard.readText());
  // What comes after a # is never sent to a server, so the code is in no log.
  expect(new URL(link).hash).toContain(code);
  await page.goto(link);
  await expect(page.getByText(/^معاك دعوة/)).toBeVisible();
  await page.getByRole('link', { name: 'اعمل حساب' }).click();
  await expect(page.getByText(/^معاك دعوة/)).toBeVisible();
  await page.getByRole('radio', { name: 'طالب' }).check({ force: true });
  await page.getByLabel('اسمك').fill('سارة تجربة');
  await field(page).fill(newEmail());
  await secret(page).fill(PASSWORD);
  if (await page.getByLabel('كود التسجيل').count()) await page.getByLabel('كود التسجيل').fill(process.env.ASCEND_E2E_CODE ?? '');
  await page.getByRole('button', { name: 'اعمل حساب' }).click();
  for (const next of ['كمّل', 'كمّل', 'عدّي دلوقتي']) await page.getByRole('button', { name: next }).click();
  // Nothing was joined yet: the learner sees the code and says yes.
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('الكود')).toHaveValue(code);
  await dialog.getByRole('button', { name: 'انضم بكود' }).click();
  await expect(dialog.getByText('فصل الشبكات')).toBeVisible();
});

test('an address that leads nowhere gives ways on, and going back loses nothing', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/insights?tab=hours');
  await page.goto('/no-such-page');
  const title = page.getByRole('heading', { level: 1, name: 'مفيش صفحة هنا' });
  await expect(title).toBeVisible();
  // In the middle of what is seen, and small: it is not a place to stay.
  const middle = await title.evaluate((e) => { const a = e.getBoundingClientRect(), b = document.querySelector('main')!.getBoundingClientRect(); return Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2); });
  expect(middle).toBeLessThan(6);
  await expect(page.getByRole('link', { name: 'روح لليوم' })).toHaveAttribute('href', '/');
  await page.getByRole('main').getByRole('button', { name: 'دوّر' }).click();
  await expect(page.getByRole('dialog').getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'ارجع' }).click();
  await expect(page).toHaveURL(/\/insights\?tab=hours$/);
  // Opened by itself, as a link in another app does, there is nowhere to go back to, and no button that does nothing.
  const alone = await page.context().newPage();
  await alone.goto('/no-such-page');
  await expect(alone.getByRole('link', { name: 'روح لليوم' })).toBeVisible();
  await expect(alone.getByRole('button', { name: 'ارجع' })).toHaveCount(0);
});

test('what was taken away, and what is somebody else’s, look the same and are not named', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const [learner, other] = [await Person.create(browser, baseURL!), await Person.create(browser, baseURL!, { kind: 'teacher' })];
  const { page } = learner;
  const room = await other.post<{ id: string }>('/classes', { name: 'فصل محدش يعرفه', subject_id: null });
  const subject = await other.post<{ id: string }>('/subjects', { title: 'مادة محدش يعرفها' });
  const nobody = randomUUID();
  for (const path of [`/classes/${room.id}`, `/classes/${nobody}`, `/library/${subject.id}`, `/library/${nobody}/lessons`, `/study/session/${nobody}`, `/read/${nobody}`, `/exams/attempt/${nobody}`, `/ask/${nobody}`, `/notes/${nobody}`, '/studio/no-such-one', '/institute', '/library/not-an-id']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'الحاجة دي مش هنا' }), path).toBeVisible();
    await expect(page.getByText('محدش يعرف'), path).toHaveCount(0);
    await expect(page.getByRole('main').getByRole('link', { name: 'روح لليوم' }), path).toBeVisible();
  }
});

test('the break ends at a time that was written down: it goes on after a reload, waits when asked, and is left with one press', async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.clock.install();
  const timer = page.getByRole('timer');
  const left = async () => { const [m, s] = (await timer.innerText()).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).split(':').map(Number); return m! * 60 + s!; };
  const sit = async () => { await page.goto('/focus'); await page.getByRole('button', { name: 'ابدأ التركيز' }).click(); await page.getByRole('button', { name: 'خلصت' }).click(); await expect(page.getByRole('heading', { level: 1, name: 'خد راحة' })).toBeVisible(); };
  await sit();
  // Read from across the room.
  expect(await timer.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(48);
  await page.clock.fastForward('01:00');
  await expect.poll(left).toBeLessThan(245);
  // The page was closed, and two minutes went by.
  await page.goto('/plan');
  await page.clock.fastForward('02:00');
  await page.goto('/focus');
  await expect(page.getByRole('heading', { level: 1, name: 'خد راحة' })).toBeVisible();
  await expect.poll(left).toBeLessThan(125);
  expect(await left()).toBeGreaterThan(90);
  await page.getByRole('button', { name: 'وقّف' }).click();
  const at = await left();
  await page.clock.fastForward('01:00');
  await page.reload();
  expect(Math.abs(await left() - at)).toBeLessThan(3);
  await page.getByRole('button', { name: 'كمّل الراحة' }).click();
  await page.clock.fastForward('03:00');
  await expect(page.getByText('الراحة خلصت').first()).toBeVisible();
  await page.getByRole('button', { name: 'نكمّل', exact: true }).click();
  await expect(page.getByRole('button', { name: 'ابدأ التركيز' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'ابدأ التركيز' })).toBeVisible();
  // Leaving it early is one press, with nothing said about it.
  await sit();
  await page.getByRole('button', { name: 'عدّي الراحة' }).click();
  await expect(page.getByRole('button', { name: 'ابدأ التركيز' })).toBeVisible();
  // Nothing on this page can make a sound.
  expect(await page.evaluate(() => document.querySelectorAll('audio, video').length)).toBe(0);
});

test('breathing along is a choice, and without movement the time is still told', async ({ browser, baseURL }) => {
  const still = await Person.create(browser, baseURL!, { still: true });
  const go = async (page: Page) => { await page.goto('/focus'); await page.getByRole('button', { name: 'ابدأ التركيز' }).click(); await page.getByRole('button', { name: 'خلصت' }).click(); };
  await go(still.page);
  await expect(still.page.getByRole('timer')).toHaveText(/^٠٤:|^٠٥:٠٠$/);
  const learner = await Person.create(browser, baseURL!);
  await go(learner.page);
  const along = learner.page.getByRole('switch', { name: 'اتنفّس معاه' });
  await expect(along).toBeChecked();
  await expect(learner.page.getByText('خد نفس', { exact: true })).toBeVisible();
  await along.click();
  await expect(learner.page.getByText(/^(خد نفس|طلّعه براحة)$/)).toHaveCount(0);
  // The device writes in its own time.
  await learner.page.waitForTimeout(300);
  await learner.page.reload();
  await expect(learner.page.getByRole('switch', { name: 'اتنفّس معاه' })).not.toBeChecked();
});
