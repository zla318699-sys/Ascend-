/** Writing in two scripts, what a note is linked to, how it leaves, how it comes back, and the note of a lesson. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { Person, serviceWorkerReady } from './helpers';

test.use({ actionTimeout: 10_000 });
interface Changes { notes: { id: string; title: string; body: string; rev: number; lesson_id: string | null; about: unknown; doc: unknown }[]; gone: string[] }
const title = (page: Page) => page.getByLabel('العنوان', { exact: true });
const writing = (page: Page) => page.locator('[role=textbox].written');
const kept = (page: Page) => page.getByText('محفوظة في حسابك').first();
const tool = (page: Page, name: string) => page.getByRole('toolbar').getByRole('button', { name, exact: true });
async function begin(page: Page, name: string) {
  await page.goto('/notes');
  await page.getByRole('button', { name: 'ملاحظة جديدة' }).first().click();
  await expect(page).toHaveURL(/\/notes\/.+/);
  await title(page).fill(name);
  await writing(page).click();
}

test('every part of a note stands on the side of its own words, with its mark', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await begin(page, 'STP والجسر الجذر');
  await page.keyboard.type('Root Bridge هو السويتش صاحب أقل Bridge ID');
  await page.keyboard.press('Enter');
  await tool(page, 'قايمة').click();
  // Before a word is typed the point is on the side that the page is read from.
  await expect(writing(page).locator('ul')).toHaveCSS('direction', 'rtl');
  await page.keyboard.type('أول نقطة'); await page.keyboard.press('Enter'); await page.keyboard.type('MAC هو العنوان');
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await tool(page, 'قايمة مرقّمة').click();
  await page.keyboard.type('First step'); await page.keyboard.press('Enter'); await page.keyboard.type('Second step');
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await tool(page, 'اقتباس').click(); await page.keyboard.type('قال المدرّس');
  const sides = await writing(page).evaluate((w) => {
    const of = (q: string) => [...w.querySelectorAll<HTMLElement>(q)].map((e) => getComputedStyle(e).direction);
    // The room for the marks is on the side where the words begin.
    const room = (q: string) => { const list = w.querySelector(q)!.getBoundingClientRect(), words = w.querySelector(`${q} li p`)!.getBoundingClientRect(); return { left: words.left - list.left, right: list.right - words.right }; };
    return { first: getComputedStyle(w.querySelector('p')!).direction, points: of('ul, ul li'), numbers: of('ol, ol li'), quote: of('blockquote'), ul: room('ul'), ol: room('ol') };
  });
  expect(sides).toMatchObject({ first: 'rtl', quote: ['rtl'] });
  expect(new Set(sides.points)).toEqual(new Set(['rtl'])); expect(new Set(sides.numbers)).toEqual(new Set(['ltr']));
  expect(sides.ul.right).toBeGreaterThan(15); expect(sides.ul.left).toBeLessThan(2);
  expect(sides.ol.left).toBeGreaterThan(15); expect(sides.ol.right).toBeLessThan(2);
});

test('a mixed title, points, a table, a link, a paste and steps back and forth all arrive', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await begin(page, 'VLAN 10 و20: مين يشوف مين؟');
  await tool(page, 'قايمة').click(); await page.keyboard.type('Access port'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await page.keyboard.type('المصدر'); await page.keyboard.press('Shift+Home');
  await tool(page, 'رابط').click();
  await page.getByLabel('عنوان الرابط').fill('javascript:alert(1)');
  await expect(page.getByRole('dialog').getByRole('button', { name: 'احفظ' })).toBeDisabled();
  await page.getByLabel('عنوان الرابط').fill('https://example.org/vlan');
  await page.getByRole('dialog').getByRole('button', { name: 'احفظ' }).click();
  // The writing goes on where it was, without a press on the page.
  await expect(writing(page)).toBeFocused();
  await page.keyboard.press('End');
  // On a phone the editor hears of the new place of the caret a moment later. Nobody presses two keys within it.
  await expect.poll(() => writing(page).evaluate((w) => (w as unknown as { editor: { state: { selection: { empty: boolean } } } }).editor.state.selection.empty)).toBe(true);
  await page.keyboard.press('Enter');
  await tool(page, 'جدول').click(); await page.keyboard.type('منفذ');
  await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.press('ArrowDown');
  // What comes from another page brings its words and its plain marks, and nothing that acts.
  await writing(page).evaluate((w) => {
    const data = new DataTransfer(); data.setData('text/html', '<p onclick="alert(1)">من <b>كتاب</b><img src=x onerror="window.__ran = true"><script>window.__ran = true</script></p>'); data.setData('text/plain', 'من كتاب');
    w.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(writing(page)).toContainText('من كتاب');
  expect(await writing(page).evaluate((w) => w.querySelectorAll('img, script, [onclick]').length)).toBe(0);
  await tool(page, 'ارجع خطوة').click();
  await expect(writing(page)).not.toContainText('من كتاب');
  await tool(page, 'قدّم خطوة').click();
  await expect(writing(page)).toContainText('من كتاب');
  // An Arabic keyboard on a phone composes a word before it gives it.
  await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.press('Enter');
  const phone = await page.context().newCDPSession(page);
  for (const text of ['ش', 'شب', 'شبك', 'شبكة']) await phone.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
  await phone.send('Input.insertText', { text: 'شبكة' });
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes[0]?.body ?? '').toMatch(/Access port[\s\S]*المصدر[\s\S]*منفذ[\s\S]*من كتاب[\s\S]*شبكة$/);
  const [note] = (await learner.get<Changes>('/notes/changes')).notes;
  expect(note!.title).toBe('VLAN 10 و20: مين يشوف مين؟');
  expect(JSON.stringify(note!.doc)).toContain('https://example.org/vlan');
  expect(await page.evaluate(() => '__ran' in window)).toBe(false);
});

test('a keyboard that composes and corrects words writes each of them once', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await begin(page, '');
  const phone = await page.context().newCDPSession(page);
  /** As the keyboard of a phone does: the word grows under a line, and what is chosen takes its place. */
  const compose = async (word: string, chosen = word) => {
    for (let i = 1; i <= word.length; i += 1) await phone.send('Input.imeSetComposition', { text: word.slice(0, i), selectionStart: i, selectionEnd: i });
    await phone.send('Input.insertText', { text: chosen });
  };
  await title(page).click();
  await compose('منع'); await page.keyboard.type(' '); await compose('الحلقات');
  await expect(title(page)).toHaveValue('منع الحلقات');
  await writing(page).click();
  // The second word was misspelt and is put right by the keyboard. A Latin name stands between Arabic ones.
  await compose('السويتش'); await page.keyboard.type(' '); await compose('بيتعلم', 'بيتعلّم'); await page.keyboard.type(' '); await compose('MAC');
  await page.keyboard.press('Enter');
  await compose('سطر'); await page.keyboard.type(' '); await compose('تاني');
  await expect(writing(page).locator('p')).toHaveText(['السويتش بيتعلّم MAC', 'سطر تاني']);
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  const [note] = (await learner.get<Changes>('/notes/changes')).notes;
  expect(note).toMatchObject({ title: 'منع الحلقات', body: 'السويتش بيتعلّم MAC\nسطر تاني' });
  // A question is not sent by the key that only takes a suggestion.
  await learner.post('/starters/switching');
  await page.goto('/ask');
  const box = page.getByLabel('اسأل عن أي حاجة في موادك');
  await box.click();
  await phone.send('Input.imeSetComposition', { text: 'يعني إيه', selectionStart: 8, selectionEnd: 8 });
  await box.evaluate((e) => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })));
  await phone.send('Input.insertText', { text: 'يعني إيه' });
  await expect(box).toHaveValue('يعني إيه');
  await expect(page).toHaveURL(/\/ask$/);
});

test('a note is not said to be in the account before its last words are', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  await begin(page, 'STP');
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('status').filter({ hasText: 'محفوظة' }).evaluate((e) => {
    const told = [e.textContent]; Object.assign(window, { told });
    new MutationObserver(() => { if (told.at(-1) !== e.textContent) told.push(e.textContent); }).observe(e, { childList: true, characterData: true, subtree: true });
  });
  for (const word of ['الجذر', ' هو', ' الأقل']) {
    await writing(page).click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(word);
    await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes[0]?.body ?? '', { timeout: 15_000 }).toContain(word.trim());
    await expect(kept(page)).toBeVisible();
  }
  // Each time it was being written, then on this device, then in the account. Never in the account in between.
  const told = await page.evaluate(() => (window as unknown as { told: string[] }).told);
  expect(told.filter((words) => words.includes('في حسابك')).length, told.join(' > ')).toBe(4);
});

test('beside a lesson as well a note is not said to be in the account before its words are', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  const { id } = await learner.post<{ id: string }>(`/lessons/${lesson!.id}/sessions`);
  await page.goto(`/study/session/${id}`);
  await page.getByRole('button', { name: 'ملاحظاتك' }).click();
  await writing(page).click();
  await page.keyboard.type('أول سطر');
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('status').filter({ hasText: 'محفوظة' }).evaluate((e) => {
    const told = [e.textContent]; Object.assign(window, { told });
    new MutationObserver(() => { if (told.at(-1) !== e.textContent) told.push(e.textContent); }).observe(e, { childList: true, characterData: true, subtree: true });
  });
  await writing(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' وكمان');
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes[0]?.body ?? '', { timeout: 15_000 }).toContain('وكمان');
  await expect(kept(page)).toBeVisible();
  const told = await page.evaluate(() => (window as unknown as { told: string[] }).told);
  expect(told.filter((words) => words.includes('في حسابك')).length, told.join(' > ')).toBe(2);
});

test('a note says what it was written beside, and leads there', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات ٢' });
  await learner.upload(subject.id, 'guide.pdf', 'study_guide', 'ملزمة السويتش');
  const { page } = learner;
  // A remark on a step of a simulation goes back to that step.
  await page.goto('/studio/stp');
  await page.getByRole('button', { name: 'الخطوة اللي بعدها' }).click();
  await page.getByRole('button', { name: 'علّق على الخطوة' }).click();
  await page.getByLabel('تعليقك على الخطوة ٢').fill('الأقل بيكسب');
  await page.getByRole('button', { name: 'احفظ التعليق' }).click();
  await expect(page.getByRole('list', { name: 'تعليقاتك هنا' })).toContainText('الأقل بيكسب');
  await page.goto('/notes');
  await page.getByRole('link', { name: /الأقل بيكسب/ }).click();
  await page.getByRole('link', { name: /محاكاة «شجرة الامتداد STP»، الخطوة ٢/ }).click();
  await expect(page).toHaveURL(/\/studio\/stp\?step=2/);
  await expect(page.getByRole('slider', { name: 'الخط الزمني' })).toHaveValue('1');
  // An idea, and then a page of a file, are found by name.
  await begin(page, 'جدول العناوين'); await page.keyboard.type('بيتعلّم من المصدر');
  await page.getByRole('button', { name: 'اربطها بحاجة' }).click();
  await page.getByRole('textbox', { name: 'اكتب اسم مفهوم أو ملف' }).fill('جدول MAC');
  await page.getByRole('dialog').getByRole('button', { name: /جدول MAC.*مفهوم/ }).first().click();
  await expect(page.getByRole('link', { name: /مفهوم «جدول MAC»/ })).toBeVisible();
  await page.getByRole('button', { name: 'غيّر الربط' }).click();
  await page.getByRole('textbox', { name: 'اكتب اسم مفهوم أو ملف' }).fill('ملزمة');
  await page.getByRole('dialog').getByRole('button', { name: /ملزمة السويتش/ }).click();
  await page.getByLabel('صفحة كام؟').fill('2');
  await page.getByRole('button', { name: 'اربطها بالصفحة' }).click();
  await page.getByRole('button', { name: /«ملزمة السويتش»، صفحة ٢/ }).click();
  await expect(page.getByRole('dialog')).toContainText('صفحة ٢ من');
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes.find((n) => n.title === 'جدول العناوين')?.about, { timeout: 15_000 }).toMatchObject({ kind: 'page', page: 2 });
});

test('a deleted note comes back at once, and later from the bin of this device', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await begin(page, 'هتتمسح'); await page.keyboard.type('كلام مهم');
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'امسح الملاحظة' }).click();
  await expect(page).toHaveURL(/\/notes$/);
  await page.getByRole('button', { name: 'رجّعها' }).click();
  await expect(writing(page)).toContainText('كلام مهم');
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'امسح الملاحظة' }).click();
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes.length, { timeout: 15_000 }).toBe(0);
  await page.reload();
  await page.getByText(/^المحذوف/).click();
  await expect(page.getByText('على الجهاز ده بس')).toBeVisible();
  await page.getByRole('button', { name: 'رجّع «هتتمسح»' }).click();
  await expect(writing(page)).toContainText('كلام مهم');
  await expect.poll(async () => (await learner.get<Changes>('/notes/changes')).notes.map((n) => n.body), { timeout: 15_000 }).toEqual(['كلام مهم']);
});

test('a note leaves as Markdown for any editor, and whole as data', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await begin(page, 'خطوات: STP'); await tool(page, 'قايمة مهام').click(); await page.keyboard.type('اختار الجذر');
  const take = async (name: RegExp) => { await page.getByRole('button', { name: 'نزّلها' }).click(); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('dialog').getByRole('button', { name }).click()]); return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') }; };
  expect(await take(/Markdown/)).toEqual({ name: 'خطوات STP.md', text: '# خطوات: STP\n\n- [ ] اختار الجذر\n' });
  const data = await take(/JSON/);
  expect(data.name).toBe('خطوات STP.json');
  expect(JSON.parse(data.text)).toMatchObject({ app: 'ASCEND', title: 'خطوات: STP', doc: { type: 'doc' } });
});

test('the note of a lesson is one note, keeps its table, and is written without a connection', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const [lesson] = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`);
  const session = await learner.post<{ id: string }>(`/lessons/${lesson!.id}/sessions`);
  const { page } = learner;
  await page.goto('/study'); await serviceWorkerReady(page);
  await page.goto(`/study/session/${session.id}`);
  const open = async () => { await page.getByRole('button', { name: 'ملاحظاتك' }).first().click(); await writing(page).click(); };
  await open();
  await page.keyboard.type('من الدرس');
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  await page.goto('/notes');
  await page.getByRole('link', { name: new RegExp(lesson!.title.slice(0, 12)) }).click();
  await expect(page.getByRole('link', { name: new RegExp(`درس «${lesson!.title.slice(0, 12)}`) })).toBeVisible();
  await writing(page).click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.press('Enter');
  await tool(page, 'جدول').click(); await page.keyboard.type('خلية');
  await expect(kept(page)).toBeVisible({ timeout: 15_000 });
  await page.goto(`/study/session/${session.id}`);
  await open();
  await expect(writing(page).locator('table')).toContainText('خلية');
  await page.context().setOffline(true);
  await writing(page).locator('p').first().click(); await page.keyboard.press('End'); await page.keyboard.type('، ومن غير نت');
  await expect(page.getByText('محفوظة على الجهاز. هتتبعت لما النت يرجع.').first()).toBeVisible();
  await page.context().setOffline(false);
  await expect(kept(page)).toBeVisible({ timeout: 20_000 });
  const { notes } = await learner.get<Changes>('/notes/changes');
  expect(notes).toHaveLength(1);
  expect(notes[0]!.body).toMatch(/من الدرس، ومن غير نت[\s\S]*خلية/);
  expect(JSON.stringify(notes[0]!.doc)).toContain('"table"');
});
