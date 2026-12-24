/**
 * What the app looks like, against pictures of it: the nine styles, and the six rooms at night. The Style Lab shows a
 * page with fixed sample data, and the clock stands still, so a difference is a change of the look. After a change that
 * was meant, look at the new pictures and keep them: npx playwright test looks --project=desktop --update-snapshots=all
 */
import { expect, type Page } from '@playwright/test';
import { test } from './pages';

const STYLES = ['botanical', 'glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism'];
const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];

async function lab(page: Page, query: string) {
  await page.clock.setFixedTime(new Date('2026-12-24T10:00:00+02:00'));
  await page.goto(`/lab?screen=home&size=phone&${query}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
}
/** One frame of the Lab, once its letters and pictures are there. */
async function same(page: Page, at: number, name: string) {
  const frame = page.getByRole('img', { name: /بستايل/ }).nth(at);
  await frame.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // What lies under the frame's edge would wait to be seen, which never happens inside a picture.
  await expect.poll(() => frame.evaluate((e) => [...e.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.complete && i.naturalWidth > 0; }).every(Boolean)), { message: name }).toBe(true);
  await expect(frame).toHaveScreenshot(`${name}.png`);
}

test.beforeEach(({ page }, info) => { void page; test.skip(info.project.name !== 'desktop', 'one size is enough to see a change'); });

test('the nine styles look as they did', async ({ people }) => {
  test.setTimeout(90_000);
  const { page } = people.learner;
  await lab(page, '');
  for (const [i, style] of STYLES.entries()) await same(page, i, `style-${style}`);
});

test('the six rooms look as they did at night', async ({ people }) => {
  test.setTimeout(90_000);
  const { page } = people.teacher;
  await lab(page, 'style=botanical');
  await page.getByRole('radio', { name: 'داكن' }).first().check({ force: true });
  for (const room of ROOMS) { await page.locator('main select').first().selectOption(room); await same(page, 0, `room-${room}-night`); }
});
