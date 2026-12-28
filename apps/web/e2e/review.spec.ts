/** Reviews: they work without a connection and nothing is counted twice when it returns. */
import { expect, test, type Page } from '@playwright/test';
import { PASSWORD, Person, serviceWorkerReady, withDueCards } from './helpers';
import { faint, lightAt, small, wrong } from './looked';

const SAID = 'قلتها في سري، ورّيني';
/** Everything this device keeps for its owner, as text. */
const kept = (page: Page) => page.evaluate(() => new Promise<string>((done, fail) => {
  const request = indexedDB.open('ascend-device');
  request.onerror = () => fail(request.error);
  request.onsuccess = () => {
    const all = request.result.transaction('kv').objectStore('kv').getAll();
    all.onsuccess = () => { done(JSON.stringify(all.result)); request.result.close(); };
  };
}));

test('the answer is nowhere to be found until the learner has tried or said that it is gone', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const { page } = learner;
  const [first] = (await learner.get<{ cards: { id: string; front: string }[] }>('/reviews/queue')).cards;
  const { back } = await learner.post<{ back: string }>(`/cards/${first!.id}/turn`, { how: 'said' });
  const received: string[] = [];
  page.on('response', async (r) => { if (r.url().includes('/api/') && r.ok()) received.push(await r.text().catch(() => '')); });
  await page.goto('/review');
  await expect(page.getByRole('heading', { name: first!.front })).toBeVisible();
  await expect.poll(() => kept(page)).toContain('sealed');
  await page.waitForLoadState('networkidle');
  const words = back.slice(0, 24);
  expect(received.length).toBeGreaterThan(1);
  expect(received.filter((text) => text.includes(words))).toEqual([]);
  expect(await page.content()).not.toContain(words);
  expect(await kept(page)).not.toContain(words);

  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await expect(page.locator('main')).toContainText(words);
  // Whoever forgot has one way on, and the card comes back tomorrow.
  await expect(page.getByRole('button', { name: /^(نسيتها|صعبة|عارفها|سهلة)/ })).toHaveCount(0);
  const sent = page.waitForRequest((r) => r.url().endsWith('/reviews') && r.method() === 'POST');
  await page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' }).click();
  expect((await sent).postDataJSON()).toMatchObject({ reviews: [{ card_id: first!.id, grade: 1 }] });
});

test('what is written is compared, rated only afterwards, and what fell out comes back as other questions', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const { page } = learner;
  const { cards } = await learner.get<{ cards: { id: string; concept_id: string }[] }>('/reviews/queue');
  await page.goto('/review');
  await expect(page.getByText(`السؤال ١ من ${cards.length.toLocaleString('ar-EG')}`)).toBeVisible();
  // Nothing is claimed about a memory that was asked once.
  await expect(page.locator('main')).not.toContainText(/احتمال|٪/);
  await page.getByLabel('اكتب اللي فاكره').fill('مش متأكد خالص من الموضوع ده');
  await expect(page.getByRole('button', { name: /^(نسيتها|صعبة|عارفها|سهلة)/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'قارن إجابتي' }).click();
  // No word of the answer was found in it. The page says what it can tell, and calls nothing missing and nothing forgotten.
  await expect(page.getByText('المقارنة بالكلمات بس، فاحكم إنت.')).toBeVisible();
  await expect(page.getByText(/اللي ناقص|اقتراحنا/)).toHaveCount(0);
  await expect(page.getByText('مش متأكد خالص من الموضوع ده')).toBeVisible();
  await page.getByRole('button', { name: /^نسيتها/ }).click();
  for (let i = 1; i < cards.length; i += 1) {
    await expect(page.getByText(`السؤال ${(i + 1).toLocaleString('ar-EG')} من ${cards.length.toLocaleString('ar-EG')}`)).toBeVisible();
    await page.getByRole('button', { name: SAID }).click();
    await page.getByRole('button', { name: /^عارفها/ }).click();
  }
  await expect(page.getByRole('heading', { name: 'مراجعة النهارده خلصت' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'جرّب أسئلة تانية عليه' })).toHaveAttribute('href', `/practice?concepts=${cards[0]!.concept_id}`);
});

test('of an answer that says a part of it, the page names what was right and what is missing', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'Switching' });
  await learner.post('/cards', { subject_id: subject.id, front: 'يعني إيه Broadcast Storm؟', back: 'إطارات بث بتلف في الشبكة من غير ما تقف، لحد ما الأجهزة تنشغل بيها.', hint: '' });
  const { page } = learner;
  await page.goto('/review');
  await page.getByLabel('اكتب اللي فاكره').fill('إطارات بث بتلف في الشبكة ومش بتقف');
  await page.getByRole('button', { name: 'قارن إجابتي' }).click();
  await expect(page.getByText(/^اللي قلته صح/)).toContainText('إطارات بث بتلف في الشبكة من غير ما تقف');
  await expect(page.getByText(/^اللي ناقص/)).toContainText('لحد ما الأجهزة تنشغل بيها');
  await expect(page.getByText(/^اللي ناقص/)).not.toContainText('إطارات');
  await expect(page.getByText('اقتراحنا: صعبة')).toBeVisible();
});

test('cards reviewed offline are sent once when the connection returns', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const before = await learner.get<{ cards: { id: string }[] }>('/reviews/queue');
  expect(before.cards.length).toBeGreaterThan(1);
  const backs = await Promise.all(before.cards.slice(0, 2).map(async (c) => (await learner.post<{ back: string }>(`/cards/${c.id}/turn`, { how: 'said' })).back));
  const { page } = learner;
  await page.goto('/review');
  await serviceWorkerReady(page);
  await expect(page.getByRole('button', { name: SAID })).toBeVisible();
  // The pack for a day without a network follows the page, once the page is there.
  await expect.poll(() => kept(page)).toContain('sealed');

  await page.context().setOffline(true);
  await page.reload();
  for (let i = 0; i < 2; i += 1) {
    await expect(page.locator('main')).not.toContainText(backs[i]!.slice(0, 24));
    await page.getByRole('button', { name: SAID }).click();
    await expect(page.getByRole('heading', { name: 'الإجابة' })).toBeVisible();
    // The answer itself, out of the sealed pack, and not only the word above it.
    await expect(page.locator('main')).toContainText(backs[i]!.slice(0, 24));
    await page.getByRole('button', { name: /^عارفها/ }).click();
  }
  await expect(page.getByText('مفيش نت دلوقتي')).toBeVisible();

  const batch = page.waitForResponse((r) => r.url().endsWith('/reviews') && r.request().method() === 'POST' && r.ok());
  await page.context().setOffline(false);
  await batch;
  await expect.poll(async () => (await learner.get<{ cards: { due_at: string }[] }>('/reviews/queue')).cards.filter((c) => new Date(c.due_at) < new Date()).length).toBe(before.cards.length - 2);
  await page.reload();
  await page.waitForTimeout(400);
  const after = await learner.get<{ cards: { due_at: string }[] }>('/reviews/queue');
  expect(after.cards.filter((c) => new Date(c.due_at) < new Date()).length).toBe(before.cards.length - 2);
});

/** How many cards the server still waits for. */
const due = async (learner: Person) => (await learner.get<{ cards: { due_at: string }[] }>('/reviews/queue')).cards.filter((c) => new Date(c.due_at) < new Date()).length;
/** One card is answered while nothing gets through, and waits on the device. Returns how many the server waited for before that. */
async function oneWaits(learner: Person) {
  const { page } = learner;
  await withDueCards(learner);
  const all = await due(learner);
  await page.goto('/review');
  await serviceWorkerReady(page);
  await expect.poll(() => kept(page)).toContain('sealed');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' }).click();
  await expect(page.getByText('إجابة واحدة مستنية النت')).toBeVisible();
  return all;
}

test('what was reviewed without a network is sent as soon as it is back, whatever page is open then', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const all = await oneWaits(learner);
  await page.goto('/settings/account');
  await expect(page.getByRole('button', { name: 'اخرج', exact: true })).toBeVisible();
  expect(await due(learner)).toBe(all);
  await page.context().setOffline(false);
  await expect.poll(() => due(learner), { timeout: 10_000 }).toBe(all - 1);
  await page.goto('/review');
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  await expect(page.getByText('مستنية النت')).toHaveCount(0);
});

test('what was reviewed without a network is not asked again, on another visit and when the app is opened anew', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const all = await oneWaits(learner);
  const [first, second] = (await learner.get<{ cards: { front: string }[] }>('/reviews/queue')).cards;
  const goesOn = async (when: string) => {
    await expect(page.getByRole('heading', { name: second!.front }), when).toBeVisible();
    await expect(page.getByRole('heading', { name: first!.front }), when).toHaveCount(0);
    await expect(page.getByText(`السؤال ١ من ${(all - 1).toLocaleString('ar-EG')}`), when).toBeVisible();
    await expect(page.getByText('إجابة واحدة مستنية النت'), when).toBeVisible();
  };
  const way = (name: string) => page.getByRole('navigation').getByRole('link', { name, exact: true }).first();
  await way('اليوم').click();
  await expect(page).toHaveURL('/');
  await way('المراجعة').click();
  await goesOn('after another page');
  await page.reload();
  await goesOn('after the app was opened anew');
  await page.getByRole('button', { name: SAID }).click();
  await page.getByRole('button', { name: /^عارفها/ }).click();
  await expect(page.getByText('إجابتين مستنيين النت')).toBeVisible();
  await page.context().setOffline(false);
  await expect.poll(() => due(learner), { timeout: 10_000 }).toBe(all - 2);
});

test('signing out names the reviews that would be lost, and takes them along once they can be sent', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const all = await oneWaits(learner);
  await page.route('**/api/v1/reviews', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
  await page.context().setOffline(false);
  await page.goto('/settings/account');
  const out = page.getByRole('button', { name: 'اخرج', exact: true });
  await out.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('مراجعة واحدة');
  await dialog.getByRole('button', { name: 'إلغاء' }).click();
  await expect(dialog).toHaveCount(0);
  await page.unroute('**/api/v1/reviews');
  await out.click();
  await expect(page).toHaveURL(/signin/);
  const again = await page.context().request.post('/api/v1/auth/login', { headers: { Origin: baseURL! }, data: { email: learner.email, password: PASSWORD } });
  expect(again.ok()).toBe(true);
  // It is there, and once: also where an earlier try had reached the server and only its answer was lost.
  expect(await due(learner)).toBe(all - 1);
});

test('on a phone what was said, the answer, and the four ways to grade it stand in one window', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'phone', 'the sheet is as low as its window is wide');
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'Switching' });
  await learner.post('/cards', { subject_id: subject.id, front: 'يعني إيه Broadcast Storm؟', back: 'إطارات بث بتلف في الشبكة من غير ما تقف، لحد ما الأجهزة تنشغل بيها.', hint: '' });
  const { page } = learner;
  const low: string[] = [];
  for (const [width, height] of [[390, 844], [412, 839]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/review');
    await page.getByLabel('اكتب اللي فاكره').fill('بيمنع اللوب');
    await page.getByRole('button', { name: 'قارن إجابتي' }).click();
    const grades = page.getByRole('button', { name: /^(نسيتها|صعبة|عارفها|سهلة)/ });
    await expect(grades).toHaveCount(4);
    await page.waitForTimeout(400);
    const { least, bar } = await page.evaluate(() => ({ least: Math.max(...[...document.querySelectorAll('.desk fieldset button, .desk [data-grades] button')].map((b) => b.getBoundingClientRect().bottom)), bar: document.querySelector('[data-dock]')!.getBoundingClientRect().top }));
    if (least > bar - 4) low.push(`${width}x${height}: the grades end at ${Math.round(least)}, the bar begins at ${Math.round(bar)}`);
  }
  expect(low).toEqual([]);
});

test('with a keyboard in the way, what is written and the button are in the window, and one press is enough', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s keyboard');
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const { page } = learner;
  const field = page.getByLabel('اكتب اللي فاكره');
  const compare = page.getByRole('button', { name: 'قارن إجابتي' });
  // What common phones have left above a keyboard, with the bars of their browser taken away as well.
  for (const [width, height] of [[360, 392], [390, 508], [412, 480]] as const) {
    const size = `${width}x${height}`;
    await page.setViewportSize({ width, height: height + 336 });
    await page.goto('/review');
    await field.tap();
    await page.setViewportSize({ width, height });
    for (const row of [1, 2, 3, 4]) {
      await page.keyboard.insertText(row === 1 ? 'أول سطر' : `\nسطر ${row}`);
      await expect(compare, size).toBeInViewport({ ratio: 1 });
      const at = await field.evaluate((e, n) => { const r = e.getBoundingClientRect(); return r.top + (n - 0.5) * parseFloat(getComputedStyle(e).lineHeight); }, row);
      expect(at, `${size}: row ${row} is above the button`).toBeLessThan((await compare.boundingBox())!.y);
      expect(at, `${size}: row ${row} is in the window`).toBeGreaterThan(0);
    }
    const { x, y, width: w, height: h } = (await compare.boundingBox())!;
    await page.touchscreen.tap(x + w / 2, y + h / 2);
    await expect(page.getByRole('heading', { name: 'الإجابة' }), size).toBeVisible();
    // The five ways are back when nobody writes any more.
    await expect(page.locator('[data-dock]')).toBeVisible();
  }
});

test('without a network the card and both its buttons are still in one window, and what waits is said', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name !== 'phone', 'a phone’s window');
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const { page } = learner;
  await page.goto('/review');
  await serviceWorkerReady(page);
  await expect.poll(() => kept(page)).toContain('sealed');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' }).click();
  await expect(page.getByText('مفيش نت دلوقتي')).toBeVisible();
  await expect(page.getByText('إجابة واحدة مستنية النت')).toBeVisible();
  for (const [width, height] of [[390, 844], [412, 839], [360, 740]] as const) {
    await page.setViewportSize({ width, height });
    const bar = (await page.locator('[data-dock]').boundingBox())!.y;
    for (const name of [SAID, 'مش فاكر']) {
      const button = (await page.getByRole('button', { name }).boundingBox())!;
      expect(button.y + button.height, `${name} at ${width}x${height}, where the bar begins at ${Math.round(bar)}`).toBeLessThanOrEqual(bar);
    }
  }
});

test('the paper stays under the words while the photograph of a thinner stack is on its way', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'Switching' });
  for (const n of [1, 2]) await learner.post('/cards', { subject_id: subject.id, front: `سؤال ${n}`, back: `إجابة ${n}`, hint: '' });
  const { page } = learner;
  let arrive = () => {};
  const held = new Promise<void>((done) => { arrive = done; });
  const thinner = page.waitForRequest(/\/objects\/review\/stack-1\.avif/);
  await page.context().route('**/objects/review/stack-1.avif*', async (route) => { await held; await route.continue(); });
  const stack = () => page.locator('.desk-paper').evaluateAll((all) => all.map((e) => /stack-\d/.exec(getComputedStyle(e).getPropertyValue('--stack'))![0]).join());
  await page.goto('/review');
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  // It is asked for while the card before it is being read.
  await thinner;
  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' }).click();
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  await page.waitForTimeout(400);
  const box = (await page.locator('.desk-sheet').boundingBox())!;
  expect(await lightAt(page, box.x + 12, box.y + box.height / 2) - await lightAt(page, box.x + box.width / 2, box.y - 24), 'the words lie on paper').toBeGreaterThan(12);
  expect(await stack()).toBe('stack-2');
  arrive();
  await expect.poll(stack).toBe('stack-1');
});

test('without the photograph of the paper the words still lie on a sheet that they can be read on', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const { page } = learner;
  await page.context().route('**/objects/review/**', (route) => route.abort());
  for (const mode of ['light', 'dark']) {
    await learner.patch('/me/preferences', { mode });
    await page.goto('/review');
    await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
    expect(await faint(page, '.desk', 4.5), mode).toEqual([]);
    await page.getByRole('button', { name: 'مش فاكر' }).click();
    await expect(page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' })).toBeVisible();
    expect(await faint(page, '.desk', 4.5), `${mode}, turned`).toEqual([]);
  }
});

test('a card lies on its sheet: written on, compared and graded, by day and by night', async ({ browser, baseURL }, info) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const { cards } = await learner.get<{ cards: { id: string }[] }>('/reviews/queue');
  const { back } = await learner.post<{ back: string }>(`/cards/${cards[0]!.id}/turn`, { how: 'said' });
  const { page } = learner;
  const answer = page.getByText(back.split('\n')[0]!.slice(0, 30)).first();
  const settled = async () => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(400); };
  const shot = (name: string) => page.screenshot({ path: `pictures/${info.project.name}-review-${name}.png` });
  /** The photograph of the paper is on the page, and it is lighter than the table that it lies on. */
  const paper = async () => {
    const box = (await page.locator('.desk-sheet').boundingBox())!;
    const [on, off] = [await lightAt(page, box.x + 12, box.y + box.height / 2), await lightAt(page, box.x + box.width / 2, box.y - 24)];
    return on - off;
  };
  await page.goto('/review');
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  // Whoever recalls has only the question before them.
  await expect(answer).toHaveCount(0);
  await settled(); await shot('1-asked');
  if (info.project.name === 'phone') expect.soft(await small(page, '.desk')).toEqual([]);
  expect(await paper(), 'the paper is drawn').toBeGreaterThan(12);
  // What is pressed lies on the table, clear of the paper and of its edge.
  const edge = await page.locator('.desk-sheet').evaluate((e) => { const r = e.getBoundingClientRect(); const u = parseFloat(getComputedStyle(e.querySelector('.desk-paper')!).getPropertyValue('--u')); return r.bottom + 42 * u; });
  expect((await page.getByRole('button', { name: 'قلتها في سري، ورّيني' }).boundingBox())!.y - edge, 'room between the paper and the buttons').toBeGreaterThanOrEqual(8);
  expect(await wrong(page)).toEqual([]);
  await page.getByLabel('اكتب اللي فاكره').fill('الغلاف فيه عنوان التقرير واسم اللي كتبه وتاريخه.');
  await shot('2-written');
  await page.getByRole('button', { name: 'قارن إجابتي' }).click();
  await expect(answer).toBeVisible();
  await settled(); await shot('3-turned');
  if (info.project.name === 'phone') expect.soft(await small(page, '.desk')).toEqual([]);
  expect(await wrong(page)).toEqual([]);
  await page.keyboard.press('3');
  await expect(answer).toHaveCount(0);
  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await expect(page.getByRole('button', { name: 'تمام، رجّعهالي بكرة' })).toBeVisible();
  await settled(); await shot('4-forgotten');
  expect(await wrong(page)).toEqual([]);
  // The look belongs to the account: what is written on the device alone is gone a moment later, and the night with it.
  await learner.patch('/me/preferences', { mode: 'dark' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  await settled(); await shot('5-night');
  expect(await wrong(page)).toEqual([]);
});
