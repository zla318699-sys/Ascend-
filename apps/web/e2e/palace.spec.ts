/** The memory palace: places of one's own that come back, an order that can be changed and undone, and a walk that asks first. */
import { expect, test, type Browser, type Page } from '@playwright/test';
import { Person, withDueCards } from './helpers';

test.use({ actionTimeout: 10_000 });
interface Card { id: string; front: string; hint: string }
interface Palace { places: { name: string; card_id: string | null; picture: string }[]; saved_at: string | null }
const places = (page: Page) => page.getByRole('list', { name: 'الأماكن بالترتيب' });
const pins = (page: Page) => page.getByRole('group', { name: 'الأماكن على الرسم' }).getByRole('button');
const open = async (page: Page, n: number) => { const row = places(page).locator('> li').nth(n); await expect(row).toBeVisible(); const head = row.getByRole('button', { expanded: false }).first(); if (await head.count()) await head.click(); return row; };

async function withIdeas(browser: Browser, baseURL: string) {
  const learner = await Person.create(browser, baseURL, { still: true });
  await withDueCards(learner, 'switching');
  const [subject] = await learner.get<{ id: string }[]>('/subjects');
  const cards = await learner.get<Card[]>(`/cards?subject_id=${subject!.id}`);
  expect(cards.length).toBeGreaterThanOrEqual(3);
  return { learner, subject: subject!, cards, palace: () => learner.get<Palace>(`/palaces/${subject!.id}`) };
}

test('names, ideas and pictures of one’s own come back, also after a save that had no network', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const { learner, palace } = await withIdeas(browser, baseURL!);
  const { page } = learner;
  await page.goto('/review/palace');
  const first = await open(page, 0);
  await first.getByLabel('اسم المكان').fill('بلكونة جدتي');
  await first.getByLabel(/الصورة عند/).fill('سلك متشابك');
  await expect(page.getByText('لسه ما اتحفظش')).toBeVisible();
  await page.getByRole('button', { name: 'احفظ القصر' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'القصر محفوظ' })).toBeVisible();
  await page.reload();
  await expect(places(page).locator('> li').first()).toContainText('بلكونة جدتي');
  expect((await palace()).places[0]).toMatchObject({ name: 'بلكونة جدتي', picture: 'سلك متشابك' });
  // No network: it is said, it stays on this device, and it goes when it can.
  await page.context().setOffline(true);
  await (await open(page, 0)).getByLabel('اسم المكان').fill('السطوح');
  await page.getByRole('button', { name: 'احفظ القصر' }).click();
  await expect(page.getByText('مفيش نت', { exact: false }).first()).toBeVisible();
  await page.goto('about:blank');
  await page.context().setOffline(false);
  await page.goto('/review/palace');
  await expect(page.getByText('تغييرات على الجهاز ده لسه ما اتحفظتش')).toBeVisible();
  await expect(places(page).locator('> li').first()).toContainText('السطوح');
  await page.getByRole('button', { name: 'احفظ القصر' }).click();
  await expect.poll(async () => (await palace()).places[0]!.name).toBe('السطوح');
});

test('the order changes from the keyboard, an idea moves to another place, and each step can be undone', async ({ browser, baseURL }) => {
  const { learner, cards, palace } = await withIdeas(browser, baseURL!);
  const { page } = learner;
  await page.goto('/review/palace');
  const rows = places(page).locator('> li');
  await expect(rows.first()).toBeVisible();
  const was = await rows.allInnerTexts();
  const first = await open(page, 0);
  await first.getByRole('button', { name: /^انقل .* لتحت/ }).focus();
  await page.keyboard.press('Enter');
  await expect(rows.nth(1)).toContainText(was[0]!.split('\n').find((x) => x.length > 2)!);
  await page.getByRole('button', { name: 'رجّع آخر تغيير' }).click();
  await expect(rows.first()).toContainText(was[0]!.split('\n').find((x) => x.length > 2)!);
  // Two places change what stands in them: nothing is lost and nothing stands twice.
  const second = await open(page, 1);
  const select = second.getByLabel('الفكرة');
  const before = await select.inputValue();
  const other = cards.find((c) => c.id !== before)!;
  await select.selectOption(other.id);
  await expect(second).toContainText(other.front);
  await page.getByRole('button', { name: 'احفظ القصر' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'القصر محفوظ' })).toBeVisible();
  const ids = (await palace()).places.map((p) => p.card_id).filter(Boolean);
  expect(ids).toContain(other.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test('on the walk nothing is named before an answer, and the end says what stayed', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const { learner, cards, palace } = await withIdeas(browser, baseURL!);
  const { page } = learner;
  await page.goto('/review/palace');
  await page.getByRole('button', { name: 'احفظ القصر' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'القصر محفوظ' })).toBeVisible();
  const way = (await palace()).places.filter((p) => p.card_id).map((p) => ({ place: p.name, idea: cards.find((c) => c.id === p.card_id)!.front }));
  await page.getByRole('button', { name: 'امشي في القصر' }).click();
  for (const [n, step] of way.entries()) {
    await expect(page.getByRole('heading', { level: 2, name: step.place })).toBeVisible();
    // Neither in the words of the page nor in what its buttons are called.
    const said = await page.locator('main').evaluate((m) => `${(m as HTMLElement).innerText} ${[...m.querySelectorAll('[aria-label]')].map((x) => x.getAttribute('aria-label')).join(' ')}`);
    for (const later of way.slice(n)) expect(said).not.toContain(later.idea);
    if (n === 0) { await page.getByLabel('مين واقف هنا؟').fill(step.idea); await page.getByRole('button', { name: 'شوف' }).click(); await expect(page.getByText('صح، هي دي')).toBeVisible(); }
    else if (n === 1) { await page.getByRole('button', { name: 'مش فاكر' }).click(); }
    else { await page.getByRole('button', { name: 'قلتها في سري' }).click(); await page.getByRole('button', { name: 'أيوه، صح' }).click(); }
    await expect(page.getByText(step.idea).first()).toBeVisible();
    await page.getByRole('button', { name: n === way.length - 1 ? 'خلصت المشية' : 'المكان اللي بعده' }).click();
  }
  const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
  await expect(page.getByRole('heading', { level: 2, name: `افتكرت ${digits(way.length - 1)} من ${digits(way.length)}` })).toBeVisible();
  await expect(page.getByRole('list', { name: 'اللي وقع منك' })).toContainText(way[1]!.idea);
});

test('without a graphics card nothing is missing: every pin is large, apart, and reached by key', async ({ browser, baseURL }) => {
  const { learner } = await withIdeas(browser, baseURL!);
  const { page } = learner;
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function get(this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return /webgl/.test(kind) ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as never; });
  await page.goto('/review/palace');
  await expect(pins(page).first()).toBeVisible();
  const boxes = await pins(page).evaluateAll((all) => all.map((p) => p.getBoundingClientRect().toJSON() as DOMRect));
  for (const [i, a] of boxes.entries()) {
    expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(44);
    for (const b of boxes.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(44);
  }
  await pins(page).nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(pins(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(places(page).locator('> li').nth(1).getByLabel('اسم المكان')).toBeVisible();
  await page.getByRole('button', { name: 'الغرفة كلها' }).click();
  await expect(pins(page).nth(1)).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
