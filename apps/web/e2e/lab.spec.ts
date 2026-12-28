/** The lesson on spanning tree happens in its lab: explained, tried, asked, marked and put down for review, on a phone and on a laptop. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { answerInPage, answerKey, Person } from './helpers';

interface Session { id: string; version: number; step: string; part: number; question: Parameters<typeof answerInPage>[1] | null; explain: { title: string } | null }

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
  await expect(learner.page.getByRole('region', { name: 'معمل شجرة الامتداد' })).toBeVisible();
  return session;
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

/** What is written on the scene lies on it, and not under the bar, the words below it or the sheet. */
const astray = (page: Page) => page.evaluate(() => {
  const box = (s: string) => document.querySelector(s)?.getBoundingClientRect();
  const [bar, dock, sheet, stage] = [box('.stp-bar')!, box('.stp-dock'), box('.stp-sheet')!, box('.stp-stage')!];
  const meets = (a: DOMRect, b?: DOMRect) => Boolean(b) && a.left < b!.right - 1 && a.right > b!.left + 1 && a.top < b!.bottom - 1 && a.bottom > b!.top + 1;
  const drawn = document.querySelector<HTMLImageElement>('.stp-picture:last-of-type');
  const scene = stage.height < innerHeight * 0.4 || !drawn?.naturalWidth ? [`the scene is ${Math.round(stage.height)} high in a window of ${innerHeight}, and its picture ${drawn?.naturalWidth ?? 'is not there'}`] : [];
  return [...scene, ...[...document.querySelectorAll<HTMLElement>('.stp-port, .stp-stop, .stp-cut, .stp-name')].flatMap((e) => {
    const r = e.getBoundingClientRect();
    const out = r.left < 0 || r.right > innerWidth || r.top < 0;
    return out || meets(r, bar) || meets(r, dock) || meets(r, sheet) ? [`${e.textContent} ${[r.left, r.top, r.right, r.bottom].map(Math.round).join(' ')}${meets(r, bar) ? ' under the bar' : meets(r, dock) ? ' under the dock' : meets(r, sheet) ? ' under the sheet' : ''}`] : [];
  })];
});
const wrong = async (page: Page) => (await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();
/** Until the picture of the new state has taken its place. */
const settled = async (page: Page) => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(700); };

test('the whole lesson: explanation, lab, question, marking and the days of review', async ({ browser, baseURL }, info) => {
  test.setTimeout(150_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const finger = info.project.name === 'phone';
  const shot = camera(page, info);
  let now = await open(learner);
  page.on('response', async (r) => { if (/study-sessions\/[^/]+(\/actions)?$/.test(new URL(r.url()).pathname) && r.ok()) now = (await r.json()) as Session; });
  const tried = new Set<string>();
  const seen = new Set<string>();

  for (let i = 0; i < 60 && now.step !== 'summary'; i += 1) {
    const { step, version, explain } = now;
    if (step === 'explain') {
      const part = explain!.title;
      if (part === 'عاصفة البث' && !tried.has(part)) {
        await settled(page); await shot('storm');
        expect(await wrong(page)).toEqual([]);
        await press(page, 'ابعت بث من SW1'); await press(page, 'ابعت بث من SW1');
        await expect(page.getByText(/إطارين بيلفوا/)).toBeVisible();
        await shot('storm-sent');
        await press(page, 'شغّل STP'); await settled(page); await shot('storm-ended');
      } else if (part === 'بروتوكول شجرة الامتداد' && !tried.has(part)) {
        await settled(page); await shot('tree-root');
        await press(page, 'المنفذ المتوقف'); await settled(page); await shot('tree-blocked');
        expect.soft(await astray(page)).toEqual([]);
        expect(await wrong(page)).toEqual([]);
        await touch(page, 'SW1-SW3', finger);
        await expect(page.getByRole('group', { name: 'قطعت SW1-SW3. هيفضل فيه منفذ متوقف؟' })).toBeVisible();
        await shot('tree-asked');
        await press(page, 'لأ، ولا واحد');
        await expect(page.getByText('توقّعك صح.')).toBeVisible();
        await settled(page); await shot('tree-cut');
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
      await press(page, 'فهمت، اسألني');
    } else if (step === 'recall') {
      await expect(page.locator('.stp-room')).toContainText('المعمل مستنيك لحد ما تجاوب');
      await expect(page.getByRole('region', { name: 'معمل شجرة الامتداد' })).toHaveCount(0);
      if (!seen.has(step)) { await settled(page); await shot('question'); expect(await wrong(page)).toEqual([]); }
      const key = (await answerKey(now.question!.id))[now.question!.id]!;
      if (!seen.has(step)) await press(page, 'مش فاكر');
      else {
        await answerInPage(page, now.question!, key);
        await page.getByRole('radio', { name: 'متأكد', exact: true }).check({ force: true });
        await press(page, 'سجّل إجابتك');
      }
      seen.add(step);
    } else if (step === 'repair') {
      if (!seen.has(step)) { await settled(page); await shot('explained-again'); }
      seen.add(step);
      await press(page, 'تمام، اسألني تاني');
    } else if (step === 'link') {
      if (!seen.has(step)) await shot('linked');
      seen.add(step);
      await page.getByRole('button', { name: 'كمّل', exact: true }).click();
    } else {
      const kind = `marked-${tried.size}`;
      if (!seen.has(kind)) { await settled(page); await shot(kind); }
      seen.add(kind);
      await press(page, /^(كمّل|اشرحهالي تاني|جرّب سؤال تاني عليها)$/);
    }
    await expect.poll(() => now.version, { timeout: 15_000 }).toBeGreaterThan(version);
  }
  await expect(page.getByRole('heading', { name: 'خلصت الدرس' })).toBeVisible();
  await expect(page.getByText('مواعيد المراجعة')).toBeVisible();
  await settled(page); await shot('done');
  expect([...tried]).toEqual(['عاصفة البث', 'بروتوكول شجرة الامتداد', 'Root Bridge', 'أدوار المنافذ في STP']);
});

test('the lab is used from the keyboard alone, and nothing in it moves for whoever asked for stillness', async ({ browser, baseURL }, info) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  const shot = camera(page, info);
  await open(learner);
  const go = async (name: string | RegExp, key = 'Enter') => {
    const target = page.getByRole('button', { name }).first();
    await expect(target).toBeVisible();
    for (let i = 0; i < 40 && !(await target.evaluate((n) => n === document.activeElement)); i += 1) await page.keyboard.press('Tab');
    await expect(target).toBeFocused();
    await page.keyboard.press(key);
  };
  await go('ابعت بث من SW1');
  await expect(page.getByText(/الإطار بيلف ومش بيقف/)).toBeVisible();
  await go('شغّل STP');
  await go('ابعت بث من SW1');
  await settled(page); await shot('still-broadcast');
  // From the top again: the scene comes before the words under it.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await go('كابل SW1-SW3', ' ');
  await go('لأ، ولا واحد');
  await expect(page.getByText('توقّعك صح.')).toBeVisible();
  await go(/^SW3/);
  await go('قلّل أولوية SW3 بـ 4096');
  await page.getByRole('group', { name: /مين هيبقى الجذر/ }).getByRole('button', { name: 'SW3' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/SW3 هو الجذر: أولويته 28672/)).toBeVisible();
  // An animation that is over in the same moment is no movement.
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation && Number(a.effect!.getComputedTiming().endTime) > 50 && (a.effect as KeyframeEffect).target?.closest('.stp-stage')).map((a) => (a as CSSAnimation).animationName))).toEqual([]);
  await go('فهمت، اسألني');
  await expect(page.locator('.stp-room')).toContainText('المعمل مستنيك لحد ما تجاوب');
  // The question does not name its lesson, and still the room is the same after the page is loaded again.
  await page.reload();
  await expect(page.locator('.stp-room')).toContainText('المعمل مستنيك لحد ما تجاوب');
});

for (const [name, look, size] of [
  ['night', { mode: 'dark' }, null], ['english', { locale: 'en' }, null], ['caramel', { theme: 'kitten-caramel' }, null], ['tablet', {}, { width: 820, height: 1180 }], ['window', {}, { width: 1366, height: 657 }],
] as const) {
  test(`the lab in other rooms and windows: ${name}`, async ({ browser, baseURL }, info) => {
    test.skip(Boolean(size) && info.project.name === 'phone', 'The size is its own.');
    const learner = await Person.create(browser, baseURL!, { still: true });
    const { page } = learner;
    if (size) await page.setViewportSize(size);
    // The look belongs to the account: what is written on the device alone is gone a moment later.
    if (Object.keys(look).length > 0) await learner.patch('/me/preferences', look);
    const subject = await learner.post<{ id: string }>('/starters/switching');
    const lessons = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`);
    const session = await learner.post<Session>(`/lessons/${lessons.find((l) => l.title.includes('STP'))!.id}/sessions`);
    await page.goto(`/study/session/${session.id}`);
    for (const [attribute, value] of [['data-mode', 'mode' in look ? look.mode : 'light'], ['data-theme', 'theme' in look ? look.theme : 'sage-whiskers'], ['lang', 'locale' in look ? look.locale : 'ar']] as const) await expect(page.locator('html')).toHaveAttribute(attribute, value);
    await press(page, /شغّل STP|Turn STP on/);
    await settled(page);
    await page.screenshot({ path: `pictures/${info.project.name}-look-${name}.png` });
    expect.soft(await astray(page)).toEqual([]);
    expect(await wrong(page)).toEqual([]);
  });
}
