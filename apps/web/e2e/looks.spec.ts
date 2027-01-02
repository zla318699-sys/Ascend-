/**
 * What the app looks like, against pictures of it: the nine styles, and the six rooms at night. The Style Lab shows a
 * page with fixed sample data, and the clock stands still, so a difference is a change of the look. After a change that
 * was meant, look at the new pictures and keep them: npx playwright test looks --project=desktop --update-snapshots=all
 */
import { expect, type Page } from '@playwright/test';
import { baseLook, test } from './pages';

const STYLES = ['botanical', 'glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism'];
const [WIDTH, RIM] = [216, 12];
const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];

async function lab(page: Page, query: string) {
  await page.clock.setFixedTime(new Date('2026-12-24T10:00:00+02:00'));
  await page.goto(`/lab?screen=home&size=phone&${query}`);
  // By its name, because the pages in the frames have headings as well, and may be there first.
  await page.getByRole('heading', { level: 1, name: 'معمل الأشكال' }).waitFor();
}
/** One frame of the Lab, once its letters and pictures are there. */
async function same(page: Page, at: number, name: string) {
  const frame = page.getByRole('img', { name: /بستايل/ }).nth(at);
  // One size, whatever gaps the page around it has.
  await frame.evaluate((e, w) => { (e as HTMLElement).style.width = `${w}px`; e.scrollIntoView({ block: 'center' }); }, WIDTH);
  await expect.poll(async () => (await frame.boundingBox())!.width).toBe(WIDTH);
  // On a whole pixel. How tall the page above it is depends on the reader's own look, and at half a pixel every letter is drawn anew.
  await frame.evaluate((e) => { const y = e.getBoundingClientRect().top; Object.assign((e as HTMLElement).style, { position: 'relative', top: `${Math.round(y) - y}px` }); });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // What lies under the frame's edge would wait to be seen, which never happens inside a picture.
  await expect.poll(() => frame.evaluate((e) => [...e.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.complete && i.naturalWidth > 0; }).every(Boolean)), { message: name }).toBe(true);
  // A picture that has come is not drawn before it has been read, and two pictures of the page without it are alike.
  await frame.evaluate((e) => Promise.all([...e.querySelectorAll('img')].map((i) => i.decode())));
  // Without its rim, which belongs to the page around it.
  const { x, y, width, height } = (await frame.boundingBox())!;
  if (name === 'style-spatial') console.log(`MEASURED ${await page.locator('html').getAttribute('data-style')} ${JSON.stringify(await frame.evaluate((e) => {
    const from = e.getBoundingClientRect(), say = (one: Element) => { const r = one.getBoundingClientRect(), c = getComputedStyle(one); return [one.className.toString().slice(0, 44), +(r.top - from.top).toFixed(3), +r.height.toFixed(3), c.rowGap, c.paddingTop, c.fontSize, c.lineHeight, c.borderTopWidth, c.transform.slice(0, 40), c.zoom]; };
    return [from.top, from.height, scrollY, say(e), ...[...e.querySelectorAll('.stage, .stage *, .t-strip, .t-journey')].slice(0, 26).map(say)];
  }))}`);
  // Each is asked about, also after one that differs, so that one run names every look that changed.
  await expect.soft(page).toHaveScreenshot(`${name}.png`, { clip: { x: x + RIM, y: y + RIM, width: width - 2 * RIM, height: height - 2 * RIM } });
}

test.beforeEach(({ page }, info) => { void page; test.skip(info.project.name !== 'desktop', 'one size is enough to see a change'); });
// A computer with two processors, such as GitHub's, draws less on its own: no shadow of leaves, no spheres, no blur.
const everything = (person: { patch: (path: string, data: unknown) => Promise<unknown> }) => person.patch('/me/preferences', { power: 'full' });

test('the nine styles look as they did', async ({ people }) => {
  test.setTimeout(90_000);
  const { page } = people.learner;
  await everything(people.learner);
  await lab(page, '');
  for (const [i, style] of STYLES.entries()) await same(page, i, `style-${style}`);
  await baseLook(people.learner);
});

test('the six rooms look as they did at night', async ({ people }) => {
  test.setTimeout(90_000);
  const { page } = people.teacher;
  await everything(people.teacher);
  await lab(page, 'style=botanical');
  await page.getByRole('radio', { name: 'داكن' }).first().check({ force: true });
  for (const room of ROOMS) { await page.locator('main select').first().selectOption(room); await same(page, 0, `room-${room}-night`); }
  await baseLook(people.teacher);
});

test('a look that is compared stays itself, whatever look the reader has', async ({ people }) => {
  test.setTimeout(120_000);
  const { learner } = people; const { page } = learner;
  await everything(learner);
  for (const style of ['maximal', 'realism', 'bento']) {
    await learner.patch('/me/preferences', { style, mode: 'dark' });
    await lab(page, '');
    await expect(page.locator('html')).toHaveAttribute('data-style', style);
    await page.getByRole('radio', { name: 'فاتح' }).first().check({ force: true });
    for (const [i, other] of STYLES.entries()) await same(page, i, `style-${other}`);
  }
  await baseLook(learner);
});
