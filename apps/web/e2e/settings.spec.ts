/** Settings: a choice follows the person, data can be taken away, and an account can be erased. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { PASSWORD, Person, signIn } from './helpers';

/** A look is three decisions. A desk has room for all of them, a phone opens one at a time. */
const decide = async (page: Page, what: 'الغرفة' | 'الستايل' | 'الإضاءة') => { if (test.info().project.name === 'phone') await page.getByRole('group', { name: 'اختار إيه' }).getByRole('radio', { name: what }).check({ force: true }); };
interface Prefs { user: { preferences: { theme: string; style: string; mode: string; motion: string; ladder: number[]; weekly_goal_minutes: number; reminders: { enabled: boolean } } } }
const prefs = async (who: Person) => (await who.get<Prefs>('/auth/me')).user.preferences;

test('a room chosen on one device shows on another that is already signed in', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const other = await browser.newContext({ baseURL: baseURL! });
  const second = await other.newPage();
  await signIn(second, learner.email);
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'sage-whiskers');
  await learner.page.goto('/settings');
  // The first answer is slow, so the second choice is made before it comes back. The second one must stay.
  let slow = true;
  await learner.page.route('**/me/preferences', async (route) => { if (slow) { slow = false; await new Promise((done) => setTimeout(done, 1200)); } await route.continue(); });
  const use = learner.page.getByRole('button', { name: 'استخدمه', exact: true });
  await decide(learner.page, 'الغرفة');
  await learner.page.getByRole('radio', { name: /أبيض ثلجي/ }).click({ force: true });
  await use.click();
  await expect(learner.page.locator('html')).toHaveAttribute('data-theme', 'snow-white');
  await learner.page.waitForTimeout(350);
  await learner.page.getByRole('radio', { name: /جرانيت/ }).click({ force: true });
  await use.click();
  await expect(learner.page.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
  for (let i = 0; i < 12; i += 1) { expect(await learner.page.locator('html').getAttribute('data-theme')).toBe('ocean-granite'); await learner.page.waitForTimeout(120); }
  await expect.poll(async () => ((await learner.get<{ user: { preferences: { theme: string } } }>('/auth/me')).user.preferences.theme)).toBe('ocean-granite');
  await expect(learner.page.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
  await second.reload();
  await expect(second.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
});

test('a look is three decisions seen on five kinds of page, and nothing changes until it is used', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  const html = page.locator('html');
  // The page writes its look on <html> right after its first drawing.
  await expect(html).toHaveAttribute('data-hour', /.+/);
  const before = await html.evaluate((el) => ({ ...el.dataset }));
  const preview = page.getByRole('img', { name: /^معاينة/ });
  await decide(page, 'الغرفة');
  await page.getByRole('radio', { name: /بن محمّص/ }).check({ force: true });
  await decide(page, 'الستايل');
  await page.getByRole('radio', { name: /صلصال/ }).check({ force: true });
  await decide(page, 'الإضاءة');
  await page.getByRole('group', { name: 'الإضاءة', exact: true }).getByRole('radio', { name: 'داكن' }).check({ force: true });
  await expect(preview).toHaveAccessibleName(/صلصال في بن محمّص/);
  await expect(preview.locator('[data-style]').first()).toHaveAttribute('data-style', 'clay');
  await expect(preview.locator('[data-style]').first()).toHaveAttribute('data-mode', 'dark');
  // Five kinds of page, each drawn by the app's own parts in that look.
  for (const [name, part] of [['قراءة', 'p'], ['نموذج', 'input'], ['رسم بياني', 'svg'], ['معمل', 'button'], ['اليوم', 'h1']] as const) {
    await page.getByRole('group', { name: 'على صفحة' }).getByRole('radio', { name }).check({ force: true });
    await expect(preview).toHaveAccessibleName(new RegExp(name));
    await expect(preview.locator(`[data-style="clay"] ${part}`).first()).toBeAttached();
  }
  // Told in numbers, and as it was a moment ago.
  await expect(page.getByText(/النص الأساسي [٠-٩٫]+\sلـ\s١/)).toBeVisible();
  await page.getByRole('radio', { name: 'شكلك دلوقتي' }).check({ force: true });
  await expect(preview.locator('[data-style]').first()).toHaveAttribute('data-style', 'botanical');
  await page.getByRole('radio', { name: 'اللي بتجرّبه' }).check({ force: true });
  expect(await html.evaluate((el) => ({ ...el.dataset }))).toEqual(before);
  expect(await prefs(learner)).toMatchObject({ theme: 'sage-whiskers', style: 'botanical', mode: 'system' });
  await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
  await expect(html).toHaveAttribute('data-style', 'clay');
  await expect(html).toHaveAttribute('data-theme', 'coffee-brown');
  await expect(html).toHaveAttribute('data-mode', 'dark');
  await expect(page.getByText('اتحفظ على حسابك')).toBeVisible();
  expect(await prefs(learner)).toMatchObject({ theme: 'coffee-brown', style: 'clay', mode: 'dark' });
  // From the first moment of the next visit, with no other look in between. Before there is a body there is nothing to see.
  await page.addInitScript(() => { const seen: string[] = []; Object.assign(window, { seen }); new MutationObserver(() => { const { style, theme, mode } = document.documentElement.dataset; if (document.body && style && theme && mode) seen.push(`${theme} ${style} ${mode}`); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-style', 'data-theme', 'data-mode'] }); });
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect([...new Set(await page.evaluate(() => (window as unknown as { seen: string[] }).seen))]).toEqual(['coffee-brown clay dark']);
});

test('what was there before comes back with one press, and so does the look the app began with', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await learner.patch('/me/preferences', { theme: 'ocean-granite', mode: 'light' });
  await page.goto('/settings');
  await decide(page, 'الغرفة');
  await page.getByRole('radio', { name: /أبيض ثلجي/ }).check({ force: true });
  await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'snow-white');
  await page.getByRole('button', { name: 'رجّع اللي قبله' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
  await expect.poll(async () => (await prefs(learner)).theme).toBe('ocean-granite');
  // The first look is only shown, like any other.
  await page.getByRole('button', { name: 'شكل البداية' }).click();
  await expect(page.getByRole('img', { name: /^معاينة/ }).locator('[data-theme]').first()).toHaveAttribute('data-theme', 'sage-whiskers');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean-granite');
});

test('a look that could not be kept says so, and trying again is one press', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  await page.route('**/me/preferences', (route) => route.fulfill({ status: 503, json: { code: 'server', title: 'x', status: 503 } }));
  await decide(page, 'الغرفة');
  // By keyboard alone: into the rooms, along them, and on to the button.
  await page.getByRole('radio', { name: /أخضر المريمية/ }).focus();
  await page.keyboard.press('ArrowDown');
  await page.getByRole('button', { name: 'استخدمه', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByText('اتحفظ على حسابك')).toHaveCount(0);
  await page.unroute('**/me/preferences');
  await page.getByRole('alert').getByRole('button', { name: 'جرّب تاني' }).click();
  await expect(page.getByText('اتحفظ على حسابك')).toBeVisible();
  expect((await prefs(learner)).theme).not.toBe('sage-whiskers');
});

test('movement is a choice of its own: it stops at once, and no other look brings it back', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  await page.getByRole('group', { name: 'الحركة', exact: true }).getByRole('radio', { name: 'من غير حركة' }).check({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'none');
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).length);
  await expect.poll(moving).toBe(0);
  await decide(page, 'الستايل');
  await page.getByRole('radio', { name: /صلصال/ }).check({ force: true });
  await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-style', 'clay');
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'none');
  expect((await prefs(learner)).motion).toBe('none');
});

test('on a phone the preview and what changes it are in one window', async ({ browser, baseURL }) => {
  test.skip(test.info().project.name !== 'phone', 'a phone’s window');
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  await decide(page, 'الستايل');
  const preview = page.getByRole('img', { name: /^معاينة/ });
  await preview.scrollIntoViewIfNeeded();
  await page.evaluate(() => { const top = document.querySelector('[role=img][aria-label^="معاينة"]')!.getBoundingClientRect().top; window.scrollBy(0, top - 90); });
  await page.waitForTimeout(300);
  await expect(preview).toBeInViewport({ ratio: 0.95 });
  // Three of the nine at least, with their names.
  for (const name of [/^بوتانيكال/, /^زجاج\./, /^مساحات/]) await expect(page.getByRole('radio', { name }).locator('xpath=..')).toBeInViewport({ ratio: 0.6 });
});

test('quick choices of room all land, even on a slow computer', async ({ browser, baseURL }) => {
  // Six times slower on purpose, and slower still when the other tests use the same processor.
  test.setTimeout(100_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings');
  const slow = await page.context().newCDPSession(page);
  await slow.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const rooms = [[/أبيض ثلجي/, 'snow-white'], [/جرانيت/, 'ocean-granite'], [/كراميل/, 'kitten-caramel'], [/بن محمّص/, 'coffee-brown'], [/أبيض ثلجي/, 'snow-white']] as const;
  // No waiting between them: the colours are still moving when the next one is chosen.
  await decide(page, 'الغرفة');
  for (const [name, id] of rooms) {
    await page.getByRole('radio', { name }).click({ force: true });
    await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', id, { timeout: 2000 });
  }
  await expect.poll(async () => ((await learner.get<{ user: { preferences: { theme: string } } }>('/auth/me')).user.preferences.theme)).toBe('snow-white');
});

test('the review ladder is seen before it is kept, and one that would lose what was studied is refused', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings/study');
  const field = page.getByLabel('مواعيد المراجعة بالأيام');
  const keep = page.getByRole('button', { name: 'احفظ', exact: true });
  await field.fill('٧، ٣');
  await keep.click();
  await expect(page.getByText('اكتب من ٢ لـ ١٠ أرقام بتزيد')).toBeVisible();
  await field.fill('٢٠، ٤٠');
  await keep.click();
  await expect(page.getByText('أول مراجعة لازم تكون خلال أسبوع')).toBeVisible();
  expect((await prefs(learner)).ladder).toEqual([1, 4, 7, 14, 30, 60]);
  // What was typed and not kept can be put back.
  await page.getByRole('button', { name: 'رجّع المحفوظ' }).click();
  await expect(field).toHaveValue('١، ٤، ٧، ١٤، ٣٠، ٦٠');
  await field.fill('١، ٣، ١٠، ٣٠');
  await expect(page.getByRole('figure').getByRole('listitem')).toHaveCount(4);
  await keep.click();
  await expect.poll(async () => (await prefs(learner)).ladder).toEqual([1, 3, 10, 30]);
});

test('every change says that it was kept, and can be taken back', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings/study');
  const goal = page.getByLabel('هدف الأسبوع');
  const status = page.getByRole('status').filter({ hasText: /اتحفظ/ });
  await expect(status).toHaveCount(0);
  await goal.selectOption('600');
  await expect(status).toBeVisible();
  expect((await prefs(learner)).weekly_goal_minutes).toBe(600);
  await page.getByRole('button', { name: 'رجّع آخر تغيير' }).click();
  await expect(goal).toHaveValue('360');
  await expect.poll(async () => (await prefs(learner)).weekly_goal_minutes).toBe(360);
  // When it could not be kept, the page does not pretend.
  await page.route('**/me/preferences', (route) => route.fulfill({ status: 503, json: { code: 'server', title: 'x', status: 503 } }));
  await goal.selectOption('900');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(goal).toHaveValue('360');
  await page.unroute('**/me/preferences');
  await page.getByRole('alert').getByRole('button', { name: 'جرّب تاني' }).click();
  await expect(goal).toHaveValue('900');
  await expect.poll(async () => (await prefs(learner)).weekly_goal_minutes).toBe(900);
});

test('each setting says what it does, and what it is not', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  // This device is somewhere else than the account thinks.
  const context = await browser.newContext({ baseURL: baseURL!, timezoneId: 'Asia/Tokyo' });
  const page = await context.newPage();
  await signIn(page, learner.email);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا');
  await page.goto('/settings/study');
  await expect(page.getByText('مش درجة امتحان')).toBeVisible();
  await expect(page.getByText('مش محتاجة إذن من جهازك')).toBeVisible();
  // Reminders of one kind mean nothing while all of them are off.
  await expect(page.getByRole('switch', { name: 'المراجعة' })).toBeDisabled();
  await page.getByRole('switch', { name: 'افتح التذكيرات' }).click();
  await expect(page.getByRole('switch', { name: 'المراجعة' })).toBeEnabled();
  await page.getByRole('button', { name: /استخدم توقيت الجهاز ده.*Asia\/Tokyo/ }).click();
  await expect(page.getByLabel('المنطقة الزمنية')).toHaveValue('Asia/Tokyo');
  await expect(page.getByRole('button', { name: /استخدم توقيت الجهاز ده/ })).toHaveCount(0);
  await expect.poll(async () => (await learner.get<{ user: { preferences: { timezone: string } } }>('/auth/me')).user.preferences.timezone).toBe('Asia/Tokyo');
});

test('a person downloads their data, then erases the account', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { name: 'هنا تجربة' });
  await learner.post('/starters/databases');
  const { page } = learner;
  await page.goto('/settings/data');
  await page.getByLabel('كلمة السر الحالية').fill(PASSWORD);
  await page.getByRole('button', { name: 'جهّز النسخة' }).click();
  const link = page.getByRole('link', { name: 'نزّلها' });
  await expect(link).toBeVisible({ timeout: 20_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 2).toString()).toBe('PK');
  expect(bytes.includes(Buffer.from(PASSWORD))).toBe(false);

  await page.getByRole('button', { name: 'امسح حسابك' }).click();
  await page.getByRole('dialog').getByLabel('كلمة السر الحالية').fill('wrong-password-1');
  await page.getByRole('button', { name: 'امسح كل حاجة' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await page.getByRole('dialog').getByLabel('كلمة السر الحالية').fill(PASSWORD);
  await page.getByRole('button', { name: 'امسح كل حاجة' }).click();
  await expect(page).toHaveURL(/signin/);
  await signIn(page, learner.email);
  await expect(page.getByRole('alert')).toContainText('مش مظبوطين');
});

test('words and their ground change in one step, also for somebody who asked for stillness', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await learner.post('/starters/switching');
  await page.goto('/settings');
  await decide(page, 'الستايل');
  await page.getByRole('radio', { name: /^زجاج\. / }).check({ force: true });
  // The ink of every word outside the previews, two frames after the page has its new look, against a second later.
  const late = page.evaluate(() => new Promise<string[]>((done) => {
    const words = [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => !e.parentElement?.closest('[data-style]:not(html)') && e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
    const inks = () => words.map((e) => getComputedStyle(e).color);
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    new MutationObserver(async (_, watch) => {
      watch.disconnect();
      await frame(); await frame();
      const soon = inks();
      await new Promise((r) => setTimeout(r, 1000));
      const last = inks();
      done(words.flatMap((e, i) => (e.isConnected && soon[i] !== last[i] ? [`${e.textContent!.trim().slice(0, 30)}: ${soon[i]}, then ${last[i]}`] : [])));
    }).observe(document.documentElement, { attributeFilter: ['data-style'] });
  }));
  await page.getByRole('button', { name: 'استخدمه', exact: true }).click();
  expect(await late).toEqual([]);
  await expect(page.locator('html')).toHaveAttribute('data-style', 'glass');
});
