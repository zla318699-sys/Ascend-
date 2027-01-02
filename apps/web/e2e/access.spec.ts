/** Every page against axe, in the six rooms by day and by night, in both directions. */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { covered } from './covered';
import { passTime, Person, withDueCards } from './helpers';
import { faint } from './looked';
import { baseLook, test } from './pages';
import { squeezed } from './squeezed';

const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const LEARNER = ['today', 'study', 'session', 'in-lab', 'computer', 'practice', 'library', 'lessons', 'patterns', 'map', 'bank', 'review', 'palace', 'exams', 'result', 'plan', 'ask', 'talk', 'insights', 'classes', 'settings', 'settings-study', 'settings-account', 'settings-data', 'missing', 'mistakes', 'notes', 'note', 'report', 'focus', 'studio', 'simulation', 'code', 'lab', 'readiness'];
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

/** Words that are hard to read, in each of the twelve looks. */
async function pale(page: Page, rooms = ROOMS) {
  const found: string[] = [];
  for (const room of rooms) for (const mode of ['light', 'dark']) {
    // Colours are attributes on <html>, so a new look needs no reload.
    await page.evaluate(([r, m]) => { document.documentElement.dataset.theme = r!; document.documentElement.dataset.mode = m!; }, [room, mode]);
    // axe passes over words of one letter, which is what the numbers of lines, steps and days are.
    const contrast = await axe(page).options({ checks: { 'color-contrast': { options: { ignoreLength: true } } } } as never).withRules(['color-contrast']).analyze();
    for (const v of contrast.violations) for (const n of v.nodes.slice(0, 4)) found.push(`${room} ${mode}: ${n.target.join(' ')} ${n.any[0]?.message.slice(0, 150) ?? ''}`);
    // Nor does it read the words that wait in an empty field.
    for (const words of await tooPale(page, '[placeholder]', true)) found.push(`${room} ${mode}: the hint "${words}"`);
  }
  return found;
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
  found.push(...(await pale(page, rooms)));
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (extra > 0) found.push(`scrolls sideways by ${extra}px`);
  if (test.info().project.name === 'phone') found.push(...(await squeezed(page)));
  return found;
}

for (const name of LEARNER) test(`learner: ${name}`, async ({ people }) => { expect(await problems(people.learner.page, people.learnerPages[name]!)).toEqual([]); });
test('pupil: a question in the lab', async ({ people }) => { expect(await problems(people.pupil.page, people.pupilPages['lab-asks']!)).toEqual([]); });
for (const name of TEACHER) test(`teacher: ${name}`, async ({ people }) => { expect(await problems(people.teacher.page, people.teacherPages[name]!)).toEqual([]); });
for (const path of ['/signin', '/register', '/recover']) test(`guest: ${path}`, async ({ page }) => { expect(await problems(page, path)).toEqual([]); });

test('what was missed, what is done and a question on its way can be read in every look', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  await learner.put('/availability', { windows: Array.from({ length: 7 }, (_, weekday) => ({ weekday, start_minute: 540, end_minute: 1430 })) });
  await learner.post('/plan/rebuild');
  const { days } = await learner.get<{ days: { day: string; blocks: { id: string }[] }[] }>('/plan?days=14');
  for (const [i, { id }] of days.flatMap((d) => d.blocks).slice(0, 3).entries()) await passTime(learner, 'update plan_blocks set day = current_date - cast(:back as int) where user_id = :u and id = cast(:id as uuid)', { back: i + 1, id });
  const tomorrow = days[1]!.day;
  for (const start_minute of [600, 690]) await learner.post('/plan/blocks', { kind: 'practice', subject_id: subject.id, day: tomorrow, start_minute, minutes: 40 });
  await passTime(learner, "update plan_blocks set status = 'done' where user_id = :u and kind = 'practice'");
  const { page } = learner;
  await open(page, '/plan');
  await expect(page.getByRole('region', { name: 'فاتتك ٣ جلسات' })).toBeVisible();
  const found = (await pale(page)).map((what) => `plan: ${what}`);
  const day = page.locator(`[data-day="${tomorrow}"]`);
  await day.click();
  // A tab of the week on a wide screen, a day that opens where it stands on a narrow one.
  await expect.poll(() => day.evaluate((e) => e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-expanded') === 'true')).toBe(true);
  found.push(...(await pale(page)).map((what) => `plan, a day that is done: ${what}`));
  await open(page, '/ask');
  await page.route('**/api/v1/**', (route) => (route.request().method() === 'POST' ? undefined : route.fallback()));
  await page.getByLabel('اسأل عن أي حاجة في موادك').fill('يعني إيه جدول MAC؟');
  await page.keyboard.press('Enter');
  await expect(page.getByText('يعني إيه جدول MAC؟')).toBeVisible();
  found.push(...(await pale(page)).map((what) => `ask: ${what}`));
  expect(found).toEqual([]);
});

test('a card on its sheet is used from the keyboard in every state, and can be read in the six rooms', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const [subject] = await learner.get<{ id: string }[]>('/subjects');
  const front = 'يعني إيه Broadcast Storm؟';
  await learner.post('/cards', { subject_id: subject!.id, front, back: 'إطارات بث بتلف في الشبكة من غير ما تقف، لحد ما الأجهزة تنشغل بيها.', hint: '' });
  const { page } = learner;
  const found = (await problems(page, '/review', [])).map((what) => `asked: ${what}`);
  await expect(page.locator('.desk-sheet')).toBeVisible();
  // Its table and its paper follow the look of the account, and lie on a picture: they are measured as they are drawn.
  if (test.info().project.name === 'desktop') for (const theme of ROOMS) for (const mode of ['light', 'dark']) {
    await learner.patch('/me/preferences', { theme, mode });
    await page.reload();
    await expect(page.locator(`html[data-theme="${theme}"][data-mode="${mode}"]`)).toHaveCount(1);
    await page.getByRole('button', { name: 'مش فاكر' }).waitFor();
    await page.waitForLoadState('networkidle');
    found.push(...(await faint(page, '.desk, nav, aside', 4.5)).map((what) => `${theme} ${mode}: ${what}`));
  }
  const turned = async (state: string) => {
    const { violations } = await axe(page).withTags(TAGS).analyze();
    found.push(...violations.map((v) => `${state}: ${v.id} ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`), ...(await faint(page, '.desk', 4.5)).map((what) => `${state}: ${what}`), ...(await covered(page)).map((what) => `${state}: ${what}`));
  };
  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await expect(page.getByRole('heading', { name: 'الإجابة' })).toBeVisible();
  await turned('forgotten');
  await page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' }).click();
  await page.getByLabel('اكتب اللي فاكره').fill('مش متأكد من ده');
  await page.getByRole('button', { name: 'قارن إجابتي' }).click();
  await expect(page.getByText('المقارنة بالكلمات بس، فاحكم إنت.')).toBeVisible();
  await turned('compared, and nothing was found');
  await page.getByRole('button', { name: /^نسيتها/ }).click();
  // The card with an answer that is known here comes last.
  const own = page.getByRole('heading', { name: front });
  for (const asked = page.getByRole('heading', { level: 2 }); !(await asked.innerText()).includes(front); ) {
    const before = await asked.innerText();
    await page.getByRole('button', { name: 'قلتها في سري، ورّيني' }).click();
    await page.getByRole('button', { name: /^عارفها/ }).click();
    await expect(asked).not.toHaveText(before);
  }
  await expect(own).toBeVisible();
  await page.getByLabel('اكتب اللي فاكره').fill('إطارات بث بتلف في الشبكة ومش بتقف');
  await page.getByRole('button', { name: 'قارن إجابتي' }).click();
  await expect(page.getByText('اللي قلته صح')).toBeVisible();
  await expect(page.getByText('اللي ناقص')).toBeVisible();
  await turned('compared, and a part was found');
  expect(found).toEqual([]);
});

test('what comes after an answer stands in its order for whoever listens to it', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  const { id } = await learner.post<{ id: string }>(`/lessons/${lesson!.id}/sessions`);
  const { page } = learner;
  for (const path of [`/study/session/${id}`, `/practice?subject=${subject.id}`]) {
    await page.goto(path);
    if (path.startsWith('/study')) await page.getByRole('button', { name: 'فهمت، اسألني' }).click();
    await page.getByRole('button', { name: 'مش فاكر' }).click();
    // The verdict is the page now, and what belongs to it comes one step under it.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('main').locator('h2, h3').filter({ visible: true }).first()).toBeVisible();
    const { violations } = await axe(page).withTags(TAGS).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 120)).join(' | ')}`)).toEqual([]);
  }
});

test('the same pages in English, left to right', async ({ people }) => {
  const { page } = people.pupil;
  await people.pupil.patch('/me/preferences', { locale: 'en' });
  for (const path of ['/', '/study', '/library', '/exams', '/plan', '/insights', '/settings/study']) {
    expect(await problems(page, path, []), path).toEqual([]);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  }
  // The same pupil is asked in Arabic by whatever runs after this, and the device remembers the language too.
  await people.pupil.patch('/me/preferences', { locale: 'ar' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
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
    const ink = read(s.color);
    // A gradient that lets something through lies on the thing's own colour first, and only then on what is behind it.
    const base = over(read(getComputedStyle(e).backgroundColor), under(e.parentElement));
    const fills = stops(e);
    for (const fill of fills.length > 0 ? fills : [base]) { const on = over(fill, base); const [a, b] = [light(over(ink, on)), light(on)].sort((x, y) => y - x); const ratio = (a! + 0.05) / (b! + 0.05); if (ratio < 4.5) { bad.push(`${words.slice(0, 24)} ${ratio.toFixed(2)}`); break; } }
  }
  return [...new Set(bad)];
}, [which, hint] as const);

test('the measure of words on a gradient is not blind', async ({ page }) => {
  const button = (words: string, ground: string, sheen: string) => `<button style="color:#22362B;background:radial-gradient(${sheen},transparent) ${ground}">${words}</button>`;
  await page.setContent(`<body style="background:#fff">${button('good', '#F6F4E6', 'rgb(255 255 255 / 0.28)')}${button('dark ground', '#344E41', 'rgb(255 255 255 / 0.28)')}${button('dark sheen', '#F6F4E6', 'rgb(0 0 0 / 0.7)')}`);
  expect((await tooPale(page, 'button')).map((found) => found.replace(/ [\d.]+$/, '')).filter((words, i, all) => all.indexOf(words) === i)).toEqual(['dark ground', 'dark sheen']);
});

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
  for (const name of ['today', 'session', 'in-lab', 'computer', 'talk', 'settings', 'note', 'plan']) {
    await open(page, people.learnerPages[name]!);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    found.push(...(await covered(page)).map((what) => `${name}: ${what}`));
  }
  expect(found).toEqual([]);
});

test('a column that stays beside the text shows what has the focus in it, also where it is higher than the window', async ({ people }) => {
  test.skip(test.info().project.name !== 'desktop', 'on a narrow page nothing stands beside the text');
  const { page } = people.learner;
  const found: string[] = [];
  for (const [width, height, letters] of [[1280, 640, '100%'], [1280, 560, '100%'], [1640, 860, '200%']] as const) for (const name of ['settings', 'palace', 'note']) {
    await page.setViewportSize({ width, height });
    await open(page, people.learnerPages[name]!);
    await page.evaluate((size) => { document.documentElement.style.fontSize = size; }, letters);
    found.push(...(await covered(page)).map((what) => `${name}, ${width} x ${height}, ${letters}: ${what}`));
  }
  expect(found).toEqual([]);
});

const STYLES = ['glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism'];
test('what stands in a bar that stays is reached without the page moving under it', async ({ people }) => {
  test.skip(test.info().project.name !== 'phone', 'on a wide page these bars stand in the page');
  const { page } = people.learner;
  const moved: string[] = []; const reached: Record<string, number> = {};
  for (const path of ['/studio/stp', people.learnerPages.session!, people.learnerPages.talk!, '/settings']) {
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

test('the loud style is loud on Today and calm where somebody works, and quiet turns it off', async ({ people }) => {
  test.setTimeout(60_000);
  const { learner, learnerPages } = people; const { page } = learner;
  const loud = () => page.evaluate(() => ({
    pattern: getComputedStyle(document.querySelector('.backdrop')!).backgroundImage.includes('svg'),
    turned: [...document.querySelectorAll('main .tile')].some((e) => !['none', '0deg'].includes(getComputedStyle(e).rotate)),
  }));
  await learner.patch('/me/preferences', { style: 'maximal' });
  await open(page, '/');
  await expect(page.locator('html')).toHaveAttribute('data-style', 'maximal');
  expect(await loud()).toEqual({ pattern: true, turned: true });
  for (const name of ['session', 'review', 'readiness', 'result', 'simulation', 'note', 'focus', 'plan']) { await open(page, learnerPages[name]!); expect(await loud(), name).toEqual({ pattern: false, turned: false }); }
  await learner.patch('/me/preferences', { quiet: true });
  await open(page, '/');
  await expect(page.locator('html')).toHaveAttribute('data-quiet');
  expect(await loud()).toEqual({ pattern: false, turned: false });
  await learner.patch('/me/preferences', { quiet: false });
  await baseLook(learner);
});

test('in the spatial style what is opened comes in front, and the room behind it steps back', async ({ people }) => {
  const { page } = people.learner;
  await people.learner.patch('/me/preferences', { style: 'spatial' });
  await open(page, '/');
  const room = () => page.evaluate(() => { const s = getComputedStyle(document.querySelector('.backdrop')!); return { dimmed: s.filter !== 'none', near: s.transform !== 'none' }; });
  await expect.poll(room).toEqual({ dimmed: false, near: true });
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('combobox')).toBeFocused();
  await expect.poll(room).toEqual({ dimmed: true, near: false });
  await page.keyboard.press('Escape');
  await expect.poll(room).toEqual({ dimmed: false, near: true });
  // Distance is never made by turning what is read.
  expect(await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => getComputedStyle(e).transform.startsWith('matrix3d') && e.textContent.trim()).length)).toBe(0);
  await baseLook(people.learner);
});

test('in the style with a pattern, nothing written stands on the pattern', async ({ people }) => {
  test.setTimeout(120_000);
  const { page } = people.learner;
  await people.learner.patch('/me/preferences', { style: 'maximal' });
  const found: string[] = [];
  for (const [name, path] of Object.entries(people.learnerPages)) {
    await open(page, path);
    // One word behind an object is for whoever arrives: signing in, and the first steps. A page to work in has none.
    if (await page.locator('main .stage-word').count() > 0) found.push(`${name}: a word behind what is written`);
    found.push(...(await page.evaluate(() => {
      const main = document.querySelector('main'); const bare: string[] = []; if (!main) return ['no page'];
      // Most pages lie on a plain colour in this style as well, and there the page itself is the ground. A lab has no wall at all.
      const wall = document.querySelector('.backdrop') ?? document.querySelector('.stp-room')!;
      if (!getComputedStyle(wall).backgroundImage.includes('svg')) return [];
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
