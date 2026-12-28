/** Nothing that is being read moves because something else arrived. */
import { expect, type Browser, type Page } from '@playwright/test';
import { passTime, Person, withDueCards } from './helpers';
import { test } from './pages';

declare global { interface Window { __moved: { by: number; what: string }[] } }
/** The limit of a good page: https://web.dev/articles/cls. */
const LIMIT = 0.1;
const GROUPS = {
  'today and studying': ['today', 'study', 'session', 'in-lab', 'computer', 'practice', 'focus', 'review', 'palace', 'plan', 'mistakes'],
  'the library and the studio': ['library', 'lessons', 'patterns', 'map', 'bank', 'studio', 'simulation', 'code', 'lab'],
  'exams, notes and answers': ['exams', 'result', 'readiness', 'notes', 'note', 'report', 'ask', 'talk', 'insights'],
  'settings and classes': ['classes', 'settings', 'settings-study', 'settings-account', 'settings-data', 'missing'],
};

/** The same person in a window without a service worker, where every answer takes its own time, always the same. */
async function slowly(browser: Browser, from: Page, baseURL: string) {
  const context = await browser.newContext({ baseURL, storageState: await from.context().storageState(), serviceWorkers: 'block', reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    window.__moved = [];
    const name = (n: Node | null) => { const e = n instanceof Element ? n : n?.parentElement; return e ? `${e.nodeName.toLowerCase()}.${(e.getAttribute('class') ?? '').split(' ').slice(0, 2).join('.')}` : 'gone'; };
    new PerformanceObserver((list) => { for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources: { node: Node | null; previousRect: DOMRect; currentRect: DOMRect }[] })[]) if (!e.hadRecentInput) window.__moved.push({ by: e.value, what: e.sources.slice(0, 2).map((s) => `${name(s.node)} ${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}`).join(', ') }); }).observe({ type: 'layout-shift', buffered: true });
  });
  const page = await context.newPage();
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const turn = [...path.replace(/[0-9a-f-]{36}/g, '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) % 4;
    await new Promise((done) => setTimeout(done, 120 + turn * 190));
    await route.continue().catch(() => undefined);
  });
  return page;
}

async function jumps(page: Page, paths: Record<string, string>, names: string[]) {
  const found: string[] = [];
  for (const name of names) {
    await page.goto(paths[name]!);
    await page.waitForLoadState('networkidle');
    // Charts and previews further down wait until they are about to be seen.
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.breathe')].filter((e) => { const at = e.getBoundingClientRect(); return at.top < innerHeight && at.bottom > 0; }).length), { message: name }).toBe(0);
    const moved = await page.evaluate(() => window.__moved);
    const total = moved.reduce((n, m) => n + m.by, 0);
    if (process.env.ASCEND_SHOW) console.log(`${name.padEnd(18)} ${total.toFixed(3)}  ${moved.filter((m) => m.by > 0.004).map((m) => `${m.by.toFixed(3)} ${m.what}`).join(' | ')}`);
    if (total >= LIMIT) found.push(`${name} ${total.toFixed(3)}: ${moved.map((m) => m.what).join(' | ')}`);
  }
  return found;
}

for (const [group, names] of Object.entries(GROUPS)) test(`nothing jumps while a page fills: ${group}`, async ({ people, browser, baseURL }) => {
  test.setTimeout(90_000);
  const page = await slowly(browser, people.learner.page, baseURL!);
  expect(await jumps(page, people.learnerPages, names)).toEqual([]);
});

test('nothing jumps while a page fills: a question in the lab, and a card on its sheet', async ({ people, browser, baseURL }) => {
  const asks = await slowly(browser, people.pupil.page, baseURL!);
  expect(await jumps(asks, people.pupilPages, Object.keys(people.pupilPages))).toEqual([]);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const page = await slowly(browser, learner.page, baseURL!);
  expect(await jumps(page, { desk: '/review' }, ['desk'])).toEqual([]);
  await expect(page.locator('.desk-sheet')).toBeVisible();
});

test('nothing jumps while a page fills: a teacher', async ({ people, browser, baseURL }) => {
  const page = await slowly(browser, people.teacher.page, baseURL!);
  expect(await jumps(page, people.teacherPages, Object.keys(people.teacherPages))).toEqual([]);
});

test('nothing jumps while a page fills: a plan of somebody who missed three things', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  await learner.put('/availability', { windows: Array.from({ length: 7 }, (_, weekday) => ({ weekday, start_minute: 540, end_minute: 1430 })) });
  await learner.post('/plan/rebuild');
  const { days } = await learner.get<{ days: { blocks: { id: string; kind: string }[] }[] }>('/plan?days=14');
  for (const [i, b] of days.flatMap((d) => d.blocks).filter((x) => x.kind === 'learn').slice(0, 3).entries()) await passTime(learner, 'update plan_blocks set day = current_date - cast(:back as int) where user_id = :u and id = cast(:id as uuid)', { back: i + 1, id: b.id });
  const page = await slowly(browser, learner.page, baseURL!);
  expect(await jumps(page, { plan: '/plan' }, ['plan'])).toEqual([]);
  // What was missed is offered first on the page, so it is what would push the rest down.
  await expect(page.getByRole('region', { name: 'فاتتك ٣ جلسات' }).getByRole('listitem')).toHaveCount(3);
});

/** Opens a page while one answer of the server is held back. What stood there before it came has to stand there after it. The map is
 * measured out of sight before it is put in its place, so only what can be seen counts. */
async function held(page: Page, path: string, late: string) {
  let go!: () => void;
  const gate = new Promise<void>((done) => { go = done; });
  const own = (url: string) => new URL(url).pathname.replace(/[0-9a-f-]{36}/g, '{id}').replace('/api/v1', '');
  await page.route('**/api/v1/**', async (route) => { if (own(route.request().url()) === late) await gate; await route.continue().catch(() => undefined); });
  await page.goto(path);
  await page.waitForTimeout(500);
  await page.evaluate(() => document.fonts.ready.then(() => { const at = [...document.querySelectorAll('#main :is(h1, h2, h3, li, a, button, textarea, select)')].filter((e) => e.getBoundingClientRect().height > 0 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((e) => [e, e.getBoundingClientRect().top] as const); Object.assign(window, { __at: at }); }));
  const came = page.waitForResponse((r) => own(r.url()) === late);
  go();
  await came;
  await page.waitForTimeout(250);
  const moved = await page.evaluate(() => (window as unknown as { __at: [Element, number][] }).__at.filter(([e, y]) => e.isConnected && Math.abs(e.getBoundingClientRect().top - y) > 1).slice(0, 3).map(([e, y]) => `${e.nodeName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 30)}" by ${Math.round(e.getBoundingClientRect().top - y)}`));
  await page.unroute('**/api/v1/**');
  return moved.length ? [`${path.replace(/[0-9a-f-]{36}/g, '{id}')}, ${late} last: ${moved.join(', ')}`] : [];
}

test('nothing on a page moves when the last answer comes, whichever it is', async ({ people, browser, baseURL }) => {
  test.setTimeout(150_000);
  const context = await browser.newContext({ baseURL, storageState: await people.learner.page.context().storageState(), serviceWorkers: 'block', reducedMotion: 'reduce' });
  const page = await context.newPage();
  const wrong: string[] = [];
  for (const name of ['study', 'mistakes', 'map', 'ask', 'classes', 'today', 'plan', 'exams']) {
    const path = people.learnerPages[name]!;
    const asked = new Set<string>();
    const note = (r: { url: () => string; method: () => string }) => { if (r.method() === 'GET' && r.url().includes('/api/v1/')) asked.add(new URL(r.url()).pathname.replace(/[0-9a-f-]{36}/g, '{id}').replace('/api/v1', '')); };
    page.on('request', note);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    page.off('request', note);
    expect(asked.size, name).toBeGreaterThan(0);
    // Who is signed in, and how they want it to look, comes before any page.
    for (const late of [...asked].filter((a) => !['/auth/me', '/me/preferences', '/notifications'].includes(a))) wrong.push(...await held(page, path, late));
  }
  await context.close();
  expect(wrong).toEqual([]);
});
