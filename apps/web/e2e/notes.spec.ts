/** Notes: they are written anywhere, sent when they can be, and never lost without a word. */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { fixture, Person, serviceWorkerReady, signIn } from './helpers';

declare global { interface Window { __tops: Set<number> } }

interface Changes { notes: { id: string; title: string | null; body: string; rev: number; deleted?: boolean }[] }
const title = (page: Page) => page.getByLabel('العنوان', { exact: true });
const writing = (page: Page) => page.locator('[role=textbox].written');
const kept = (page: Page) => page.getByText('محفوظة في حسابك').first();

async function begin(page: Page, name: string) {
  await page.goto('/notes');
  await page.getByRole('button', { name: 'ملاحظة جديدة' }).first().click();
  await expect(page).toHaveURL(/\/notes\/.+/);
  await title(page).fill(name);
}

test('a note written without a connection is sent once when it returns', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await begin(page, 'أول ملاحظة');
  await serviceWorkerReady(page);
  await writing(page).click();
  await page.keyboard.type('MAC table');
  await expect(kept(page)).toBeVisible();
  await page.context().setOffline(true);
  await page.keyboard.type(' اتكتبت من غير نت');
  await expect(page.getByText('محفوظة على الجهاز. هتتبعت لما النت يرجع.').first()).toBeVisible();
  // Closing the page and opening it again, still without a connection, loses nothing.
  await page.reload();
  await expect(writing(page)).toContainText('اتكتبت من غير نت');
  await page.context().setOffline(false);
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  const { notes } = await learner.get<Changes>('/notes/changes');
  expect(notes).toHaveLength(1);
  expect(notes[0]).toMatchObject({ title: 'أول ملاحظة', body: 'MAC table اتكتبت من غير نت' });
});

test('lists, tables and tasks reach the account as they were written', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await begin(page, 'أجزاء');
  await writing(page).click();
  for (const [tool, words] of [['قايمة مهام', 'مهمة'], ['قايمة', 'نقطة'], ['كود', 'SELECT 1']] as const) {
    await page.getByRole('button', { name: tool, exact: true }).click();
    await page.keyboard.type(words);
    if (tool === 'كود') await page.keyboard.press('ControlOrMeta+Enter'); else { await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); }
  }
  await page.getByRole('button', { name: 'جدول', exact: true }).click();
  await page.keyboard.type('خلية');
  const body = async () => (await learner.get<Changes>('/notes/changes')).notes[0]?.body ?? '';
  await expect.poll(body, { timeout: 15_000 }).toContain('خلية');
  for (const word of ['مهمة', 'نقطة', 'SELECT 1', 'خلية']) expect(await body()).toContain(word);
});

test('opening a note changes nothing in it', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  // It ends in a table, and the editor keeps an empty line under a table, to go on from.
  const doc = JSON.parse(readFileSync(fixture('written-note.json'), 'utf8')) as Record<string, unknown>;
  const { id, rev } = await learner.put<{ id: string; rev: number }>(`/notes/${randomUUID()}`, { kind: 'report', title: 'تقرير', doc, base_rev: 0 });
  await page.goto(`/notes/${id}`);
  await expect(writing(page)).toContainText('عنوان');
  await writing(page).getByText('عنوان', { exact: true }).click();
  await page.waitForTimeout(2500);
  await expect(kept(page)).toBeVisible();
  const now = async () => (await learner.get<Changes>('/notes/changes')).notes[0];
  expect(await now()).toMatchObject({ rev });
  // What the learner writes is kept as ever.
  await page.keyboard.press('End');
  await page.keyboard.type(' جديد');
  await expect.poll(async () => (await now())?.body, { timeout: 15_000 }).toContain('عنوان جديد');
  expect(await now()).toMatchObject({ rev: rev + 1 });
});

test('the words stay where they are while they are being kept', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await begin(page, 'ثابتة');
  for (const width of [360, 390, 412]) {
    await page.setViewportSize({ width, height: 840 });
    await writing(page).click();
    await page.evaluate(() => {
      const tops = new Set<number>();
      window.__tops = tops;
      const e = document.querySelector('.written')!;
      const look = () => { if (window.__tops !== tops) return; tops.add(Math.round(e.getBoundingClientRect().top + scrollY)); requestAnimationFrame(look); };
      look();
    });
    await page.keyboard.type('كلام ');
    await expect(page.getByText('محفوظة على الجهاز، وبتتبعت').or(page.getByText('بتتحفظ على الجهاز')).first()).toBeVisible();
    await expect(kept(page)).toBeVisible({ timeout: 15_000 });
    expect(await page.evaluate(() => window.__tops.size), `places at ${width} px`).toBe(1);
  }
});

test('two devices that change one note both keep their words', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await begin(page, 'مشتركة');
  await writing(page).click();
  await page.keyboard.type('الأصل');
  await expect(kept(page)).toBeVisible();
  const other = await (await browser.newContext({ baseURL: baseURL! })).newPage();
  await signIn(other, learner.email);
  await expect(other.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
  await other.goto(new URL(page.url()).pathname);
  await expect(writing(other)).toContainText('الأصل');
  await page.context().setOffline(true);
  await writing(page).click(); await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' من الموبايل');
  await expect(page.getByText('محفوظة على الجهاز. هتتبعت لما النت يرجع.').first()).toBeVisible();
  await writing(other).click(); await other.keyboard.press('ControlOrMeta+End');
  await other.keyboard.type(' من الكمبيوتر');
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes[0]!.body, { timeout: 12_000 }).toBe('الأصل من الكمبيوتر');
  await page.context().setOffline(false);
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes.map((n) => n.body).sort(), { timeout: 20_000 }).toEqual(['الأصل من الكمبيوتر', 'الأصل من الموبايل']);
  // The one who was writing stays with their own words, and is told where the others are.
  await expect(page.getByText('جهاز تاني غيّر الأصل في نفس الوقت', { exact: false })).toBeVisible();
  await expect(writing(page)).toContainText('من الموبايل');
  await expect(title(page)).toHaveValue('مشتركة (نسخة من جهاز تاني)');
  // And can go on writing at once.
  await writing(page).click(); await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('، وكمان');
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes.map((n) => n.body).sort(), { timeout: 20_000 }).toEqual(['الأصل من الكمبيوتر', 'الأصل من الموبايل، وكمان']);
});

test('signing out says so when a note has not left the device', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await page.goto('/settings/account');
  await page.goto('/notes');
  await page.route('**/api/v1/notes/**', (route) => (route.request().method() === 'PUT' ? route.abort() : route.continue()));
  await page.getByRole('button', { name: 'ملاحظة جديدة' }).first().click();
  await title(page).fill('لسه هنا');
  await writing(page).click(); await page.keyboard.type('كلام');
  await page.waitForTimeout(900);
  await page.goto('/settings/account');
  await page.getByRole('button', { name: 'اخرج', exact: true }).click();
  const ask = page.getByRole('dialog', { name: 'فيه ملاحظات لسه على الجهاز ده بس' });
  await expect(ask).toBeVisible();
  await page.keyboard.press('Escape');
  await page.unroute('**/api/v1/notes/**');
  await page.goto('/notes');
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes.length, { timeout: 15_000 }).toBe(1);
  await page.goto('/settings/account');
  await page.getByRole('button', { name: 'اخرج', exact: true }).click();
  await expect(page).toHaveURL(/\/signin/);
  // Nothing of theirs stays behind for the next person on this device.
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n?.startsWith('ascend-shelf')))).toEqual([]);
});

test('a report starts from its seven parts and says what is missing', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!);
  await page.goto('/notes');
  await page.getByRole('button', { name: 'تقرير فني' }).first().click();
  for (const part of ['الملخص', 'المقدمة', 'الطريقة', 'النتائج', 'المناقشة', 'التوصيات', 'المراجع']) await expect(writing(page).getByRole('heading', { name: part })).toBeVisible();
  await expect(page.getByText('الأجزاء السبعة موجودة.')).toBeVisible();
  await expect(page.getByText(/^لسه ما اتكتبش:/)).toBeVisible();
});
