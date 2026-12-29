/** Today as an open book under the plant at the window: where everything stands in windows of every shape, that the photograph is really there, and that every word on it can be read. */
import { expect, type Browser, type Page } from '@playwright/test';
import { covered } from './covered';
import { dayIn, Person, serviceWorkerReady, withDueCards } from './helpers';
import { faint, lightAt, small, wrong } from './looked';
import { test } from './pages';
import { squeezed } from './squeezed';

const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];
const phone = () => test.info().project.name === 'phone';

/** Somebody with a lesson that is open, cards that wait, an exam and a plan. */
async function busy(browser: Browser, baseURL: string) {
  const learner = await Person.create(browser, baseURL, { still: true });
  await withDueCards(learner, 'switching');
  const [subject] = await learner.get<{ id: string }[]>('/subjects');
  const lessons = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject!.id}/lessons`);
  await learner.post(`/lessons/${lessons.find((l) => l.title.includes('STP'))!.id}/sessions`);
  await learner.post('/milestones', { subject_id: subject!.id, title: 'امتحان Switching', day: dayIn(7) });
  await learner.post('/plan/rebuild');
  return learner;
}
const open = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('.sun-book:not(.sun-blank)')).toBeVisible();
  await expect.poll(() => page.locator('.sun-view img').evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0 && getComputedStyle(e).opacity === '1')).toBe(true);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
};

/**
 * What stands in the wrong place. The numbers are the camera's (art/scenes/plant.py), in parts of the width of its view: the
 * top of the glass, its right edge and that of its tray, and where the slab under it begins and ends. In an `odd` window, such
 * as a phone on its side, the words may need more room than the plant: there may be plain wall above it, and table before the book.
 */
const astray = (page: Page, odd = false) => page.evaluate((odd) => {
  const at = (s: string) => document.querySelector(s)!.getBoundingClientRect();
  const lines = (s: string) => { const r = document.createRange(); r.selectNodeContents(document.querySelector(s)!); return r.getBoundingClientRect(); };
  const [picture, view, book, act, words] = [at('.sun-view img'), at('.sun-view'), at('.sun-book'), at('.sun-act > *'), lines('.sun-words')];
  const [across, out] = [document.documentElement.clientWidth, [] as string[]];
  const near = (what: string, is: number, from: number, to: number) => { if (is < from || is > to) out.push(`${what} is at ${Math.round(is)}, and not between ${Math.round(from)} and ${Math.round(to)}`); };
  if (document.documentElement.scrollWidth > across) out.push(`the page is ${document.documentElement.scrollWidth} wide in a window of ${across}`);
  if (view.left > 0.5 || view.right < across - 0.5) out.push(`the window ends at ${view.left} and ${view.right}`);
  if (picture.left > view.left + 0.5 || picture.right < view.right - 0.5) out.push(`the photograph ends at ${Math.round(picture.left)} and ${Math.round(picture.right)} in ${across}`);
  if (!odd && picture.top > view.top + 0.5) out.push(`the wall ends ${Math.round(picture.top - view.top)} under the top`);
  const shape = document.querySelector<HTMLElement>('.sun')!.dataset.shape;
  if (shape === 'tall') {
    const unit = picture.width / 1.8;
    const from = picture.bottom - unit * (800 / 390); // the top edge of the photograph, which has 120 of wall above the camera's own view
    if (words.bottom > from + unit * (0.716 + 120 / 390) + 1) out.push(`the words end at ${Math.round(words.bottom)}, the glass begins at ${Math.round(from + unit * 1.0237)}`);
    near('the paper', at('.sun-act').top, from + unit * (1.54 + 120 / 390), from + unit * (1.676 + 120 / 390));
  } else {
    const unit = picture.width / 1.4583; const rtl = document.dir === 'rtl';
    const tray = rtl ? picture.left + unit * 0.345 : picture.right - unit * 0.345;
    if (rtl ? Math.min(words.left, act.left) < tray : Math.max(words.right, act.right) > tray) out.push(`the words reach ${Math.round(rtl ? words.left : words.right)}, the tray ${Math.round(tray)}`);
    near('the book', book.top, picture.top + unit * 0.455, odd ? Infinity : picture.top + unit * 0.529);
  }
  if (act.bottom > book.top + 1) out.push(`the button ends at ${Math.round(act.bottom)}, the book begins at ${Math.round(book.top)}`);
  if (act.top < words.bottom) out.push('the button lies on the words');
  return out;
}, odd);
/** What waits today, and the step above it, is seen before anyone scrolls, above the bar that floats there. */
const late = (page: Page) => page.evaluate(() => {
  const bar = [...document.querySelectorAll('[data-dock]')].find((e) => e.checkVisibility())?.getBoundingClientRect().top ?? innerHeight;
  return [...document.querySelectorAll('.sun-words h2, .sun-words p, .sun-act > *, .sun-waits a')].filter((e) => { const r = e.getBoundingClientRect(); return r.top < 0 || r.bottom > bar; }).map((e) => `"${e.textContent}" ends at ${Math.round(e.getBoundingClientRect().bottom)} of ${Math.round(bar)}`);
});

const WINDOWS = {
  phone: [[390, 844], [390, 664], [412, 732], [375, 667], [360, 640], [360, 800], [430, 932], [320, 640]],
  desktop: [[1440, 900], [1366, 650], [1366, 768], [1536, 730], [1280, 720], [1920, 950], [2560, 1300], [1024, 768]],
} as const;
const ODD = { phone: [[320, 568], [600, 960], [740, 360]], desktop: [[3440, 1300], [1024, 1366], [1360, 420], [1120, 2000]] } as const;

test('the words, the plant and the book stand in their places in windows of every shape, and what waits is in the first one', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await busy(browser, baseURL!);
  const { page } = learner;
  const which = phone() ? 'phone' : 'desktop';
  for (const locale of ['ar', 'en']) {
    await page.setViewportSize({ width: WINDOWS[which][0][0], height: WINDOWS[which][0][1] });
    await learner.patch('/me/preferences', { locale });
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    for (const [width, height] of [...WINDOWS[which], ...ODD[which]]) {
      const usual = WINDOWS[which].some((w) => w[0] === width && w[1] === height);
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect.soft(await astray(page, !usual), `${locale} ${width} x ${height}`).toEqual([]);
      if (usual) expect.soft(await late(page), `${locale} ${width} x ${height}`).toEqual([]);
    }
  }
});

test('a line of what waits that needs two, in the evening or for an exam of a long name, takes its room from the plant', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  test.skip(!phone(), 'beside the plant there is room for every line');
  const learner = await busy(browser, baseURL!);
  const { page } = learner;
  const [subject] = await learner.get<{ id: string }[]>('/subjects');
  // No hour of today is free any more, as on every evening. The hours are those of yesterday's weekday, so it is so at any time of
  // the day: whoever has set no hours at all has two of them in the evening.
  const yesterday = (new Date(`${dayIn(0)}T12:00:00Z`).getUTCDay() + 5) % 7;
  await learner.put('/availability', { windows: [{ weekday: yesterday, start_minute: 1080, end_minute: 1200 }] });
  await learner.post('/plan/rebuild');
  for (const exam of [null, 'امتحان Computer Services النهائي']) {
    if (exam) await learner.post('/milestones', { subject_id: subject!.id, title: exam, day: dayIn(3) });
    for (const locale of ['ar', 'en']) {
      await learner.patch('/me/preferences', { locale });
      await open(page);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('.sun-waits')).toContainText(locale === 'ar' ? 'مفيش خطة' : 'Nothing planned');
      if (exam) await expect(page.locator('.sun-waits')).toContainText(exam);
      for (const [width, height] of WINDOWS.phone) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        expect.soft(await astray(page), `${locale} ${width} x ${height} ${exam ?? ''}`).toEqual([]);
        expect.soft(await late(page), `${locale} ${width} x ${height} ${exam ?? ''}`).toEqual([]);
      }
    }
  }
});

test('a long name takes its room from the plant, and not from what waits', async ({ browser, baseURL }) => {
  test.skip(!phone(), 'on a wide page the words stand beside the plant');
  const learner = await busy(browser, baseURL!);
  const { page } = learner;
  for (const name of ['مقدمة في تنظيم الحاسبات ومعمارية المعالجات الدقيقة والذاكرة', 'Introduction to Spanning Tree Protocol and Redundant Links']) {
    await page.route('**/api/v1/home', async (route) => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replaceAll('منع الحلقات: STP', name) }); });
    await open(page);
    await expect(page.getByRole('heading', { name })).toBeVisible();
    for (const [width, height] of [[390, 844], [412, 915], [430, 932]] as const) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect.soft([...await astray(page), ...await late(page)], `${name.slice(0, 12)} ${width} x ${height}`).toEqual([]);
    }
    await page.unroute('**/api/v1/home');
  }
});

test('at 320 px and in letters twice as large every word is whole and has its room, and on a phone the button is not pushed out of the first window', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await busy(browser, baseURL!);
  const { page } = learner;
  await learner.post('/starters/computer-services');
  await learner.post('/subjects', { title: 'مقدمة في تنظيم الحاسبات والشبكات Introduction to Networks' });
  for (const locale of ['ar', 'en']) {
    await learner.patch('/me/preferences', { locale });
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    expect.soft(await squeezed(page), locale).toEqual([]);
    if (!phone()) continue;
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; scrollTo(0, 0); });
    const { button, bar } = await page.evaluate(() => ({ button: document.querySelector('.sun-act > *')!.getBoundingClientRect().bottom, bar: document.querySelector('[data-dock]')!.getBoundingClientRect().top }));
    expect.soft(button, `${locale}: the button, above the bar at ${Math.round(bar)}`).toBeLessThanOrEqual(bar);
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  }
});

test('the photograph is really there, once, and asked for before the code of the app', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  await learner.patch('/me/preferences', { mode: 'light' });
  await open(learner.page);
  const context = await browser.newContext({ baseURL: baseURL!, storageState: await learner.page.context().storageState(), serviceWorkers: 'block', reducedMotion: 'reduce', viewport: learner.page.viewportSize() });
  const page = await context.newPage();
  const asked: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/objects/today/')) asked.push(new URL(r.url()).pathname); });
  let arrive = () => {};
  const held = new Promise<void>((done) => { arrive = done; });
  await page.route('**/assets/index-*.js', async (route) => { await held; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  const name = `/objects/today/sage-whiskers-${phone() ? 'tall' : 'wide'}.avif`;
  await expect.poll(() => asked).toEqual([name]);
  arrive();
  await expect(page.locator('.sun-book:not(.sun-blank)')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(asked, 'the page itself asks for the same file').toEqual([name]);
  // It had come before the words, so it was there with them. Only one that comes late comes up slowly.
  await expect(page.locator('.sun-view img')).toHaveAttribute('data-here', 'now');
  // The leaves are dark on a light wall. An empty wall would be as light everywhere.
  const spot = async (x: number, y: number) => { const at = await page.locator('.sun-view img').evaluate((e, [x, y, wide]) => { const r = e.getBoundingClientRect(); const unit = r.width / (wide ? 1.4583 : 1.8); return [r.left + (wide ? x! : x! + 0.4) * unit, r.top + (wide ? y! : y! + 120 / 390) * unit]; }, [x, y, phone() ? 0 : 1] as const); return lightAt(page, at[0]!, at[1]!); };
  const [leaf, wall] = phone() ? [await spot(0.456, 0.93), await spot(0.1, 0.9)] : [await spot(0.2, 0.152), await spot(0.5, 0.06)];
  expect(wall - leaf).toBeGreaterThan(70);
  await context.close();
});

test('what Today is made of is asked for before the app is here, and once: the code, its style and the photograph', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  await open(learner.page);
  const context = await browser.newContext({ baseURL: baseURL!, storageState: await learner.page.context().storageState(), serviceWorkers: 'block', reducedMotion: 'reduce', viewport: learner.page.viewportSize() });
  const page = await context.newPage();
  const asked: string[] = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  let arrive = () => {};
  const held = new Promise<void>((done) => { arrive = done; });
  await page.route('**/assets/index-*.js', async (route) => { await held; await route.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  const early = [/\/assets\/shell-.*\.js$/, /\/assets\/home-.*\.js$/, /\/assets\/home-.*\.css$/, /\/objects\/today\//, /\/api\/v1\/home$/];
  for (const what of early) await expect.poll(() => asked.filter((path) => what.test(path)).length, { message: String(what) }).toBe(1);
  arrive();
  await expect(page.locator('.sun-book:not(.sun-blank)')).toBeVisible();
  await page.waitForLoadState('networkidle');
  for (const what of early) expect(asked.filter((path) => what.test(path)), String(what)).toHaveLength(1);
  // The shadow of leaves on the walls of the other pages is not seen here.
  expect(asked.filter((path) => path.includes('leaves'))).toEqual([]);
  await context.close();
});

test('at every width the photograph that is asked for early is the one that the page shows, and no other', async ({ browser, baseURL }) => {
  test.skip(phone(), 'the windows between a phone and a tablet are set here');
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  await open(learner.page);
  const storageState = await learner.page.context().storageState();
  const seen: Record<number, string[]> = {};
  // A phone that is opened like a book has 673, and at 692 the page has room for both side by side.
  for (const width of [600, 640, 673, 691, 692, 768, 1024]) {
    const context = await browser.newContext({ baseURL: baseURL!, storageState, serviceWorkers: 'block', reducedMotion: 'reduce', viewport: { width, height: 900 } });
    const page = await context.newPage();
    const asked = seen[width] = [] as string[];
    page.on('request', (r) => { const name = /\/objects\/today\/[a-z-]+?-(tall|wide)/.exec(r.url()); if (name) asked.push(name[1]!); });
    await open(page);
    await page.waitForLoadState('networkidle');
    await context.close();
  }
  expect(seen).toEqual({ 600: ['tall'], 640: ['tall'], 673: ['tall'], 691: ['tall'], 692: ['wide'], 768: ['wide'], 1024: ['wide'] });
});

/** Every word of Today that is too faint for what is drawn behind it, one window of the page after the other. */
const faintBelow = async (page: Page) => {
  const [found, looked] = [new Set<string>(), [] as number[]];
  const [page_, window_] = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]);
  for (let top = 0; top < page_!; top += window_! * 0.7) {
    looked.push(await page.evaluate((top) => { scrollTo({ top, behavior: 'instant' }); return scrollY; }, top));
    for (const words of await faint(page, '.sun')) found.add(words);
  }
  // And none was left out: each line stood above the bar in one of these windows.
  for (const words of await page.evaluate((looked) => {
    const foot = [...document.querySelectorAll('[data-dock]')].find((e) => e.checkVisibility())?.getBoundingClientRect().top ?? innerHeight;
    const [walk, out] = [document.createTreeWalker(document.querySelector('.sun')!, NodeFilter.SHOW_TEXT), [] as string[]];
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent?.trim() || n.parentElement!.closest('.sr-only') || !n.parentElement!.checkVisibility()) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (!looked.some((at) => r.top + scrollY >= at && r.bottom + scrollY <= at + foot)) out.push(`never looked at: "${n.textContent.trim().slice(0, 32)}"`);
    }
    return out;
  }, looked)) found.add(words);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  return [...found];
};

test('every word on the wall and on the paper can be read, in every room, by day and by night', async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const learner = await busy(browser, baseURL!);
  const { page } = learner;
  for (const theme of ROOMS) for (const mode of ['light', 'dark']) {
    await learner.patch('/me/preferences', { theme, mode });
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
    expect.soft(await faintBelow(page), `${theme} ${mode}`).toEqual([]);
    expect.soft(await wrong(page), `${theme} ${mode}`).toEqual([]);
  }
  expect.soft(await covered(page)).toEqual([]);
  if (phone()) expect(await small(page, '.sun')).toEqual([]);
});

test('without the photograph the words still stand on a wall that they can be read on', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await learner.post('/starters/switching');
  await page.context().route('**/objects/today/**', (route) => route.abort());
  for (const mode of ['light', 'dark']) {
    await learner.patch('/me/preferences', { mode });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
    await expect(page.locator('.sun-book:not(.sun-blank)')).toBeVisible();
    expect(await faint(page, '.sun-top'), mode).toEqual([]);
  }
});

test('without a network the plant is still at the window', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await learner.post('/starters/switching');
  await page.goto('/');
  await serviceWorkerReady(page);
  await page.reload();
  await open(page);
  await page.context().setOffline(true);
  await page.reload();
  await expect(page.getByText('مفيش نت دلوقتي')).toBeVisible();
  await expect.poll(() => page.locator('.sun-view img').evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
  expect(await astray(page)).toEqual([]);
  await page.context().setOffline(false);
});

test('a drop is as full as its day was, from its foot up', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await learner.post('/starters/switching');
  await learner.patch('/me/preferences', { mode: 'light' });
  // A seventh of the goal, half of that, and nothing.
  await page.route('**/api/v1/home', async (route) => {
    const response = await route.fetch(); const home = await response.json() as { week: { goal_minutes: number; done_minutes: number; days: { minutes: number }[] } };
    home.week.days.forEach((d, i) => { d.minutes = (home.week.goal_minutes / 7) * [1, 0.5, 0, 1, 0.5, 0, 1][i]!; });
    home.week.done_minutes = home.week.goal_minutes;
    await route.fulfill({ response, json: home });
  });
  await open(page);
  const drops = page.locator('.sun-drops svg');
  await drops.first().scrollIntoViewIfNeeded();
  const paper = await lightAt(page, ...await drops.nth(2).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.65] as [number, number]; }));
  /** Whether there is water at this height of a drop, from its foot (0) to its tip (1), and at both of its sides where it is wide. */
  const wet = async (n: number, height: number, side = 0) => { const at = await drops.nth(n).evaluate((e, [h, s]) => { const r = e.getBoundingClientRect(); return [r.left + r.width * (0.5 + s!), r.bottom - r.height * h!] as [number, number]; }, [height, side]); return paper - await lightAt(page, ...at) > 40; };
  const heights = [0.18, 0.4, 0.68];
  const seen = [];
  for (const n of [0, 1, 2]) seen.push(await Promise.all(heights.map((h) => wet(n, h))));
  expect(seen).toEqual([[true, true, true], [true, true, false], [false, false, false]]);
  // Water fills its glass from side to side.
  for (const side of [-0.24, 0.24]) expect(await wet(1, 0.4, side), `half a drop at ${side}`).toBe(true);
});
