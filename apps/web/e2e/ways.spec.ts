/** The ways through the app: on a wide page a rail of pictures with their names, on a phone a bar, and behind both an index of the rest by its groups. One way is always marked. */
import { expect, type Locator, type Page } from '@playwright/test';
import { Person } from './helpers';
import { faint } from './looked';
import { test } from './pages';

const PLANS = { الخطة: '/plan', الامتحانات: '/exams', مستواك: '/insights', الأخطاء: '/mistakes' };
const STUDIO = { المحاكاة: '/studio', الخريطة: '/map', القصر: '/review/palace', الملاحظات: '/notes' };
const nav = (page: Page) => page.getByRole('navigation', { name: 'التنقل الأساسي' }).filter({ visible: true });
const listed = async (list: Locator) => { await expect(list).toBeVisible(); return list.getByRole('link').evaluateAll((links) => Object.fromEntries(links.map((l) => [l.textContent, l.getAttribute('href')]))); };

const RAIL = { اليوم: '/', ذاكر: '/study', المراجعة: '/review', المكتبة: '/library', الخطة: '/plan', الامتحانات: '/exams', مستواك: '/insights' };
const more = (page: Page) => nav(page).getByRole('button', { name: 'المزيد' });
const index = (page: Page) => page.getByRole('dialog', { name: 'المزيد' });

test.describe('on a wide page', () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== 'desktop', 'a phone has a bar'); });

  test('each place in the rail is a picture with its name under it, in every window', async ({ people }) => {
    const { page } = people.learner;
    await page.goto('/');
    expect(await listed(nav(page).getByRole('list'))).toEqual(RAIL);
    // The name is always there: it does not wait for a pointer, and no other rail hides it.
    await expect(nav(page).getByRole('button')).toHaveText(['المزيد', '', '']);
    const places = nav(page).locator('ul a, ul button');
    const seen = () => places.evaluateAll((all) => all.map((e) => {
      const [box, sign] = [e.getBoundingClientRect(), e.querySelector('svg')!.getBoundingClientRect()];
      const words = document.createRange(); words.selectNodeContents(e.lastElementChild!); const name = words.getBoundingClientRect();
      const middle = (r: DOMRect) => r.left + r.width / 2;
      const wrong = [];
      if (name.top < sign.bottom - 1) wrong.push('its name does not stand under its picture');
      if (Math.abs(middle(name) - middle(box)) > 2 || Math.abs(middle(sign) - middle(box)) > 2) wrong.push('it does not stand in the middle');
      if (name.left < box.left || name.right > box.right || name.bottom > box.bottom) wrong.push('its name goes over the edge');
      if (box.height < 44 || box.width < 44) wrong.push(`it is ${Math.round(box.width)} by ${Math.round(box.height)}`);
      if (box.bottom > innerHeight || document.elementFromPoint(middle(name), name.top + name.height / 2)?.closest('a, button') !== e) wrong.push('it is not in sight');
      return `${e.textContent} ${wrong.join(', ')}`.trim();
    }));
    const names = [...Object.keys(RAIL), 'المزيد'];
    for (const [width, height] of [[1440, 1060], [1440, 900], [1366, 768], [1366, 650], [1024, 600]] as const) {
      await page.setViewportSize({ width, height });
      expect(await seen(), `${width} x ${height}`).toEqual(names);
      expect(Math.round((await nav(page).boundingBox())!.width)).toBe(104);
      for (const name of ['دوّر', 'التنبيهات']) await expect(nav(page).getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    }
  });

  test('in letters twice as large the rail can be moved, and nothing in it lies on anything else', async ({ people }) => {
    const { page } = people.learner;
    await page.goto('/');
    await expect(more(page)).toBeVisible();
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    for (const [width, height] of [[1440, 900], [1366, 650]] as const) {
      await page.setViewportSize({ width, height });
      const touching = await nav(page).evaluate((rail) => {
        const all = [...rail.querySelectorAll('a, button')].map((e) => ({ name: e.textContent || e.getAttribute('aria-label')!, at: e.getBoundingClientRect() }));
        return all.flatMap((a, i) => all.slice(i + 1).filter((b) => Math.min(a.at.right, b.at.right) - Math.max(a.at.left, b.at.left) > 1 && Math.min(a.at.bottom, b.at.bottom) - Math.max(a.at.top, b.at.top) > 1).map((b) => `${a.name} and ${b.name}`));
      });
      expect(touching, `${width} x ${height}`).toEqual([]);
      const last = nav(page).getByRole('button').last();
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 1 });
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  });

  test('nothing that was there is gone: the rest stands behind "more", in its groups', async ({ people }) => {
    const { page } = people.learner;
    await page.goto('/');
    await more(page).click();
    await expect(index(page).getByRole('button', { name: 'دوّر' })).toBeVisible();
    expect(await listed(index(page).getByRole('list', { name: 'التخطيط والتقييم' }))).toEqual({ الأخطاء: '/mistakes' });
    expect(await listed(index(page).getByRole('list', { name: 'الاستوديو' }))).toEqual(STUDIO);
    expect(await listed(index(page).getByRole('list', { name: 'غير كده' }))).toMatchObject({ اسأل: '/ask', الإعدادات: '/settings' });
    for (const link of await index(page).getByRole('link').all()) await expect(link).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(index(page)).toBeHidden();
    await expect(more(page)).toBeFocused();
  });

  test('exactly one place is marked, and it is the one that is open', async ({ people }) => {
    const { page } = people.learner;
    for (const [path, name] of [['/', 'اليوم'], ['/review', 'المراجعة'], [people.learnerPages.lessons!, 'المكتبة'], ['/plan', 'الخطة'], ['/exams', 'الامتحانات'], ['/insights', 'مستواك']]) {
      await page.goto(path!);
      await expect(nav(page).locator('[aria-current]'), path).toHaveText([name!]);
      await expect(more(page), path).not.toHaveAttribute('data-here');
    }
    // What is open may be one of the rest. Then "more" is where the reader is, and in the index it is the one that is marked.
    for (const [path, name] of [['/review/palace', 'القصر'], [people.learnerPages.map!, 'الخريطة'], ['/studio/topology', 'المحاكاة'], [people.learnerPages.talk!, 'اسأل'], ['/settings/study', 'الإعدادات'], ['/mistakes', 'الأخطاء'], ['/notes', 'الملاحظات']]) {
      await page.goto(path!);
      await expect(more(page), path).toHaveAttribute('data-here', '');
      await expect(nav(page).locator('[aria-current]'), path).toHaveCount(0);
      await more(page).click();
      await expect(index(page).locator('[aria-current]'), path).toHaveText([name!]);
      await page.keyboard.press('Escape');
    }
  });

  test('the bell stands in the rail of every page, and only there', async ({ people }) => {
    const { page } = people.learner;
    for (const path of ['/', '/plan']) {
      await page.goto(path);
      await expect(page.getByRole('button', { name: /^التنبيهات/ }), path).toHaveCount(1);
    }
    await nav(page).getByRole('button', { name: /^التنبيهات/ }).click();
    await expect(page.getByRole('dialog', { name: 'التنبيهات' })).toBeVisible();
  });
});

test('the names of the ways can be read in all nine styles, by day and by night, over whatever passes behind them', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await learner.post('/starters/switching');
  for (const style of ['botanical', 'glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism']) for (const mode of ['light', 'dark']) {
    await learner.patch('/me/preferences', { style, mode, power: 'full' });
    // Today has a photograph behind them, and a page of work has paper and velvet.
    for (const path of ['/', '/exams']) {
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-style', style);
      await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
      await expect(page.locator('main h1').first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect.soft(await faint(page, 'nav[data-chrome]'), `${style} ${mode} ${path}`).toEqual([]);
    }
  }
});

test.describe('on a phone', () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== 'phone', 'a wide page has a rail'); });

  test('five ways above the thumb, and an index of the rest one tap away', async ({ people }) => {
    const { page } = people.learner;
    await page.goto('/');
    await expect(nav(page).locator('a, button')).toHaveText(['اليوم', 'ذاكر', 'المكتبة', 'المراجعة', 'المزيد']);
    await more(page).click();
    const sheet = index(page);
    await expect(sheet.getByRole('button', { name: 'دوّر' })).toBeVisible();
    expect(await listed(sheet.getByRole('list', { name: 'التخطيط والتقييم' }))).toEqual(PLANS);
    expect(await listed(sheet.getByRole('list', { name: 'الاستوديو' }))).toEqual(STUDIO);
    // The whole index is in sight at once, and each way is large enough for a thumb.
    for (const link of await sheet.getByRole('link').all()) { await expect(link).toBeInViewport({ ratio: 1 }); expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44); }
    await sheet.getByRole('link', { name: 'القصر' }).click();
    await expect(page).toHaveURL('/review/palace');
    await expect(sheet).toBeHidden();
    // What is open is one of the rest, so "more" is where the reader is, and not the review whose address it begins with.
    await expect(nav(page).locator('[aria-current]')).toHaveCount(0);
    await expect(more(page)).toHaveAttribute('data-here', '');
  });
});

test('on a phone the names in the bar are 15 px and stand whole in their places, also on the smallest one and in letters twice as large', async ({ browser, baseURL }) => {
  test.skip(test.info().project.name !== 'phone', 'a wide page has a rail');
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  for (const locale of ['ar', 'en']) {
    await learner.patch('/me/preferences', { locale });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('[data-dock]')).toBeVisible();
    for (const letters of [1, 2]) for (const width of [430, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate((n) => { document.documentElement.style.fontSize = `${n * 100}%`; }, letters);
      const wrong = await page.locator('[data-dock]').evaluate((bar) => {
        const names = [...bar.querySelectorAll('a, button')].map((e) => { const words = document.createRange(); words.selectNodeContents(e.lastChild!); return { text: e.textContent!, box: e.getBoundingClientRect(), name: words.getBoundingClientRect(), lines: words.getClientRects().length, size: parseFloat(getComputedStyle(e).fontSize) }; });
        return names.flatMap(({ text, box, name, lines, size }, i) => [
          ...(size < 15 ? [`${text}: ${size} px`] : []), ...(lines > 1 ? [`${text}: on ${lines} lines`] : []),
          ...(name.left < 0 || name.right > innerWidth || name.width > box.width + 1 ? [`${text}: ${Math.round(name.width)} wide in ${Math.round(box.width)}`] : []),
          ...names.slice(i + 1).filter((o) => o.name.left < name.right + 1 && name.left < o.name.right + 1).map((o) => `${text} touches ${o.text}`),
        ]);
      });
      expect.soft(wrong, `${locale}, ${width} px, letters x ${letters}`).toEqual([]);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  }
});

test('the bar steps aside while somebody writes, and does not come back under what presses a button', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s keyboard');
  const { page } = await Person.create(browser, baseURL!, { still: true });
  const bar = page.locator('[data-dock]');
  const join = page.getByRole('button', { name: 'انضم', exact: true });
  for (const press of [
    (x: number, y: number) => page.touchscreen.tap(x, y),
    // Whoever has a mouse on a low window presses, and lets go a moment later.
    async (x: number, y: number) => { await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(250); await page.mouse.up(); },
  ]) {
    await page.setViewportSize({ width: 412, height: 839 });
    await page.goto('/classes');
    await page.getByLabel('الكود').tap();
    await page.setViewportSize({ width: 412, height: 508 });
    await page.keyboard.insertText('ZZZZ-ZZZZ');
    await expect(bar).toBeHidden();
    // On a longer page the button stands where the bar would be.
    const from = (await join.boundingBox())!;
    await page.locator('main').evaluate((e, by) => { e.style.marginTop = `${by}px`; }, 508 - 45 - (from.y + from.height / 2));
    const { x, y, width, height } = (await join.boundingBox())!;
    expect(y + height / 2).toBeGreaterThan(440);
    await press(x + width / 2, y + height / 2);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/classes$/);
    await expect(bar).toBeVisible();
  }
});

test('classes are shown to who has them, and a learner alone finds the way in where the account is', async ({ people, browser, baseURL }) => {
  const alone = await Person.create(browser, baseURL!);
  await alone.page.goto('/settings/account');
  await expect(alone.page.locator('main').getByRole('link', { name: 'انضم لفصل' })).toHaveAttribute('href', '/classes');
  const names = async (page: Page) => {
    await page.goto('/');
    await expect(more(page)).toBeVisible();
    const near = await nav(page).getByRole('link').allTextContents();
    await more(page).click();
    await expect(index(page).getByRole('link', { name: 'الإعدادات' })).toBeVisible();
    return [...near, ...(await index(page).getByRole('link').allTextContents())];
  };
  expect(await names(alone.page)).not.toContain('الفصول');
  expect(await names(people.teacher.page)).toContain('الفصول');
  expect(await names(people.pupil.page)).toContain('الفصول');
});

test('the map opens at a subject of the learner, and another one is one choice away', async ({ people }) => {
  const { page } = people.learner;
  await page.goto('/map');
  await expect(page).toHaveURL(/\/library\/[0-9a-f-]+\/map$/);
  const other = page.getByLabel('خريطة مادة');
  await other.selectOption({ label: 'Computer Services' });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Computer Services');
  await expect(page).toHaveURL(/\/map$/);
});
