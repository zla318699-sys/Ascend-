/** Nothing that is being read moves because something else arrived. */
import { expect, type Browser, type Page } from '@playwright/test';
import { passTime, Person } from './helpers';
import { test } from './pages';

declare global { interface Window { __moved: { by: number; what: string }[] } }
/** The limit of a good page: https://web.dev/articles/cls. */
const LIMIT = 0.1;
const GROUPS = {
  'today and studying': ['today', 'study', 'session', 'computer', 'practice', 'focus', 'review', 'palace', 'plan', 'mistakes'],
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
