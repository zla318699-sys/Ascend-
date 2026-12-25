/** The ways through the app: thirteen places in groups with names, on a wide page and on a phone, and one of them is always marked. */
import { expect, type Locator, type Page } from '@playwright/test';
import { Person } from './helpers';
import { test } from './pages';

const MINE = { اليوم: '/', ذاكر: '/study', المكتبة: '/library', المراجعة: '/review' };
const PLANS = { الخطة: '/plan', الامتحانات: '/exams', مستواك: '/insights', الأخطاء: '/mistakes' };
const STUDIO = { المحاكاة: '/studio', الخريطة: '/map', القصر: '/review/palace', الملاحظات: '/notes' };
const nav = (page: Page) => page.getByRole('navigation', { name: 'التنقل الأساسي' }).filter({ visible: true });
const listed = async (list: Locator) => { await expect(list).toBeVisible(); return list.getByRole('link').evaluateAll((links) => Object.fromEntries(links.map((l) => [l.textContent, l.getAttribute('href')]))); };
const ways = (page: Page, group: string) => listed(nav(page).getByRole('list', { name: group }));

test.describe('on a wide page', () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== 'desktop', 'a phone has a bar'); });

  test('the places stand in groups with names, and nothing that was there is gone', async ({ people }) => {
    const { page } = people.learner;
    await page.goto('/');
    expect(await ways(page, 'مساحتي')).toEqual(MINE);
    expect(await ways(page, 'التخطيط والتقييم')).toEqual(PLANS);
    expect(await ways(page, 'الاستوديو')).toEqual(STUDIO);
    await expect(nav(page).getByRole('link', { name: 'اسأل' })).toHaveAttribute('href', '/ask');
    const last = nav(page).getByRole('link', { name: 'الإعدادات' });
    await expect(last).toHaveAttribute('href', '/settings');
    // All of it is in sight at once on a laptop, without scrolling inside the rail.
    for (const size of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }]) { await page.setViewportSize(size); await expect(last).toBeInViewport({ ratio: 1 }); }
  });

  test('exactly one place is marked, and it is the one that is open', async ({ people }) => {
    const { page } = people.learner;
    for (const [path, name] of [['/', 'اليوم'], ['/review', 'المراجعة'], ['/review/palace', 'القصر'], [people.learnerPages.map!, 'الخريطة'], [people.learnerPages.lessons!, 'المكتبة'], ['/studio/topology', 'المحاكاة'], [people.learnerPages.talk!, 'اسأل'], ['/settings/study', 'الإعدادات'], ['/mistakes', 'الأخطاء']]) {
      await page.goto(path!);
      await expect(nav(page).locator('[aria-current]'), path).toHaveText([name!]);
    }
  });

  test('it folds to a narrow rail that keeps every name, and stays as it was left', async ({ people }) => {
    const { page } = people.pupil;
    await page.goto('/plan');
    const main = page.locator('main');
    const before = (await main.boundingBox())!.width;
    await nav(page).getByRole('button', { name: 'صغّر القايمة' }).click();
    await expect.poll(async () => (await main.boundingBox())!.width).toBeGreaterThan(before + 120);
    await page.reload();
    const library = nav(page).getByRole('link', { name: 'المكتبة', exact: true });
    await expect(nav(page).getByRole('button', { name: 'وسّع القايمة' })).toHaveAttribute('aria-expanded', 'false');
    expect(await ways(page, 'الاستوديو')).toEqual(STUDIO);
    // The name is shown beside the picture to whoever points at it or comes to it with the keyboard, and Escape puts it away.
    const name = library.getByText('المكتبة');
    const seen = () => name.evaluate((e) => { const b = e.getBoundingClientRect(); return b.width > 20 && document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === e; });
    expect(await seen()).toBe(false);
    await library.hover();
    await expect.poll(seen).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(seen).toBe(false);
    await page.mouse.move(600, 400);
    await library.focus();
    await expect.poll(seen).toBe(true);
    await nav(page).getByRole('button', { name: 'وسّع القايمة' }).click();
    await expect.poll(async () => (await main.boundingBox())!.width).toBeLessThan(before + 4);
  });
});

test.describe('on a phone', () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== 'phone', 'a wide page has a rail'); });

  test('five ways above the thumb, and an index of the rest one tap away', async ({ people }) => {
    const { page } = people.learner;
    await page.goto('/');
    const more = nav(page).getByRole('button', { name: 'المزيد' });
    await expect(nav(page).locator('a, button')).toHaveText(['اليوم', 'ذاكر', 'المكتبة', 'المراجعة', 'المزيد']);
    await more.click();
    const sheet = page.getByRole('dialog', { name: 'المزيد' });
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
    await expect(more).toHaveAttribute('data-here', '');
  });
});

test('classes are shown to who has them, and a learner alone finds the way in where the account is', async ({ people, browser, baseURL }) => {
  const alone = await Person.create(browser, baseURL!);
  await alone.page.goto('/settings/account');
  await expect(alone.page.locator('main').getByRole('link', { name: 'انضم لفصل' })).toHaveAttribute('href', '/classes');
  const names = async (page: Page) => {
    await page.goto('/');
    if (test.info().project.name !== 'desktop') await nav(page).getByRole('button', { name: 'المزيد' }).click();
    const places = (test.info().project.name === 'desktop' ? nav(page) : page.getByRole('dialog')).getByRole('link');
    await expect(places.filter({ hasText: 'الإعدادات' })).toBeVisible();
    return places.allTextContents();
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
