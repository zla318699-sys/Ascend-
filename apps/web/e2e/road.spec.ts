/**
 * The road: the first page of Switching in the new look, which is locked until a device opens it (docs/adr/0023). A phone of
 * 390 by 844 and a computer of 1440 by 900, which are the sizes of the pictures that the owner approved, and the windows around them.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { covered } from './covered';
import { answerKey, passTime, Person, serviceWorkerReady, type Key } from './helpers';
import { faint, lightAt, small } from './looked';
import { squeezed } from './squeezed';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
interface Sitting { id: string; version: number; step: string; part: number; question: { id: string } | null }
interface Lesson { id: string; title: string; concepts: string[]; concept_ids: string[] }

const phone = () => test.info().project.name === 'phone';
/** Where the words stand beside the road, and a sheet lies over none of it. */
const wide = () => test.info().project.name === 'desktop';
const size = () => (phone() ? { width: 390, height: 844 } : wide() ? { width: 1440, height: 900 } : { width: 820, height: 1180 });
test.beforeEach(async ({ page }) => { await page.setViewportSize(size()); });

/** Goes on with a lesson through the engine, with right answers, until its part `to` stands open. */
async function study(learner: Person, lessonId: string, to: number) {
  let s = await learner.post<Sitting>(`/lessons/${lessonId}/sessions`);
  for (let i = 0; s.step !== 'summary' && s.part < to; i += 1) {
    const kind = s.step === 'recall' ? 'answer' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
    const key: Record<string, Key> = kind === 'answer' ? await answerKey(s.question!.id) : {};
    s = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: `r-${to}-${i}-${s.id}`.slice(0, 60), version: s.version, kind, ...(kind === 'answer' ? { answer: key[s.question!.id], confidence: 3, response_ms: 9000 } : {}) });
  }
}
/** A learner in the first lesson of Switching: `done` parts of it are finished, and cards of the first `due` of them wait. The page is theirs, with the lock open. */
async function learner(browser: Parameters<typeof Person.create>[0], baseURL: string, { done = 2, due = 1, mode = 'dark', still = true, locale = 'ar', exam = 7 } = {}) {
  const who = await Person.create(browser, baseURL, { still });
  await who.page.setViewportSize(size());
  await who.patch('/me/preferences', { mode, locale, daylight: 'steady' });
  const subject = await who.post<{ id: string }>('/starters/switching');
  const lessons = await who.get<Lesson[]>(`/subjects/${subject.id}/lessons`);
  if (done > 0) await study(who, lessons[0]!.id, done);
  if (due > 0) await passTime(who, "update cards set due_at = now() - interval '1 hour', last_reviewed_at = last_reviewed_at - interval '2 days' where user_id = :u and concept_id = any(cast(:ideas as uuid[]))", { ideas: lessons[0]!.concept_ids.slice(0, due) });
  if (exam > 0) await who.post('/milestones', { subject_id: subject.id, title: 'امتحان', day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(Date.now() + exam * 86_400_000) });
  await who.page.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  return { who, page: who.page, subject, lessons };
}
const stations = (page: Page) => page.getByRole('list', { name: /محطات الدرس|Stations of the lesson/ }).getByRole('button');
async function road(page: Page, path = '/') {
  await page.goto(path);
  if (path === '/') await expect(stations(page).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
}
const axe = async (page: Page) => (await new AxeBuilder({ page: page as never }).withTags(TAGS).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);

test('it is locked: whoever has not opened it keeps the page that was there, and fetches nothing of the new one', async ({ browser, baseURL }) => {
  const who = await Person.create(browser, baseURL!, { still: true }), { page } = who;
  await who.post('/starters/switching');
  const fetched: string[] = [];
  page.on('request', (r) => fetched.push(r.url()));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
  await page.waitForLoadState('networkidle');
  expect(fetched.filter((url) => /\/worlds\/|\/frame-|baloo/i.test(url))).toEqual([]);
  await page.goto('/me');
  await expect(page.getByRole('heading', { name: 'أنا', exact: true })).toHaveCount(0);
  // Whoever decides about the look opens it on one device, and goes back from the page "Me".
  await page.goto('/lab');
  await page.getByRole('button', { name: 'افتحه على الجهاز ده' }).click();
  await expect(stations(page)).toHaveCount(4);
  await page.getByRole('navigation').getByRole('link', { name: 'أنا' }).click();
  await page.getByRole('button', { name: 'ارجع للشكل القديم' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
  await expect(stations(page)).toHaveCount(0);
});

test('every subject has its road: the others are two presses away, and the one that was studied last is there again', async ({ browser, baseURL }) => {
  const who = await Person.create(browser, baseURL!, { still: true }), { page } = who;
  const [wan, linux] = [await who.post<{ id: string; title: string }>('/starters/wan'), await who.post<{ id: string; title: string }>('/starters/linux')];
  const first = async (id: string) => (await who.get<Lesson[]>(`/subjects/${id}/lessons`))[0]!;
  await page.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  await road(page);
  const shown = (await page.locator('.road-subject bdi').textContent())!;
  const other = shown === wan.title ? linux : wan;
  await page.locator('.road-subject').click();
  const sheet = page.getByRole('dialog', { name: `دروس ${shown}` });
  await sheet.getByRole('list', { name: 'موادك التانية' }).getByRole('button', { name: other.title }).click();
  const lesson = await first(other.id);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
  await expect(stations(page)).toHaveCount(lesson.concepts.length);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
  // Whoever goes into a lesson of another subject from the library comes out on the road of that one.
  const last = other === wan ? linux : wan, sitting = await who.post<Sitting>(`/lessons/${(await first(last.id)).id}/sessions`, { tries: true });
  await page.goto(`/study/session/${sitting.id}`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.road-subject bdi')).toHaveText(last.title);
  expect(await axe(page)).toEqual([]);
});

test('somebody without a subject yet keeps the page that leads to one', async ({ browser, baseURL }) => {
  const who = await Person.create(browser, baseURL!, { still: true });
  await who.page.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  await who.page.goto('/');
  await expect(who.page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
  await expect(who.page.getByRole('navigation').getByRole('link', { name: 'الطريق' })).toHaveAttribute('aria-current', 'page');
});

test('each station shows what the learner did, and the line leads to the card of the idea that fades', async ({ browser, baseURL }) => {
  const { who, page, lessons } = await learner(browser, baseURL!);
  const [first, second, third, fourth] = lessons[0]!.concepts as [string, string, string, string];
  await road(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lessons[0]!.title);
  await expect(page.getByText('خلّصت جزئين من ٤')).toBeVisible();
  const said = [`${first}نورها بيخفت، ١ من ٤`, `${second}فهمتها، ٢ من ٤`, `${third}إنت هنا، ٣ من ٤`, `${fourth}لسه، ٤ من ٤`];
  expect(await stations(page).allTextContents()).toEqual(said);
  await expect(page.getByRole('link', { name: /الامتحان/ })).toContainText('بعد ٧ أيام');
  // One gold button, and it goes on with the lesson.
  await expect(page.locator('.road-gold:visible')).toHaveCount(1);
  const line = page.getByRole('link', { name: `راجع ${first}` });
  await expect(line).toContainText('بطاقة واحدة');
  await expect(page.getByRole('navigation').getByRole('link', { name: /^المراجعة\s*، بطاقة مستنياك$/ })).toBeVisible();
  await line.click();
  await expect(page.getByRole('heading', { level: 2 }).or(page.getByRole('heading', { level: 1 })).filter({ hasText: first })).toBeVisible();
  // The palace, which stood behind "more", stands after the review.
  await expect(page.getByRole('link', { name: /قصر الذاكرة/ })).toHaveAttribute('href', '/review/palace');
  await page.goBack();
  await page.getByRole('button', { name: 'ابدأ', exact: true }).click();
  await expect(page).toHaveURL(/\/study\/session\//);
  // It is the part of that station, by its number.
  const { part } = await who.get<Sitting>(`/study-sessions/${page.url().split('/').at(-1)}`);
  expect(part).toBe(2);
  await expect(page.locator('main')).toContainText(third);
});

test('a card that was reviewed counts at once: its station is lit, and the bar has one less', async ({ browser, baseURL }) => {
  const { page, lessons } = await learner(browser, baseURL!, { done: 3, due: 2 });
  await road(page);
  const bar = page.getByRole('navigation').getByRole('link', { name: /^المراجعة/ });
  await expect(stations(page).nth(1)).toContainText('نورها بيخفت');
  await expect(bar).toHaveAccessibleName(/بطاقتين/);
  // The second one was asked for, so it comes first.
  await stations(page).nth(1).click();
  await page.getByRole('dialog').getByRole('link', { name: 'راجعها دلوقتي' }).click();
  await expect(page.getByRole('heading', { name: new RegExp(lessons[0]!.concepts[1]!) })).toBeVisible();
  await page.getByRole('button', { name: 'قلتها في سري، ورّيني' }).click();
  await page.getByRole('button', { name: /^عارفها/ }).click();
  await expect(bar).toHaveAccessibleName(/بطاقة مستنياك/);
  await page.getByRole('navigation').getByRole('link', { name: 'الطريق' }).click();
  await expect(stations(page).nth(1)).toContainText('فهمتها');
  await expect(stations(page).nth(0)).toContainText('نورها بيخفت');
});

test('a part that has just been finished is lit in front of the learner, once', async ({ browser, baseURL }) => {
  const { who, page, lessons } = await learner(browser, baseURL!, { done: 1, due: 0 });
  await road(page);
  await expect(page.getByRole('button', { name: 'ابدأ', exact: true })).toBeVisible();
  await page.waitForTimeout(200);
  await study(who, lessons[0]!.id, 2);
  await road(page);
  const second = lessons[0]!.concepts[1]!;
  await expect(page.getByRole('heading', { level: 2, name: `خلّصت ${second}` })).toBeVisible();
  await expect(page.getByRole('button', { name: 'كمّل', exact: true })).toBeVisible();
  await expect(stations(page).nth(1)).toContainText('أول مراجعة بكرة');
  await expect(stations(page).nth(2)).toContainText('اللي عليه الدور');
  await page.waitForTimeout(200);
  await road(page);
  await expect(page.getByRole('heading', { level: 2, name: lessons[0]!.concepts[2]! })).toBeVisible();
  await expect(stations(page).nth(1)).not.toContainText('أول مراجعة');
});

/** What lies on what, in the window as it is: names, stations, the moon, and the line of parts. */
const onEachOther = (page: Page, size: string) => page.evaluate((size) => {
    const box = (e: Element) => e.getBoundingClientRect();
    const names = [...document.querySelectorAll('.road-plate')].map((e) => ({ e, name: e.textContent.slice(0, 18), at: box(e) }));
    const bodies = [...document.querySelectorAll('.road-hit')].map((e) => { const b = box(e); return { of: e.closest('.road-station'), name: e.closest('.road-station')!.textContent.slice(0, 18), at: new DOMRect(b.x + b.width * 0.16, b.y + b.height * 0.08, b.width * 0.68, b.height * 0.84) }; });
    const lie = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
    const said: string[] = [];
    for (const [i, a] of names.entries()) {
      if (a.at.left < 7 || a.at.right > innerWidth - 7) said.push(`${a.name} leaves the window`);
      for (const b of names.slice(i + 1)) if (lie(a.at, b.at)) said.push(`${a.name} on ${b.name}`);
      for (const b of bodies) if (!b.of!.contains(a.e) && lie(a.at, b.at)) said.push(`${a.name} on the station ${b.name}`);
      const touch = getComputedStyle(a.e, '::before');
      if (a.at.height - parseFloat(touch.top) - parseFloat(touch.bottom) < 44) said.push(`${a.name} is ${a.at.height} high`);
    }
    if (document.documentElement.scrollWidth > innerWidth) said.push('the page scrolls sideways');
    // The line of parts under the title, beside the moon and never behind it.
    // In a place without a moon, what stands at the end of its road is as wide as that, and higher.
    const end = document.querySelector('.road-scene img:is([src*="moon"], [src*="goal"])')!, moon = box(end), goal = (end as HTMLImageElement).src.includes('goal'), [x, y, r] = [moon.x + moon.width / 2, moon.y + moon.height * 0.4125, moon.width * (goal ? 0.3 : 0.377)];
    const behind = [...document.querySelectorAll('.road-parts i')].map(box).filter((b) => Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom)) < r);
    if (behind.length > 0) said.push(`${behind.length} pieces of the line of parts are behind the ${goal ? 'end of the road' : 'moon'}`);
    const here = document.querySelector('[data-state=here] .road-plate')!, foot = document.querySelector('.road-card')!, floats = getComputedStyle(foot).position === 'fixed';
    if (floats && scrollY === 0 && document.documentElement.scrollHeight <= innerHeight + 1 && box(here).bottom > box(foot).top) said.push('the current station is under the card');
    return said.map((s) => `${size}: ${s}`);
}, size);
const WINDOWS = { phone: [[320, 568], [360, 640], [360, 800], [390, 844], [412, 915], [430, 932], [600, 960], [844, 390]], tablet: [[768, 1024], [820, 1180], [1000, 700], [1180, 820], [1024, 1366]], desktop: [[1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]] } as const;
async function inEveryWindow(page: Page) {
  const found: string[] = [];
  for (const [width, height] of WINDOWS[test.info().project.name as keyof typeof WINDOWS]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);
    found.push(...(await onEachOther(page, `${width}x${height}`)));
  }
  return found;
}

test('no name covers a station or another name, in every window, and a finger can press each of them', async ({ browser, baseURL }) => {
  const { page } = await learner(browser, baseURL!);
  await road(page);
  expect(await inEveryWindow(page)).toEqual([]);
});

test('nor in a long lesson with long names: the page is longer than the window, and opens at the learner’s own station', async ({ browser, baseURL }) => {
  const { page } = await learner(browser, baseURL!);
  const names = ['عاصفة البث', 'بروتوكول شجرة الامتداد السريع RSTP', 'Root Bridge', 'أدوار المنافذ في STP', 'حالات المنفذ', 'اختيار المسار الأقل تكلفة لحد الـRoot', 'BPDU Guard'];
  const states = ['done', 'done', 'done', 'now', 'left', 'left', 'left'];
  await page.route(/\/subjects\/[^/]+\/lessons$/, async (route) => {
    const response = await route.fetch();
    const [first, ...rest] = (await response.json()) as { states: string[] }[];
    // Every other lesson is over, so the moon is as large as it gets.
    const over = rest.map((l) => ({ ...l, states: l.states.map(() => 'done'), done: l.states.length, status: 'completed' }));
    await route.fulfill({ response, json: [{ ...first, title: 'ازاي الشبكة بتختار طريق واحد بس وتقفل الباقي', concepts: names, concept_ids: names.map(() => crypto.randomUUID()), states, done: 3 }, ...over] });
  });
  await road(page);
  await expect(stations(page)).toHaveCount(7);
  await expect(page.locator('[data-state=here] .road-plate')).toBeInViewport({ ratio: 1 });
  expect(await inEveryWindow(page)).toEqual([]);
});

test('a small window opens with the learner’s own station in sight, and a very low one with the button', async ({ browser, baseURL }) => {
  test.skip(!phone(), 'a window of a phone');
  const { page } = await learner(browser, baseURL!, { done: 0, due: 0 });
  await page.setViewportSize({ width: 360, height: 600 });
  await road(page);
  const card = await page.locator('.road-card').boundingBox();
  const here = await page.locator('[data-state=here] .road-plate').boundingBox();
  expect(here!.y).toBeGreaterThan(0);
  expect(here!.y + here!.height).toBeLessThanOrEqual(card!.y);
  await page.setViewportSize({ width: 844, height: 390 });
  await road(page);
  await expect(page.getByRole('button', { name: 'ابدأ', exact: true })).toBeInViewport({ ratio: 1 });
});

for (const mode of ['dark', 'light'] as const) test(`everything can be read and reached, ${mode === 'dark' ? 'by night' : 'by day'}`, async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const { page } = await learner(browser, baseURL!, { mode });
  const found: string[] = [];
  const look = async (what: string, where = '.road, nav') => { found.push(...(await axe(page)).map((v) => `${what}: ${v}`), ...(await faint(page, where)).map((v) => `${what}: ${v}`), ...(phone() ? (await small(page, where)).map((v) => `${what}, small: ${v}`) : [])); };
  await road(page);
  await look('the road');
  found.push(...(await covered(page)).map((v) => `with the keyboard: ${v}`));
  for (const state of ['fading', 'understood', 'here', 'not-yet']) {
    await page.locator(`.road-station[data-state=${state}] > button`).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('link', { name: 'اسأل عنها' })).toBeVisible();
    await page.waitForTimeout(350);
    await look(`the sheet of a station: ${state}`, 'dialog[open]');
    // The one that was touched stays in sight above it.
    const [name, sheet] = [await page.locator(`.road-station[data-state=${state}] .road-plate`).boundingBox(), await page.getByRole('dialog').boundingBox()];
    if (!wide() && name!.y + name!.height > sheet!.y) found.push(`${state}: its name is under the sheet`);
    if (name!.y < 0) found.push(`${state}: its name is above the window`);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await page.locator('.road-subject').click();
  await expect(page.getByRole('dialog', { name: 'دروس Switching' })).toBeVisible();
  await page.waitForTimeout(350);
  await look('the lessons', 'dialog[open]');
  await page.keyboard.press('Escape');
  await road(page, '/me');
  await expect(page.getByText('مستواك في')).toBeVisible();
  await look('the page of the learner');
  found.push(...(await covered(page)).map((v) => `the page of the learner, with the keyboard: ${v}`));
  expect(found).toEqual([]);
});

test('everything else is one press away from the page "Me", and each page stands whole in the new frame', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const { page } = await learner(browser, baseURL!);
  await road(page, '/me');
  const ways = await page.locator('.road-page a').evaluateAll((all) => all.map((a) => a.getAttribute('href')!));
  expect(ways.map((w) => w.split('?')[0])).toEqual(expect.arrayContaining(['/insights', '/plan', '/exams', '/mistakes', '/notes', '/ask', '/studio', '/focus', '/settings']));
  const found: string[] = [];
  page.on('pageerror', (e) => found.push(`an error: ${e.message}`));
  for (const to of [...ways, '/review', '/library']) {
    if (to === '/review' || to === '/library') await page.locator(`:is(.road-bar, .road-side) a[href="${to}"]`).click({ timeout: 8000 });
    else { await road(page, '/me'); await page.locator(`.road-page a[href="${to}"]`).click({ timeout: 8000 }); }
    await expect(page).toHaveURL(new RegExp(to.split('?')[0]!));
    await expect(page.locator('main h1').first(), to).toBeVisible();
    await page.waitForLoadState('networkidle');
    // The bar stands under the page, or beside it, and says where one is. A page for work without interruption has none.
    const bar = page.locator('.road-bar:visible, .road-side:visible');
    if (await bar.count()) await expect(bar.locator('[aria-current=page]'), to).toHaveCount(1);
    else expect(to).toMatch(/focus/);
    // What is further down gets its own height when it is about to be seen, so the page is walked through first.
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 60)); } scrollTo(0, 0); });
    await expect(page.locator('.breathe')).toHaveCount(0);
    found.push(...(await covered(page)).map((v) => `${to}: ${v}`));
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) found.push(`${to} scrolls sideways by ${over}px`);
  }
  // The search opens over the page, and leads back to it.
  await road(page, '/me');
  await page.getByRole('button', { name: 'دوّر في كل حاجة' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(found).toEqual([]);
});

test('letters twice as large, and a window of 320 px: nothing is cut, and nothing lies on anything', async ({ browser, baseURL }) => {
  const { page } = await learner(browser, baseURL!);
  await road(page);
  expect(await squeezed(page, phone())).toEqual([]);
  // The name of the subject is a button, with its arrow, beside the bell.
  const beside = () => page.evaluate(() => { const [name, bell] = ['.road-subject', '.road-bell'].map((e) => document.querySelector(e)!.getBoundingClientRect()); return Math.max(bell!.left - name!.right, name!.left - bell!.right); });
  if (phone()) for (const letters of ['100%', '150%', '200%']) for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate((l) => { document.documentElement.style.fontSize = l; }, letters);
    expect(await beside(), `between the subject and the bell at ${width} px, letters ${letters}`).toBeGreaterThanOrEqual(0);
  }
  await road(page, '/me');
  expect(await squeezed(page, phone())).toEqual([]);
});

test('with the keyboard alone: what to do first, then the stations from the first on, and back to where one was', async ({ browser, baseURL }) => {
  const { page, lessons } = await learner(browser, baseURL!);
  await road(page);
  const order: string[] = [];
  const name = () => page.evaluate(() => (document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '').trim());
  for (let i = 0; i < 24; i += 1) { await page.keyboard.press('Tab'); order.push(await name()); }
  const at = (what: string) => order.findIndex((o) => o.includes(what));
  const all = [at('Switching'), at('ابدأ'), order.findIndex((o) => o.startsWith('راجع')), ...lessons[0]!.concepts.map((c, i) => order.findIndex((o) => o.startsWith(c) && o.endsWith(`${['١', '٢', '٣', '٤'][i]} من ٤`))), at('الامتحان')];
  expect(all.every((n) => n >= 0), order.join(' | ')).toBe(true);
  expect(all).toEqual([...all].sort((a, b) => a - b));
  const second = stations(page).nth(1);
  await second.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: lessons[0]!.concepts[1]! })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(second).toBeFocused();
});

test('the pictures are really there, and light: one world, and no more than a screen needs', async ({ browser, baseURL }) => {
  const { who, page } = await learner(browser, baseURL!);
  // Without the service worker, which would answer for the network.
  const context = await browser.newContext({ baseURL: baseURL!, storageState: await who.page.context().storageState(), serviceWorkers: 'block', viewport: page.viewportSize()!, reducedMotion: 'reduce' });
  const fresh = await context.newPage();
  await fresh.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  const weights = new Map<string, number>(), asked: string[] = [];
  fresh.on('request', (r) => asked.push(new URL(r.url()).pathname));
  fresh.on('response', async (r) => { if (r.url().includes('/worlds/')) weights.set(r.url(), (await r.body()).length); });
  await road(fresh);
  // The first visit of a browser that nobody is known to begins with the way in. From the second on it is this page.
  asked.length = 0;
  await road(fresh);
  // The page that was there before is not fetched beside it, and what this one needs is asked for before its code runs.
  expect(asked.filter((path) => /^\/objects\/today\/|\/today-|\/home-view-|^\/objects\/leaves/.test(path))).toEqual([]);
  expect(await fresh.evaluate(() => [...document.querySelectorAll('link[rel=modulepreload], link[rel=preload]')].map((l) => l.getAttribute('href')!).filter((h) => /\/frame-|\/worlds\/|baloo/.test(h)).length)).toBeGreaterThanOrEqual(3);
  // Its answers too, once each and in the same breath: what the lessons are of is remembered, and nothing waits for the code or for each other.
  const together = await fresh.evaluate(() => { const of = (path: string) => performance.getEntriesByType('resource').filter((r) => new URL(r.name).pathname.endsWith(path)), [home] = of('/home'); return ['/reviews/queue', '/lessons'].map((path) => `${path} ${of(path).length} ${of(path)[0]!.startTime - home!.startTime < 20 ? 'together' : 'later'}`); });
  expect(together).toEqual(['/reviews/queue 1 together', '/lessons 1 together']);
  const drawn = await fresh.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.road img')].map((i) => i.src));
  expect(new Set(drawn).size).toBe(6);
  expect(await missing(fresh)).toEqual([]);
  expect([...weights.keys()].every((url) => url.includes('/worlds/switching/'))).toBe(true);
  expect([...weights.values()].reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(120 * 1024);
  // One ground, the one that this window needs: what is asked for before the code is what the code asks for.
  expect([...weights.keys()].filter((url) => /\/(phone|computer)\./.test(url)).length).toBe(1);
  // Not only their names: the moon is light, and the sky above it is dark.
  const moon = await fresh.locator('.road-exam .road-hit').boundingBox();
  const [x, y] = [moon!.x + moon!.width / 2, moon!.y + moon!.height * 0.42];
  expect(await lightAt(fresh, x, y)).toBeGreaterThan(170);
  expect(await lightAt(fresh, 6, 60)).toBeLessThan(60);
  await context.close();
});

/** The six subjects of the second term, and the place that was drawn for each. */
const PLACES = { kab: 'market', linux: 'canopy', 'advanced-databases': 'harbour', wan: 'space', 'applied-labs': 'robots', 'office-apps': 'hive' };
test('each subject of this term has a place of its own: its pictures are there and light, nothing lies on anything, and everything can be read', async ({ browser, baseURL }) => {
  test.setTimeout(240_000);
  const who = await Person.create(browser, baseURL!, { still: true });
  await who.patch('/me/preferences', { mode: 'light', locale: 'ar', daylight: 'steady' });
  const context = await browser.newContext({ baseURL: baseURL!, storageState: await who.page.context().storageState(), serviceWorkers: 'block', viewport: size(), reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('ascend.road', 'open'));
  let weights = new Map<string, number>();
  page.on('response', async (r) => { if (r.url().includes('/worlds/')) weights.set(new URL(r.url()).pathname, await r.body().then((b) => b.length, () => 0)); });
  const found: string[] = [];
  for (const [slug, place] of Object.entries(PLACES)) {
    const { id } = await who.post<{ id: string }>(`/starters/${slug}`);
    await page.goto('/');
    await page.evaluate(([of, at]) => { localStorage.setItem('ascend.road.of', of!); localStorage.setItem('ascend.road.in', at!); }, [id, place]);
    weights = new Map();
    await road(page);
    await expect(page.locator('.road')).toHaveAttribute('data-world', place);
    await expect(page.locator('nav[data-world]').first()).toHaveAttribute('data-world', place);
    const say = (all: string[], what = '') => found.push(...all.map((one) => `${place}${what}: ${one}`));
    say(await missing(page) as string[], ', not there');
    say([...weights.keys()].filter((path) => !path.startsWith(`/worlds/${place}/`)), ', of another place');
    const heavy = [...weights.values()].reduce((a, b) => a + b, 0) / 1024;
    if (heavy > (phone() ? 100 : 130)) say([`${heavy.toFixed(0)} KB of pictures`]);
    const windows = WINDOWS[test.info().project.name as keyof typeof WINDOWS];
    for (const [width, height] of [windows[0]!, windows.at(-1)!, [size().width, size().height]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(120); say(await onEachOther(page, `${width}x${height}`)); }
    for (const mode of ['light', 'dark']) {
      // The colours are on their way for a moment, and what is half way is no colour of the page.
      await page.evaluate(async (m) => {
        document.documentElement.dataset.mode = m;
        await new Promise(requestAnimationFrame);
        await Promise.allSettled(document.getAnimations().filter((one) => one instanceof CSSTransition).map((one) => one.finished));
      }, mode);
      say(await axe(page), `, ${mode}`);
      say((await faint(page, '.road, nav')).map(String), `, ${mode}`);
      if (phone()) say((await small(page, '.road, nav')).map(String), `, ${mode}, small`);
    }
  }
  expect(found).toEqual([]);
  await context.close();
});

/** Pictures of the road that are not there, by their addresses. */
const missing = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.road img')].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')));

test('it also stands without a network, with what this device saw last, and a review there lights the station again', async ({ browser, baseURL }) => {
  const { page, lessons } = await learner(browser, baseURL!);
  await road(page);
  await serviceWorkerReady(page);
  await road(page);
  const said = await stations(page).allTextContents();
  expect(said[0]).toContain('نورها بيخفت');
  // The cards of two days lie on the device now, and nobody has opened the review.
  await expect.poll(() => page.evaluate(() => new Promise<boolean>((done) => { const db = indexedDB.open('ascend-device'); db.onsuccess = () => { const all = db.result.transaction('kv').objectStore('kv').getAllKeys(); all.onsuccess = () => { done(all.result.some((k) => String(k).endsWith('reviews.pack'))); db.result.close(); }; }; }))).toBe(true);
  await page.waitForLoadState('networkidle');

  await page.context().setOffline(true);
  await page.reload();
  await expect(stations(page)).toHaveCount(4);
  expect(await stations(page).allTextContents()).toEqual(said);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lessons[0]!.title);
  await expect(page.getByText(/من غير نت|مفيش نت|أوفلاين/).first()).toBeVisible();
  await expect.poll(() => missing(page)).toEqual([]);

  await page.getByRole('link', { name: /^راجع/ }).click();
  await page.getByRole('button', { name: 'قلتها في سري، ورّيني' }).click();
  await page.getByRole('button', { name: /^عارفها/ }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'الطريق' }).click();
  await expect(stations(page).first()).toContainText('فهمتها');
  await expect.poll(() => missing(page)).toEqual([]);
  await page.context().setOffline(false);
});

test('in English all of it is turned round, and Arabic and English stand in one line in their own order', async ({ browser, baseURL }) => {
  const { page } = await learner(browser, baseURL!, { locale: 'en' });
  await road(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.getByText('2 parts of 4 done')).toBeVisible();
  const [title, exam] = [await page.getByRole('heading', { level: 1 }).boundingBox(), await page.getByRole('link', { name: /The exam/ }).boundingBox()];
  expect(title!.x).toBeLessThan(exam!.x + exam!.width);
  const sides = await page.evaluate(() => [...document.querySelectorAll('.road-station[data-side=l] .road-hit')].map((e) => e.getBoundingClientRect().x > e.closest('.road-station')!.querySelector('.road-plate')!.getBoundingClientRect().x));
  expect(sides.every(Boolean)).toBe(true);
  expect(await axe(page)).toEqual([]);
});

test('nothing moves for somebody who asked for stillness, and nothing jumps while the answers come', async ({ browser, baseURL }) => {
  const { who, page } = await learner(browser, baseURL!);
  const context = await browser.newContext({ baseURL: baseURL!, storageState: await who.page.context().storageState(), serviceWorkers: 'block', viewport: page.viewportSize()!, reducedMotion: 'reduce' });
  const slow = await context.newPage();
  await slow.addInitScript(() => {
    localStorage.setItem('ascend.road', 'open');
    (window as unknown as { __by: number }).__by = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) (window as unknown as { __by: number }).__by += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  await slow.route('**/api/v1/**', async (route) => { const turn = route.request().url().length % 5; await new Promise((done) => setTimeout(done, 150 + turn * 170)); await route.continue().catch(() => undefined); });
  await road(slow);
  await slow.waitForTimeout(300);
  expect(await slow.evaluate(() => (window as unknown as { __by: number }).__by)).toBeLessThan(0.1);
  // A light that comes or goes in its own place is no movement.
  const moving = () => slow.evaluate(() => document.getAnimations()
    .filter((a) => a.playState === 'running' && Number(a.effect?.getComputedTiming().duration) > 20 && (a.effect as KeyframeEffect).getKeyframes().some((k) => Object.keys(k).some((p) => !/^(offset|computedOffset|easing|composite|opacity|fill|stroke|\w*[cC]olor)$/.test(p))))
    .map((a) => (a as CSSTransition).transitionProperty ?? (a as CSSAnimation).animationName));
  expect(await moving()).toEqual([]);
  // Nor when a station is touched: its sheet is there, and the road stands where it has to, at once.
  await stations(slow).nth(1).evaluate((e: HTMLElement) => { e.click(); });
  await expect(slow.getByRole('dialog')).toBeVisible();
  expect(await moving()).toEqual([]);
  await context.close();
});
