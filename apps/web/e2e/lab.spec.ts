/** The lesson on spanning tree happens in its lab: explained, tried, asked, marked and put down for review, on a phone and on a laptop. */
import { expect, test, type Browser, type Locator, type Page, type TestInfo } from '@playwright/test';
import { answerInPage, answerKey, Person, type Key } from './helpers';
import { lightAt, small, wrong } from './looked';

interface Session {
  id: string; version: number; step: string; part: number; lesson_title: string; track: { title: string }[];
  question: Parameters<typeof answerInPage>[1] | null; explain: { title: string } | null;
  feedback: unknown; repair: unknown; growth: unknown; outcome: unknown;
}

/** Pictures of what a person would see. CI keeps them for five days, so that the lesson can be looked at without being installed. */
const camera = (page: Page, info: TestInfo) => {
  let n = 0;
  return (name: string) => page.screenshot({ path: `pictures/${info.project.name}-${String((n += 1)).padStart(2, '0')}-${name}.png` });
};

async function open(learner: Person) {
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const lessons = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`);
  const session = await learner.post<Session>(`/lessons/${lessons.find((l) => l.title.includes('STP'))!.id}/sessions`);
  await learner.page.goto(`/study/session/${session.id}`);
  await expect(learner.page.getByRole('region', { name: /^(معمل شجرة الامتداد|Spanning tree lab)$/ })).toBeVisible();
  return session;
}

/** The session as the server last sent it. Every answer of the server is held as well, so that a test can ask what was in it. */
function follow(page: Page, first: Session) {
  const at = { now: first, sent: [] as string[] };
  page.on('response', async (r) => {
    if (!r.url().includes('/api/v1/') || !r.ok()) return;
    const text = await r.text().catch(() => '');
    at.sent.push(text);
    if (/study-sessions\/[^/]+(\/actions)?$/.test(new URL(r.url()).pathname) && text) { const next = JSON.parse(text) as Session; if (next.version >= at.now.version) at.now = next; }
  });
  return at;
}

/** While a question is open the server has sent the question and its choices, and nothing that answers it: not even the name of the part. */
function closed({ now, sent }: { now: Session; sent: string[] }) {
  expect(Object.keys(now.question!).sort()).toEqual(['id', 'kind', 'options', 'stem']);
  expect([now.explain, now.feedback, now.repair, now.growth, now.outcome, now.lesson_title, now.track[now.part]!.title]).toEqual([null, null, null, null, null, '', '']);
  expect(sent.filter((text) => /"(solution|feedback|answer|accept|points)":\s*[{["]/.test(text)), 'an answer that came before the attempt').toEqual([]);
}

/** A finger on the middle of a cable, where the picture shows it. */
async function touch(page: Page, link: string, finger: boolean) {
  const [x, y, over] = await page.getByRole('button', { name: `كابل ${link}` }).evaluate((node) => {
    const path = node as unknown as SVGPathElement;
    const p = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM()!);
    const over = document.elementFromPoint(p.x, p.y);
    return [p.x, p.y, over?.closest('.stp-cables') ? '' : `${over?.tagName} ${over?.getAttribute('class')} at ${Math.round(p.x)} ${Math.round(p.y)}`] as const;
  });
  expect(over, `something lies over the cable ${link}`).toBe('');
  await (finger ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
}

/** What is written on the scene lies on it, in the window, and not under the bar, the words below it, the sheet or the table. Every sign is in its own place. */
const astray = (page: Page) => page.evaluate(() => {
  const box = (s: string) => { const e = document.querySelector(s); return e?.checkVisibility() ? e.getBoundingClientRect() : undefined; };
  const over = { bar: box('.stp-bar'), dock: box('.stp-dock'), sheet: box('.stp-sheet'), table: box('.stp-table table') };
  const stage = box('.stp-stage')!;
  const meets = (a: DOMRect, b?: DOMRect) => Boolean(b) && a.left < b!.right - 1 && a.right > b!.left + 1 && a.top < b!.bottom - 1 && a.bottom > b!.top + 1;
  const drawn = document.querySelector<HTMLImageElement>('.stp-picture:last-of-type');
  const scene = stage.height < innerHeight * 0.4 || !drawn?.naturalWidth ? [`the scene is ${Math.round(stage.height)} high in a window of ${innerHeight}, and its picture ${drawn?.naturalWidth ?? 'is not there'}`] : [];
  const words = [...document.querySelectorAll<HTMLElement>('.stp-port, .stp-stop, .stp-cut, .stp-name')].flatMap((e) => {
    const r = e.getBoundingClientRect();
    const what = `${e.textContent} ${[r.left, r.top, r.right, r.bottom].map(Math.round).join(' ')}`;
    const under = Object.entries(over).filter(([, b]) => meets(r, b)).map(([name]) => `${what} meets the ${name}`);
    return r.left < 0 || r.right > innerWidth || r.top < 0 ? [`${what} leaves the window`, ...under] : under;
  });
  const signs = [...document.querySelectorAll('.stp-stage .lucide')].flatMap((e) => {
    const [r, home] = [e.getBoundingClientRect(), e.parentElement!.getBoundingClientRect()];
    return r.left < home.left - 1 || r.right > home.right + 1 || r.top < home.top - 1 || r.bottom > home.bottom + 1 ? [`${e.getAttribute('class')} is outside its place`] : [];
  });
  return [...scene, ...words, ...signs];
});
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
/** Until the picture of the new state has taken its place. */
const settled = async (page: Page) => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(700); };
/** On a phone no letter of the lesson is smaller than 15 px. */
const letters = async (page: Page, info: TestInfo, step: string) => { if (info.project.name === 'phone') expect.soft(await small(page, '.stp-room'), step).toEqual([]); };

test('the whole lesson: explanation, lab, question, marking and the days of review', async ({ browser, baseURL }, info) => {
  test.setTimeout(150_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const finger = info.project.name === 'phone';
  const shot = camera(page, info);
  const at = follow(page, await open(learner));
  const tried = new Set<string>();
  const seen = new Set<string>();

  for (let i = 0; i < 60 && at.now.step !== 'summary'; i += 1) {
    const { step, version, explain } = at.now;
    if (step === 'explain') {
      const part = explain!.title;
      if (part === 'عاصفة البث' && !tried.has(part)) {
        await settled(page); await shot('storm');
        expect(await wrong(page)).toEqual([]);
        await letters(page, info, 'the storm');
        await press(page, 'ابعت بث من SW1'); await press(page, 'ابعت بث من SW1');
        await expect(page.getByText(/إطارين بيلفوا/)).toBeVisible();
        await shot('storm-sent');
        await press(page, 'شغّل STP'); await settled(page); await shot('storm-ended');
      } else if (part === 'بروتوكول شجرة الامتداد' && !tried.has(part)) {
        await settled(page); await shot('tree-root');
        await press(page, 'المنفذ المتوقف'); await settled(page); await shot('tree-blocked');
        expect.soft(await astray(page)).toEqual([]);
        expect(await wrong(page)).toEqual([]);
        await letters(page, info, 'the tree');
        await touch(page, 'SW1-SW3', finger);
        await expect(page.getByRole('group', { name: 'قطعت SW1-SW3. هيفضل فيه منفذ متوقف؟' })).toBeVisible();
        await shot('tree-asked');
        await press(page, 'لأ، ولا واحد');
        await expect(page.getByText('توقّعك صح.')).toBeVisible();
        await settled(page); await shot('tree-cut');
        expect.soft(await astray(page)).toEqual([]);
        await press(page, 'ابعت بث من SW1'); await page.waitForTimeout(500); await shot('tree-broadcast');
      } else if (part === 'Root Bridge' && !tried.has(part)) {
        await settled(page); await shot('root');
        await page.getByRole('button', { name: /^SW2/ }).click();
        await press(page, 'قلّل أولوية SW2 بـ 4096'); await shot('root-asked');
        await page.getByRole('group', { name: /مين هيبقى الجذر/ }).getByRole('button', { name: 'SW2' }).click();
        await expect(page.getByText(/SW2 هو الجذر: أولويته 28672/)).toBeVisible();
        await settled(page); await shot('root-moved');
        expect.soft(await astray(page)).toEqual([]);
      } else if (!tried.has(part)) {
        await settled(page); await shot('ports');
        expect.soft(await astray(page)).toEqual([]);
      }
      tried.add(part);
      at.sent.length = 0;
      await press(page, 'فهمت، اسألني');
    } else if (step === 'recall') {
      await expect(page.locator('.stp-room')).toContainText('المعمل مستنيك لحد ما تجاوب');
      await expect(page.getByRole('region', { name: 'معمل شجرة الامتداد' })).toHaveCount(0);
      closed(at);
      if (!seen.has(step)) { await settled(page); await shot('question'); expect(await wrong(page)).toEqual([]); await letters(page, info, 'a question'); }
      const key = (await answerKey(at.now.question!.id))[at.now.question!.id]!;
      if (!seen.has(step)) await press(page, 'مش فاكر');
      else {
        await answerInPage(page, at.now.question!, key);
        await page.getByRole('radio', { name: 'متأكد', exact: true }).check({ force: true });
        await press(page, 'سجّل إجابتك');
      }
      seen.add(step);
    } else if (step === 'repair') {
      if (!seen.has(step)) { await settled(page); await shot('explained-again'); await letters(page, info, 'explained again'); }
      seen.add(step);
      at.sent.length = 0;
      await press(page, 'تمام، اسألني تاني');
    } else if (step === 'link') {
      if (!seen.has(step)) { await shot('linked'); await letters(page, info, 'linked'); }
      seen.add(step);
      await page.getByRole('button', { name: 'كمّل', exact: true }).click();
    } else {
      const kind = `marked-${tried.size}`;
      expect(at.now.feedback, 'after the attempt the answer is there').not.toBeNull();
      if (!seen.has(kind)) { await settled(page); await shot(kind); await letters(page, info, kind); }
      seen.add(kind);
      at.sent.length = 0;
      await press(page, /^(كمّل|اشرحهالي تاني|جرّب سؤال تاني عليها)$/);
    }
    await expect.poll(() => at.now.version, { timeout: 15_000 }).toBeGreaterThan(version);
  }
  await expect(page.getByRole('heading', { name: 'خلصت الدرس' })).toBeVisible();
  await expect(page.getByText('مواعيد المراجعة')).toBeVisible();
  await settled(page); await shot('done'); await letters(page, info, 'the end');
  expect([...tried]).toEqual(['عاصفة البث', 'بروتوكول شجرة الامتداد', 'Root Bridge', 'أدوار المنافذ في STP']);
});

/** Nothing but the keyboard. What gets the focus on the way is in the window, and nothing lies over it. */
class Keys {
  readonly hidden = new Set<string>();
  constructor(private readonly page: Page) {}

  async to(target: Locator) {
    await expect(target).toBeVisible();
    for (let i = 0; i < 90; i += 1) {
      if (await target.evaluate((n) => n === document.activeElement)) return;
      await this.page.keyboard.press('Tab');
      const said = await this.page.evaluate(() => {
        const e = document.activeElement;
        if (!(e instanceof HTMLElement) || e === document.body) return '';
        const it = (e.matches('input[type=radio], input[type=checkbox]') && e.closest('label')) || e;
        const b = it.getBoundingClientRect();
        const name = (e.getAttribute('aria-label') ?? it.textContent.trim()).slice(0, 40) || e.tagName;
        const [x, y] = [b.left + b.width / 2, b.top + Math.min(b.height / 2, 22)];
        if (y < 0 || y > innerHeight) return `"${name}" is off the screen`;
        const on = document.elementFromPoint(x, y);
        // A note that something was saved goes by itself.
        return on && (it.contains(on) || on.contains(it) || on.closest('[aria-live] .note')) ? '' : `"${name}" is under ${on?.className.toString().slice(0, 40)}`;
      });
      if (said) this.hidden.add(said);
    }
    throw new Error(`the keyboard does not come to ${String(target)}`);
  }
  async press(target: Locator, key = 'Enter') { await this.to(target); await this.page.keyboard.press(key); }
  button(name: string | RegExp, key = 'Enter') { return this.press(this.page.getByRole('button', { name }).first(), key); }
  async write(target: Locator, words: string) { await this.to(target); await this.page.keyboard.type(words); }
  /** One of a group that has one stop for the keyboard: the arrows go through it. */
  async pick(group: Locator, name: string) {
    const all = group.getByRole('radio');
    await this.to(await all.and(this.page.locator(':checked')).count() ? all.and(this.page.locator(':checked')) : all.first());
    const wanted = group.getByRole('radio', { name, exact: true });
    await this.page.keyboard.press('Space');
    for (let i = 0; i < 12 && !(await wanted.isChecked()); i += 1) await this.page.keyboard.press('ArrowDown');
    await expect(wanted).toBeChecked();
  }
  async answer(question: NonNullable<Session['question']>, key: Key) {
    const { page } = this;
    const text = (id: string) => question.options.find((o) => o.id === id)!.text;
    const choices = page.locator('form').getByRole('group').first();
    switch (question.kind) {
      case 'choice': return this.pick(choices, text(key.option!));
      case 'boolean': return this.pick(choices, key.value ? 'أيوه' : 'لأ');
      case 'multi': for (const id of key.options!) await this.press(page.getByRole('checkbox', { name: text(id), exact: true }), 'Space'); return;
      case 'order': {
        const now = question.options.map((o) => o.id);
        for (const [target, id] of key.order!.entries()) for (let at = now.indexOf(id); at > target; at -= 1) { await this.button(`قدّم ${text(id)}`); [now[at - 1], now[at]] = [now[at]!, now[at - 1]!]; }
        return;
      }
      case 'numeric': return this.write(page.getByLabel('الرقم'), key.text!);
      default: return this.write(page.getByLabel('إجابتك'), key.text!);
    }
  }
}

test('the whole lesson is done from the keyboard alone, and nothing in it moves for whoever asked for stillness', async ({ browser, baseURL }, info) => {
  test.setTimeout(150_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  const shot = camera(page, info);
  const at = follow(page, await open(learner));
  const keys = new Keys(page);
  const parts = new Set<string>();
  for (let i = 0; i < 60 && at.now.step !== 'summary'; i += 1) {
    const { step, version, explain, question } = at.now;
    const part = explain?.title ?? '';
    if (step === 'explain' && !parts.has(part)) {
      if (part === 'عاصفة البث') {
        await keys.button('ابعت بث من SW1');
        await expect(page.getByText(/الإطار بيلف ومش بيقف/)).toBeVisible();
        await keys.button('شغّل STP');
        await keys.button('ابعت بث من SW1');
        await settled(page); await shot('still-broadcast');
        await keys.button('كابل SW1-SW3', ' ');
        await keys.button('لأ، ولا واحد');
        await expect(page.getByText('توقّعك صح.')).toBeVisible();
        await keys.button(/^SW3/);
        await keys.button('قلّل أولوية SW3 بـ 4096');
        await keys.press(page.getByRole('group', { name: /مين هيبقى الجذر/ }).getByRole('button', { name: 'SW3' }));
        await expect(page.getByText(/SW3 هو الجذر: أولويته 28672/)).toBeVisible();
        // An animation that is over in the same moment is no movement.
        expect(await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation && Number(a.effect!.getComputedTiming().endTime) > 50 && (a.effect as KeyframeEffect).target?.closest('.stp-stage')).map((a) => (a as CSSAnimation).animationName))).toEqual([]);
      } else if (part === 'بروتوكول شجرة الامتداد') {
        // The same network, read as a table.
        await keys.press(page.getByText('اقرا الشبكة كجدول'));
        await expect(page.getByRole('table', { name: 'حالة الشبكة دلوقتي' })).toBeVisible();
        await expect(page.getByRole('row', { name: /^SW1/ })).toContainText('الجذر');
        await keys.press(page.getByText('اقرا الشبكة كجدول'));
      }
      parts.add(part);
    }
    if (step === 'explain') { at.sent.length = 0; await keys.button('فهمت، اسألني'); }
    else if (step === 'recall') {
      await expect(page.locator('.stp-room')).toContainText('المعمل مستنيك لحد ما تجاوب');
      closed(at);
      if (parts.size === 1) {
        // The question does not name its lesson, and still the room is the same after the page is loaded again.
        await page.reload();
        await expect(page.locator('.stp-room')).toContainText('المعمل مستنيك لحد ما تجاوب');
      }
      await keys.answer(question!, (await answerKey(question!.id))[question!.id]!);
      await keys.pick(page.getByRole('group', { name: 'متأكد قد إيه؟' }), 'متأكد');
      await keys.button('سجّل إجابتك');
    } else if (step === 'link') {
      await keys.write(page.getByLabel('اكتبها بجملة من عندك'), 'الحلقة هي السبب.');
      at.sent.length = 0;
      await keys.button(/^كمّل$/);
    } else { at.sent.length = 0; await keys.button(/^(كمّل|اشرحهالي تاني|تمام، اسألني تاني|جرّب سؤال تاني عليها)$/); }
    await expect.poll(() => at.now.version, { timeout: 15_000 }).toBeGreaterThan(version);
  }
  await expect(page.getByRole('heading', { name: 'خلصت الدرس' })).toBeVisible();
  expect(parts.size).toBe(4);
  expect([...keys.hidden]).toEqual([]);
});

/** The lesson in a window of its own size, with a look that belongs to the account: what is written on the device alone is gone a moment later. */
async function inWindow(browser: Browser, baseURL: string, size: { width: number; height: number } | null, look: Record<string, string> = {}) {
  const learner = await Person.create(browser, baseURL, { still: true });
  if (size) await learner.page.setViewportSize(size);
  if (Object.keys(look).length > 0) await learner.patch('/me/preferences', look);
  await open(learner);
  return learner.page;
}

for (const [name, look, size] of [
  ['night', { mode: 'dark' }, null], ['english', { locale: 'en' }, null], ['caramel', { theme: 'kitten-caramel' }, null], ['tablet', {}, { width: 820, height: 1180 }], ['window', {}, { width: 1366, height: 657 }],
] as const) {
  test(`the lab in other rooms and windows: ${name}`, async ({ browser, baseURL }, info) => {
    test.skip(Boolean(size) && info.project.name === 'phone', 'The size is its own.');
    const page = await inWindow(browser, baseURL!, size, look);
    for (const [attribute, value] of [['data-mode', 'mode' in look ? look.mode : 'light'], ['data-theme', 'theme' in look ? look.theme : 'sage-whiskers'], ['lang', 'locale' in look ? look.locale : 'ar']] as const) await expect(page.locator('html')).toHaveAttribute(attribute, value);
    await press(page, /شغّل STP|Turn STP on/);
    await settled(page);
    await page.screenshot({ path: `pictures/${info.project.name}-look-${name}.png` });
    expect.soft(await astray(page)).toEqual([]);
    expect(await wrong(page)).toEqual([]);
  });
}

/** The second part, where everything can be done in the lab that there is to do. */
async function openAtTheTree(learner: Person) {
  let now = await open(learner);
  for (let i = 0; !(now.step === 'explain' && now.part === 1); i += 1) {
    const kind = now.step === 'recall' ? 'answer' : now.step === 'explain' ? 'ready' : 'continue';
    now = await learner.post<Session>(`/study-sessions/${now.id}/actions`, { client_id: `w-${i}-${now.id}`.slice(0, 60), version: now.version, kind, ...(kind === 'answer' ? { answer: (await answerKey(now.question!.id))[now.question!.id], confidence: 3, response_ms: 4000 } : {}) });
  }
  await learner.page.reload();
  await expect(learner.page.getByRole('heading', { level: 1, name: 'بروتوكول شجرة الامتداد' })).toBeVisible();
}

test('on a phone the lab comes back into view when something is pressed below it, and a key keeps its place', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'phone', 'on a wide window nothing lies over the scene');
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await openAtTheTree(learner);
  await settled(page);
  const send = page.getByRole('button', { name: 'ابعت بث من SW1' });
  // The thumb brings the button up, and with it the sheet goes over the scene.
  await page.evaluate(() => window.scrollTo(0, 260));
  await expect(send).toBeInViewport({ ratio: 1 });
  expect((await astray(page)).join(), 'the scene lies under the sheet').toContain('meets the sheet');
  await send.tap();
  // What was pressed happens on the scene, and the first switch is reached after a second.
  await expect.poll(() => astray(page), { timeout: 900, intervals: [100] }).toEqual([]);
  await expect(page.getByText(/البث وصل كل سويتش مرة واحدة/)).toBeInViewport();

  // With a key the page stays, or what has the focus would be gone from the window.
  await new Keys(page).button('ابعت بث من SW1');
  await page.waitForTimeout(500);
  await expect(send).toBeFocused();
  await expect(send).toBeInViewport({ ratio: 1 });
});

test('on a phone the scene, the name of the part, its first words and what can be done lie in one window', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'phone', 'on a wide window they stand side by side');
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await openAtTheTree(learner);
  // The phone of the chosen picture, a common one, and a small one: there the steps of the tree come after a short movement of the thumb.
  for (const [width, height, seen] of [[390, 844, ['name', 'words', 'told', 'priority', 'steps']], [412, 839, ['name', 'words', 'told', 'priority', 'steps']], [360, 740, ['name', 'words', 'told', 'priority']]] as const) {
    await page.setViewportSize({ width, height });
    await settled(page);
    const at = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const all = { name: box('.stp-sheet h1'), words: box('.stp-sheet .reading p'), told: box('.stp-told p'), priority: box('.stp-stepper'), steps: box('.stp-stages') };
      const foot = box('.stp-sheet .safe-bottom').top;
      return { order: Object.values(all).map((r) => r.top), seen: Object.entries(all).filter(([, r]) => r.bottom <= foot + 1).map(([name]) => name), scene: box('.stp-sheet').top / innerHeight };
    });
    expect(at.order, 'one after the other').toEqual([...at.order].sort((a, b) => a - b));
    expect(at.seen, `${width} by ${height}`).toEqual([...seen]);
    expect(at.scene, 'the part of the window that the scene has').toBeGreaterThan(0.42);
  }
});

test('what is opened beside the lesson opens where it can be seen', async ({ browser, baseURL }, info) => {
  for (const size of info.project.name === 'phone' ? [null] : [null, { width: 1180, height: 820 }, { width: 1366, height: 657 }]) {
    const page = await inWindow(browser, baseURL!, size);
    for (const name of ['اسأل عن الجزء ده', 'ملاحظاتك']) {
      await press(page, name);
      const panel = page.getByRole(info.project.name === 'phone' ? 'dialog' : 'complementary', { name });
      await expect(panel, `${name} in ${JSON.stringify(size)}`).toBeInViewport({ ratio: 0.95 });
      if (info.project.name === 'phone') { await page.keyboard.press('Escape'); await expect(panel).toHaveCount(0); }
    }
    await page.context().close();
  }
});

test('the scene stays where it is when its lowest cable gets the focus', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'phone', 'on a wide window the whole scene is in it');
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await page.setViewportSize({ width: 360, height: 740 });
  await openAtTheTree(learner);
  await settled(page);
  const top = () => page.locator('.stp-name').first().evaluate((e) => Math.round(e.getBoundingClientRect().top));
  const before = await top();
  // From something on the sheet to the cable that lies half under its edge.
  await press(page, 'المنفذ المتوقف');
  await page.getByRole('button', { name: 'كابل SW2-SW3' }).focus();
  await page.waitForTimeout(250);
  expect(await top(), 'the name of the first switch').toBe(before);
});

/** Letters of the scene that something drawn after them lies on. A line is higher than its letters, so the ink itself is measured. */
const crowded = (page: Page) => page.evaluate(() => {
  const pen = document.createElement('canvas').getContext('2d')!;
  const ink = (e: Element) => {
    const text = e.textContent!.trim();
    if (!text || e.matches('.stp-name')) return e.getBoundingClientRect();
    const [range, style] = [document.createRange(), getComputedStyle(e)];
    range.selectNodeContents(e);
    const line = range.getBoundingClientRect();
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const m = pen.measureText(text);
    const base = line.top + (line.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    return new DOMRect(line.left, base - m.actualBoundingBoxAscent, line.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  };
  const all = [...document.querySelectorAll('.stp-cut, .stp-port, .stp-sign, .stp-stop > :last-child, .stp-name')].filter((e) => e.checkVisibility());
  return all.flatMap((under, i) => all.slice(i + 1).flatMap((over) => {
    const [r, o] = [ink(under), over.getBoundingClientRect()];
    const [x, y] = [Math.min(r.right, o.right) - Math.max(r.left, o.left), Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top)];
    return x < 1 || y < 1 ? [] : [`"${over.textContent || 'x'}" lies on "${under.textContent || 'x'}" by ${Math.round(x)}x${Math.round(y)}`];
  }));
});

for (const size of [{ width: 390, height: 844 }, { width: 360, height: 740 }, { width: 820, height: 1180 }]) {
  test(`no word of the scene lies on another, whichever switch is the root and whichever cable is cut: ${size.width}`, async ({ browser, baseURL }, info) => {
    test.skip((info.project.name === 'phone') !== (size.width < 700), 'a window of the other kind');
    test.setTimeout(80_000);
    const learner = await Person.create(browser, baseURL!, { still: true });
    const { page } = learner;
    await page.setViewportSize(size);
    await openAtTheTree(learner);
    await settled(page);
    await press(page, 'المنفذ المتوقف');
    const shown = async () => { const show = page.getByRole('button', { name: 'ورّيني' }); if (await show.isVisible()) await show.click(); };
    const cut = async (link: string, done: boolean) => { await page.getByRole('button', { name: `كابل ${link}${done ? '، مقطوع' : ''}`, exact: true }).focus(); await page.keyboard.press('Enter'); };
    for (const root of ['SW1', 'SW2', 'SW3']) {
      const name = page.locator('.stp-switch', { hasText: root });
      await name.click();
      while (await name.locator('.stp-root').count() === 0) { await press(page, `قلّل أولوية ${root} بـ 4096`); await shown(); }
      for (const link of ['SW1-SW2', 'SW1-SW3', 'SW2-SW3']) {
        await cut(link, false);
        await expect(page.locator('.stp-cut')).toBeVisible();
        await expect.poll(() => crowded(page), { message: `${root} is the root, ${link} is asked about`, timeout: 1500 }).toEqual([]);
        await shown();
        await expect.poll(() => crowded(page), { message: `${root} is the root, ${link} is cut`, timeout: 1500 }).toEqual([]);
        expect(await astray(page), `${root} is the root, ${link} is cut`).toEqual([]);
        await cut(link, true); await shown();
      }
    }
  });
}

test('without a network the lab goes on, and what says so covers nothing of it', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await openAtTheTree(learner);
  await settled(page);
  await page.context().setOffline(true);
  const strip = page.getByText('مفيش نت دلوقتي');
  await expect(strip).toBeVisible();
  const { x, y, width, height } = (await strip.boundingBox())!;
  const covered = await page.evaluate((s) => [...document.querySelectorAll('.stp-name, .stp-bar, .stp-table summary, .stp-sheet h1')].filter((e) => {
    const r = e.getBoundingClientRect();
    return e.checkVisibility() && r.left < s.right - 1 && r.right > s.left + 1 && r.top < s.bottom - 1 && r.bottom > s.top + 1;
  }).map((e) => `${e.className} ${e.textContent!.slice(0, 20)}`), { left: x, right: x + width, top: y, bottom: y + height });
  expect(covered).toEqual([]);
  // The whole room is still in the window, down to its one button.
  await expect(page.getByRole('button', { name: 'فهمت، اسألني' })).toBeInViewport({ ratio: 1 });
  await press(page, 'المنفذ المتوقف');
  await expect(page.getByText(/وصلة SW2-SW3 زيادة/)).toBeVisible();
});

test('while a question is open the lab rests, and nothing shows through its photograph', async ({ browser, baseURL }) => {
  const page = await inWindow(browser, baseURL!, null);
  await press(page, 'فهمت، اسألني');
  await expect(page.locator('.stp-room')).toContainText('المعمل مستنيك لحد ما تجاوب');
  await settled(page);
  // Under the photograph lies a drawing for whoever cannot fetch it, a little wider than the switches. With it or without it, the page looks the same.
  const corners = await page.locator('.stp-under rect').evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return [r.left + 5, r.top + 5] as const; }).filter(([x, y]) => x > 4 && y > 4));
  expect(corners.length).toBeGreaterThan(0);
  const light = async () => { const all: number[] = []; for (const [x, y] of corners) all.push(Math.round(await lightAt(page, x, y))); return all; };
  const seen = await light();
  await page.addStyleTag({ content: '.stp-under { visibility: hidden; }' });
  const alone = await light();
  expect(Math.max(...seen.map((v, i) => Math.abs(v - alone[i]!)))).toBeLessThan(3);
});
