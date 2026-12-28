/** One person in two spaces. What the device keeps of one is not seen in the other, and is never sent to it. */
import { expect, test, type Page } from '@playwright/test';
import { Person, serviceWorkerReady, withDueCards } from './helpers';

interface Joined { organization: { id: string } }
type Changes = { notes: { title: string }[] };

async function inTwo(...[browser, baseURL]: Parameters<typeof Person.create>) {
  const owner = await Person.create(browser, baseURL, { kind: 'institute' });
  const { code } = await owner.post<{ code: string }>('/institute/codes', { role: 'student' });
  const learner = await Person.create(browser, baseURL);
  const home = (learner.me.organization as { id: string }).id;
  const place = (await learner.post<Joined>('/join', { code })).organization.id;
  /** The same person's own requests go where the app is now. */
  const follow = async () => { learner.me = await learner.get('/auth/me'); return (learner.me.organization as { id: string }).id; };
  const titles = async () => (await learner.get<Changes>('/notes/changes')).notes.map((n) => n.title).sort();
  return { owner, learner, home, place, follow, titles };
}
const move = async (page: Page, to: string | RegExp) => {
  await page.goto('/classes');
  await page.getByRole('button', { name: to }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا');
};
const TO_PLACE = 'افتح المساحة: معهد تجريبي', TO_HOME = 'افتح المساحة: مساحتي الشخصية';
const writing = (page: Page) => page.locator('[role=textbox].written');
const write = async (page: Page, title: string) => {
  await page.goto('/notes');
  await page.getByRole('button', { name: 'ملاحظة جديدة' }).first().click();
  await expect(page).toHaveURL(/\/notes\/.+/);
  await page.getByLabel('العنوان', { exact: true }).fill(title);
  await writing(page).click();
  await page.keyboard.type('كلام الملاحظة');
};

test('a note written at home stays at home, also when it had not been sent before the move', async ({ browser, baseURL }) => {
  test.setTimeout(110_000);
  const { learner, home, place, follow, titles } = await inTwo(browser, baseURL!);
  const { page } = learner;
  await write(page, 'وصلت من البيت');
  await expect.poll(titles, { timeout: 15_000 }).toEqual(['وصلت من البيت']);
  // The next one is written while nothing gets through, and the person moves on.
  await page.route('**/api/v1/notes/**', (route) => (route.request().method() === 'PUT' ? route.abort() : route.continue()));
  await write(page, 'لسه على الجهاز');
  await expect(page.locator('main p[role=status]').first()).toHaveText(/محفوظة على الجهاز/, { timeout: 15_000 });
  await move(page, TO_PLACE);
  expect(await follow()).toBe(place);
  await page.unroute('**/api/v1/notes/**');
  await page.goto('/notes');
  await expect(page.getByRole('button', { name: 'ملاحظة جديدة' }).first()).toBeVisible();
  // Time enough for a wrong thing to happen.
  await page.waitForTimeout(3500);
  await expect(page.getByText('وصلت من البيت')).toHaveCount(0);
  await expect(page.getByText('لسه على الجهاز')).toHaveCount(0);
  expect(await titles()).toEqual([]);
  await move(page, TO_HOME);
  expect(await follow()).toBe(home);
  await page.goto('/notes');
  await expect(page.getByText('لسه على الجهاز').first()).toBeVisible();
  await expect.poll(titles, { timeout: 15_000 }).toEqual(['لسه على الجهاز', 'وصلت من البيت']);
});

test('without a network the page of one space does not open in the other, and an answer waits for its own', async ({ browser, baseURL }) => {
  test.setTimeout(110_000);
  const { learner, home, follow } = await inTwo(browser, baseURL!);
  const { page } = learner;
  await withDueCards(learner);
  await page.goto('/');
  await serviceWorkerReady(page);
  await expect(page.getByText('Technical Reports').first()).toBeVisible();
  // One card is answered while nothing gets through.
  await page.route('**/api/v1/reviews', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
  await page.goto('/review');
  await page.getByRole('button', { name: 'مش فاكر' }).first().click();
  await page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' }).click();
  await expect(page.getByText('إجابة واحدة مستنية النت')).toBeVisible();
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/v1/reviews')) sent.push(r.url()); });
  await move(page, TO_PLACE);
  await page.unroute('**/api/v1/reviews');
  sent.length = 0;
  await page.goto('/review');
  await page.waitForTimeout(1500);
  expect(sent, 'an answer from home in another space').toEqual([]);
  await page.context().setOffline(true);
  await page.goto('/');
  await page.waitForTimeout(1500);
  await expect(page.getByText('Technical Reports')).toHaveCount(0);
  await page.goto('/review');
  await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toHaveCount(0);
  await page.context().setOffline(false);
  await move(page, TO_HOME);
  expect(await follow()).toBe(home);
  await page.goto('/review');
  await expect.poll(() => sent.length, { timeout: 15_000 }).toBeGreaterThan(0);
});

test('a page left open in one space neither reads nor writes in the other', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const { learner, place, titles } = await inTwo(browser, baseURL!);
  const { page } = learner;
  await learner.post('/subjects', { title: 'مادة البيت' });
  await write(page, 'قبل الحركة');
  await expect.poll(titles, { timeout: 15_000 }).toEqual(['قبل الحركة']);
  // Another tab of the same browser moves. The session is one, so this page is now in the wrong place.
  learner.me = await learner.post('/auth/switch', { org_id: place });
  await writing(page).click();
  await page.keyboard.type(' وبعدها');
  await page.waitForTimeout(4000);
  expect(await titles()).toEqual([]);
  // It notices, and shows where it is.
  await page.goto('/library');
  await expect(page.getByText('مادة البيت')).toHaveCount(0);
});
