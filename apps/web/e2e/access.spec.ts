/** Every page against axe, in the six rooms by day and by night, in both directions. */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { covered } from './covered';
import { Person } from './helpers';
import { baseLook, test } from './pages';
import { squeezed } from './squeezed';

const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const LEARNER = ['today', 'study', 'session', 'computer', 'practice', 'library', 'lessons', 'patterns', 'map', 'bank', 'review', 'palace', 'exams', 'result', 'plan', 'ask', 'talk', 'insights', 'classes', 'settings', 'settings-study', 'settings-account', 'settings-data', 'missing', 'mistakes', 'notes', 'note', 'report', 'focus', 'studio', 'simulation', 'code', 'lab', 'readiness'];
const TEACHER = ['teacher-classes', 'class', 'student', 'institute'];

// React Flow's own attribution link is third-party chrome and must stay as it is.
const axe = (page: Page) => new AxeBuilder({ page: page as never }).exclude('.react-flow__attribution');

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  // Charts come when they are about to be seen, so the whole page is walked through before anything is judged.
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 60)); } scrollTo(0, 0); });
  await expect(page.locator('.breathe')).toHaveCount(0);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
}

/** The full rule set once, because structure is the same in every room, then contrast in each of the twelve looks. */
async function problems(page: Page, path: string, rooms = ROOMS) {
  await open(page, path);
  const found: string[] = [];
  const { violations } = await axe(page).withTags(TAGS).analyze();
  for (const v of violations) found.push(`${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);
  found.push(...(await covered(page)));
  if (test.info().project.name === 'desktop') {
    // A small laptop: the width of a desktop, and a window that much of a page is higher than.
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: 1366, height: 650 });
    found.push(...(await covered(page)).map((what) => `on a small laptop: ${what}`));
    await page.setViewportSize(size);
  }
  for (const room of rooms) for (const mode of ['light', 'dark']) {
    // Colours are attributes on <html>, so a new look needs no reload.
    await page.evaluate(([r, m]) => { document.documentElement.dataset.theme = r!; document.documentElement.dataset.mode = m!; }, [room, mode]);
    // axe passes over words of one letter, which is what the numbers of lines, steps and days are.
    const contrast = await axe(page).options({ checks: { 'color-contrast': { options: { ignoreLength: true } } } } as never).withRules(['color-contrast']).analyze();
    for (const v of contrast.violations) for (const n of v.nodes.slice(0, 4)) found.push(`${room} ${mode}: ${n.target.join(' ')} ${n.any[0]?.message.slice(0, 150) ?? ''}`);
    // Nor does it read the words that wait in an empty field.
    for (const words of await tooPale(page, '[placeholder]', true)) found.push(`${room} ${mode}: the hint "${words}"`);
  }
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (extra > 0) found.push(`scrolls sideways by ${extra}px`);
  if (test.info().project.name === 'phone') found.push(...(await squeezed(page)));
  return found;
}

for (const name of LEARNER) test(`learner: ${name}`, async ({ people }) => { expect(await problems(people.learner.page, people.learnerPages[name]!)).toEqual([]); });
for (const name of TEACHER) test(`teacher: ${name}`, async ({ people }) => { expect(await problems(people.teacher.page, people.teacherPages[name]!)).toEqual([]); });
for (const path of ['/signin', '/register', '/recover']) test(`guest: ${path}`, async ({ page }) => { expect(await problems(page, path)).toEqual([]); });

test('the same pages in English, left to right', async ({ people }) => {
  const { page } = people.pupil;
  await people.pupil.patch('/me/preferences', { locale: 'en' });
  for (const path of ['/', '/study', '/library', '/exams', '/plan', '/insights', '/settings/study']) {
    expect(await problems(page, path, []), path).toEqual([]);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  }
});

/**
 * Words on controls whose own fill is a gradient. axe leaves those for a person to look at, so they are measured here:
 * the words against every colour of the fill, over whatever solid colour lies under it. The same for the hint in an empty field.
 */
const tooPale = (page: Page, which: string, hint = false) => page.evaluate(([which, hint]) => {
  const pen = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!;
  const read = (c: string): number[] => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = '#000'; pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0]!, d[1]!, d[2]!, d[3]! / 255]; };
  const over = (top: number[], under: number[]) => [0, 1, 2].map((i) => top[i]! * top[3]! + under[i]! * (1 - top[3]!));
  const light = (c: number[]) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
  const stops = (e: Element): number[][] => { const s = getComputedStyle(e); const own = s.backgroundImage.match(/(?:rgba?|oklab|oklch|color|hsla?)\([^()]*\)|#[0-9a-f]{3,8}/gi) ?? []; const flat = read(s.backgroundColor); return own.length > 0 ? own.map(read) : flat[3]! > 0 ? [flat] : []; };
  const under = (e: Element | null): number[] => { for (let at = e; at; at = at.parentElement) { const own = stops(at).filter((c) => c[3]! > 0.96); if (own.length > 0) return own[0]!; } return [255, 255, 255, 1]; };
  const bad: string[] = [];
  for (const e of document.querySelectorAll(which)) {
    const box = e.getBoundingClientRect(); const s = getComputedStyle(e, hint ? '::placeholder' : null); const words = hint ? (e as HTMLInputElement).placeholder : (e.textContent ?? '').trim() || (e as HTMLInputElement).value;
    if (box.width < 4 || !words || s.visibility === 'hidden' || Number(s.opacity) < 0.9 || (e as HTMLButtonElement).disabled || e.closest('[inert]')) continue;
    const ink = read(s.color); const base = under(e.parentElement);
    const fills = stops(e);
    for (const fill of fills.length > 0 ? fills : [base]) { const on = over(fill, base); const [a, b] = [light(over(ink, on)), light(on)].sort((x, y) => y - x); const ratio = (a! + 0.05) / (b! + 0.05); if (ratio < 4.5) { bad.push(`${words.slice(0, 24)} ${ratio.toFixed(2)}`); break; } }
  }
  return [...new Set(bad)];
}, [which, hint] as const);

test('an exam of thirty questions', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const exam = await learner.post<{ id: string }>('/exams', { subject_id: subject.id, title: 'طويل', minutes: 60, count: 30, focus: 'balanced' });
  const paper = await learner.post<{ id: string; questions: unknown[] }>(`/exams/${exam.id}/attempts`);
  expect(paper.questions).toHaveLength(30);
  expect(await problems(learner.page, `/exams/attempt/${paper.id}`)).toEqual([]);
});

test('with letters twice as large, nothing that has the focus is under a bar', async ({ people }) => {
  const { page } = people.learner;
  const found: string[] = [];
  for (const name of ['today', 'session', 'computer', 'talk', 'settings', 'note', 'plan']) {
    await open(page, people.learnerPages[name]!);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    found.push(...(await covered(page)).map((what) => `${name}: ${what}`));
  }
  expect(found).toEqual([]);
});

const STYLES = ['glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism'];
test('what stands in a bar that stays is reached without the page moving under it', async ({ people }) => {
  test.skip(test.info().project.name !== 'phone', 'on a wide page these bars stand in the page');
  const { page } = people.learner;
  const moved: string[] = []; const reached: Record<string, number> = {};
  for (const path of ['/studio/stp', people.learnerPages.session!, people.learnerPages.talk!, '/settings/look']) {
    await page.goto(path);
    await expect(page.locator('main :is(button, a, input, textarea):visible').last()).toBeVisible();
    await page.waitForLoadState('networkidle');
    const found = await page.evaluate(async () => {
      const wrong: string[] = []; let count = 0;
      const bars = [...document.querySelectorAll<HTMLElement>('main *')].filter((e) => { const s = getComputedStyle(e); return s.position === 'sticky' && s.bottom !== 'auto' && e.offsetHeight > 0; });
      for (const it of bars.flatMap((bar) => [...bar.querySelectorAll<HTMLElement>('button:enabled, a[href], input, textarea, select')]).filter((e) => e.checkVisibility() && !e.closest('[inert]'))) {
        scrollTo(0, 0); await new Promise((done) => requestAnimationFrame(done));
        const b = it.getBoundingClientRect(); if (b.top < 0 || b.bottom > innerHeight) continue;
        it.focus(); await new Promise((done) => requestAnimationFrame(done)); count += 1;
        if (scrollY !== 0) wrong.push(`${it.getAttribute('aria-label') ?? it.textContent.trim().slice(0, 30)}: ${Math.round(scrollY)}`);
      }
      return { wrong, count };
    });
    moved.push(...found.wrong.map((w) => `${path} ${w}`)); reached[path] = found.count;
  }
  expect(moved).toEqual([]);
  // The steps of a simulation, and the way on in a lesson: each bar was really there and reached.
  expect(reached['/studio/stp']).toBeGreaterThanOrEqual(4);
  expect(reached[people.learnerPages.session!]).toBeGreaterThanOrEqual(1);
});

test('the eight other styles keep every word readable, by day and by night', async ({ people }) => {
  test.setTimeout(150_000);
  const { page } = people.learner;
  const found: string[] = [];
  // The styles have a file of their own, which a page asks for only when one of them is chosen.
  await people.learner.patch('/me/preferences', { style: 'glass' });
  for (const path of ['/', people.learnerPages.simulation!, people.learnerPages.note!, '/plan', '/insights', '/exams']) {
    await open(page, path);
    const made = new Set<string>();
    for (const style of STYLES) for (const mode of ['light', 'dark']) {
      await page.evaluate(([s, m]) => { document.documentElement.dataset.style = s!; document.documentElement.dataset.mode = m!; }, [style, mode]);
      made.add(await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.tile') ?? document.body); return `${s.borderRadius} ${s.boxShadow} ${s.backgroundImage}`; }));
      const { violations } = await axe(page).withRules(['color-contrast']).analyze();
      for (const v of violations) for (const n of v.nodes.slice(0, 3)) found.push(`${path} ${style} ${mode}: ${n.target.join(' ')} ${n.any[0]?.message.slice(0, 150) ?? ''}`);
      for (const word of await tooPale(page, 'main :is(.clay, .field, .control)')) found.push(`${path} ${style} ${mode}: on a control: ${word}`);
      for (const word of await tooPale(page, '[placeholder]', true)) found.push(`${path} ${style} ${mode}: the hint: ${word}`);
    }
    // Sixteen looks that are really sixteen, or nothing was tested.
    expect(made.size, path).toBeGreaterThan(12);
  }
  await baseLook(people.learner);
  expect(found).toEqual([]);
});

test('no great word runs through what is written, in any style', async ({ people }) => {
  test.setTimeout(120_000);
  const { page } = people.learner;
  await people.learner.patch('/me/preferences', { style: 'glass' });
  const found: string[] = []; const size = page.viewportSize()!;
  const subjects = (await people.learner.get<{ id: string }[]>('/subjects')).map((s) => `/library/${s.id}/lessons`);
  for (const path of ['/', '/exams', '/library', ...subjects, '/review', '/studio', people.learnerPages.simulation!, '/plan', '/settings']) {
    await open(page, path);
    // A small laptop has the page of a large one with less room.
    for (const width of size.width > 1100 ? [size.width, 1024] : [size.width]) {
     await page.setViewportSize({ width, height: size.height });
     for (const style of ['botanical', ...STYLES]) {
      await page.evaluate((s) => { document.documentElement.dataset.style = s; }, style);
      const hit = await page.evaluate(() => {
        const word = document.querySelector('.stage-word'); const text = document.querySelector('.stage .stage-text');
        if (!word || !text || getComputedStyle(word).display === 'none' || Number(getComputedStyle(word).opacity) < 0.2) return '';
        // What stands on a ground of its own has nothing behind it.
        if (/^rgb\(|^oklab\([^/]*\)$|^color\([^/]*\)$/.test(getComputedStyle(text).backgroundColor)) return '';
        // Where the letters themselves are: a line's box is much higher than what is drawn in it.
        const pen = document.createElement('canvas').getContext('2d')!;
        const drawn = (of: Node, box: DOMRect) => {
          const s = getComputedStyle(of.nodeType === Node.TEXT_NODE ? of.parentElement! : of as Element); const words = of.textContent ?? '';
          pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const m = pen.measureText(s.textTransform === 'uppercase' ? words.toUpperCase() : words);
          return { left: box.left, right: box.right, top: box.top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent, bottom: box.bottom - m.fontBoundingBoxDescent + m.actualBoundingBoxDescent };
        };
        const great = document.createRange(); great.selectNodeContents(word); const w = drawn(word, great.getBoundingClientRect());
        const meets = (b: { left: number; right: number; top: number; bottom: number }) => b.left < w.right - 1 && b.right > w.left + 1 && b.top < w.bottom - 1 && b.bottom > w.top + 1;
        const corner = document.querySelector('.stage .stage-corner button');
        if (corner && meets(corner.getBoundingClientRect()) && getComputedStyle(corner).backgroundColor === 'rgba(0, 0, 0, 0)') return 'the button in the corner has no ground';
        const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); for (const box of r.getClientRects()) { const b = drawn(n, box); if (box.width > 2 && meets(b)) return `${(n.textContent ?? '').trim().slice(0, 30)} (${Math.round(b.top)}-${Math.round(b.bottom)}) on the word (${Math.round(w.top)}-${Math.round(w.bottom)})`; } }
        return '';
      });
      if (hit) found.push(`${path} ${style} ${width}: ${hit}`);
     }
    }
  }
  await page.setViewportSize(size);
  await baseLook(people.learner);
  expect(found).toEqual([]);
});

test('in the style with a pattern, nothing written stands on the pattern', async ({ people }) => {
  test.setTimeout(120_000);
  const { page } = people.learner;
  await people.learner.patch('/me/preferences', { style: 'maximal' });
  const found: string[] = [];
  for (const [name, path] of Object.entries(people.learnerPages)) {
    await open(page, path);
    found.push(...(await page.evaluate(() => {
      const main = document.querySelector('main'); const bare: string[] = []; if (!main) return ['no page'];
      const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const range = document.createRange(); range.selectNodeContents(n); const box = range.getBoundingClientRect();
        if (!n.textContent?.trim() || box.width < 3 || box.height < 3 || !n.parentElement!.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        let e: Element | null = n.parentElement; let ground = false;
        for (; e && e !== main.parentElement && !ground; e = e.parentElement) { const s = getComputedStyle(e); ground = s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none' || e.matches('.stage, .sr-only'); }
        if (!ground) bare.push(`${n.parentElement!.tagName.toLowerCase()}: ${n.textContent.trim().slice(0, 30)}`);
      }
      return bare;
    })).map((b) => `${name} ${b}`));
  }
  await baseLook(people.learner);
  expect(found).toEqual([]);
});

test('search, open and with results', async ({ people }) => {
  const { page } = people.learner;
  await open(page, '/');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('combobox')).toBeFocused();
  const inside = async () => { const { violations } = await axe(page).include('dialog[open]').withTags(TAGS).analyze(); return [...violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`), ...(await tooPale(page, 'dialog[open] [placeholder]', true))]; };
  expect(await inside()).toEqual([]);
  await page.getByRole('combobox').fill('STP');
  await expect(page.getByRole('option').nth(2)).toBeVisible();
  for (const mode of ['light', 'dark']) { await page.evaluate((m) => { document.documentElement.dataset.mode = m; }, mode); expect(await inside(), mode).toEqual([]); }
  await page.keyboard.press('Escape');
});

test('writing a question and choosing a Drive folder, inside their dialogs', async ({ people }) => {
  const { page } = people.learner;
  await page.route('**/api/v1/integrations/google-drive**', (route) => route.fulfill({ json: route.request().url().includes('/folders') ? [{ id: 'a', name: 'ASCEND' }, { id: 'b', name: 'صور' }] : { configured: true, connected: true, expired: false, reading: false, folder: null } }));
  const inDialog = async () => { const { violations } = await axe(page).include('dialog[open]').withTags(TAGS).analyze(); return [...violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), ...(await tooPale(page, 'dialog[open] [placeholder]', true))]; };
  await open(page, people.learnerPages.bank!);
  await page.getByRole('button', { name: 'اكتب سؤال' }).click();
  for (const kind of ['choice', 'multi', 'boolean', 'cloze', 'numeric', 'short', 'order']) {
    await page.getByLabel('نوع السؤال').selectOption(kind);
    expect(await inDialog(), kind).toEqual([]);
  }
  await open(page, `${people.learnerPages.bank!.replace('/questions', '')}?drive=connected`);
  await expect(page.getByRole('dialog').getByRole('button', { name: 'ASCEND' })).toBeVisible();
  expect(await inDialog()).toEqual([]);
  await page.unroute('**/api/v1/integrations/google-drive**');
});
