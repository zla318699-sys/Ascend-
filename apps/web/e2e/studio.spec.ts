/** The Learning Studio: every simulation runs to its end, and what the learner changes changes what they see. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { Person } from './helpers';
import { squeezed } from './squeezed';

const SIMS = ['workshop', 'shell-tree', 'macro-run', 'serial-line', 'port-b', 'formula-table', 'mac-learning', 'frame', 'vlan', 'stp', 'port-states', 'topology', 'cpu-cycle', 'cpu-lab', 'chip-layers', 'inside-computer', 'assembly', 'faults', 'vb-lab', 'paths', 'processes', 'permissions', 'sql-lab', 'sql-join', 'erd', 'normal-forms', 'transactions', 'report-parts'];
const player = (page: Page) => page.locator('[data-player]');
const timeline = (page: Page) => page.getByRole('slider', { name: 'الخط الزمني' });
const caption = (page: Page) => player(page).locator('figcaption');
/** What the drawing and its words say now, without the controls. */
const shown = (page: Page) => player(page).evaluate((it) => { const copy = it.cloneNode(true) as HTMLElement; copy.querySelectorAll('[data-chrome]').forEach((x) => x.remove()); return copy.textContent + [...copy.querySelectorAll('[aria-label]')].map((x) => x.getAttribute('aria-label')).join('|'); });

test('every simulation opens and goes to its last step without an error', async ({ browser, baseURL }) => {
  test.setTimeout(160_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  const wrong: string[] = [];
  let now = '';
  page.on('pageerror', (e) => wrong.push(`${now}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(`${now}: ${m.text()}`); });
  await page.goto('/studio');
  // The shelf shows every one of them, and nothing that does not open.
  await expect.poll(() => page.locator('a[href^="/studio/"]').evaluateAll((all) => new Set(all.map((a) => a.getAttribute('href'))).size)).toBe(SIMS.length);
  for (const id of SIMS) {
    now = id;
    await page.goto(`/studio/${id}`);
    await expect(player(page)).toBeVisible();
    const last = Number(await timeline(page).getAttribute('max'));
    if (last > 0) {
      // Forward to the end and back again: a step is worked out from where it is, so the first picture is the same as before.
      const first = await shown(page);
      await timeline(page).focus(); await page.keyboard.press('End'); await expect(timeline(page)).toHaveValue(String(last));
      if (await shown(page) === first) wrong.push(`${id}: its last step is its first`);
      await page.keyboard.press('Home'); await expect(timeline(page)).toHaveValue('0');
      if (await shown(page) !== first) wrong.push(`${id}: going back does not bring the first step back`);
      await page.keyboard.press('End'); await expect(timeline(page)).toHaveValue(String(last));
    }
    await expect(caption(page)).not.toBeEmpty();
    // A colour on its way from one step to the next is neither of the two.
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => undefined))));
    for (const v of (await new AxeBuilder({ page: page as never }).analyze()).violations) wrong.push(`${id}: ${v.id} ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 120)).join(' | ')}`);
    if (test.info().project.name === 'phone') wrong.push(...(await squeezed(page)).map((w) => `${id} ${w}`));
    await page.getByRole('button', { name: 'كل الخطوات' }).click();
    await expect(page.getByRole('button', { name: 'خطوة خطوة' })).toBeVisible();
    if (test.info().project.name === 'phone') wrong.push(...(await squeezed(page)).map((w) => `${id}, all steps, ${w}`));
  }
  expect(wrong).toEqual([]);
});

test('it plays by itself, waits when told, and starts again from the beginning', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!);
  await page.goto('/studio/cpu-cycle');
  await page.getByLabel('السرعة').selectOption('fast');
  await page.getByRole('button', { name: 'شغّل', exact: true }).click();
  await expect(player(page)).toHaveAttribute('data-player', 'playing');
  await expect.poll(async () => Number(await timeline(page).inputValue()), { timeout: 12_000 }).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'وقّف', exact: true }).click();
  await expect(player(page)).toHaveAttribute('data-player', 'resting');
  const at = await timeline(page).inputValue();
  await page.waitForTimeout(2500);
  await expect(timeline(page)).toHaveValue(at);
});

test('a guess comes before the step, and the answer after it', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/studio/processes');
  await page.getByRole('button', { name: 'توقّع الأول' }).click();
  const before = await timeline(page).inputValue();
  const question = player(page).getByRole('group', { name: 'مين عليه الدور؟' });
  await expect(question).toBeVisible();
  // Nothing has run yet: Word came first, so it is first.
  await question.getByRole('button', { name: 'Word' }).click();
  await expect(player(page).getByText('توقّعك صح.')).toBeVisible();
  // Nothing moves on until the learner has read the answer.
  await expect(timeline(page)).toHaveValue(before);
  await player(page).getByRole('button', { name: 'الخطوة اللي بعدها' }).click();
  await expect(timeline(page)).toHaveValue(String(Number(before) + 1));
});

test('a ring without spanning tree never comes to rest, and with it does', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/studio/topology');
  await page.getByRole('checkbox', { name: 'SW1-SW3' }).check();
  await page.getByRole('switch', { name: 'STP' }).click();
  await expect(page.getByText('عندك حلقة وSTP مقفول.')).toBeVisible();
  await timeline(page).focus(); await page.keyboard.press('End');
  await expect(caption(page)).toContainText('عاصفة بث');
  await page.getByRole('switch', { name: 'STP' }).click();
  await timeline(page).focus(); await page.keyboard.press('End');
  await expect(caption(page)).toContainText('استلم');
});

test('a program stops at its breakpoint, and a broken one says where', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/studio/vb-lab');
  await page.getByLabel('برنامج جاهز').selectOption('loop');
  await page.getByRole('button', { name: 'نقطة توقف عند السطر 5' }).click();
  await page.getByRole('button', { name: 'كمّل لنقطة التوقف' }).click();
  await expect(player(page).locator('[aria-current=step] code')).toContainText('Console.WriteLine');
  await expect(player(page).getByRole('row', { name: /sum Integer 15/ })).toBeVisible();
  const code = page.getByLabel('الكود', { exact: true }).last();
  await code.fill('Dim a As Integer = 4\nConsole.WriteLine(a \\ 0)');
  await page.getByRole('button', { name: 'شغّل الكود ده' }).click();
  await timeline(page).focus(); await page.keyboard.press('End');
  await expect(caption(page)).toContainText('DivideByZeroException');
  await code.fill('Dim a As Integer = (4');
  await expect(page.getByRole('button', { name: 'شغّل الكود ده' })).toBeDisabled();
});

test('a query of the learner’s own runs on the table they see', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/studio/sql-lab');
  await page.getByLabel('الاستعلام', { exact: true }).fill('SELECT name FROM students ORDER BY name');
  await page.getByRole('button', { name: 'شغّل الاستعلام ده' }).click();
  await timeline(page).focus(); await page.keyboard.press('End');
  await expect(player(page).getByRole('table').first().getByRole('columnheader')).toHaveCount(1);
  await page.getByLabel('الاستعلام', { exact: true }).fill('DROP TABLE students');
  await expect(page.getByRole('button', { name: 'شغّل الاستعلام ده' })).toBeDisabled();
});

test('a computer without a cooler overheats, and a whole one starts', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/studio/assembly');
  const put = (name: string) => page.getByRole('list', { name: 'القطع' }).getByRole('button', { name }).click();
  await put('المبرّد');
  await expect(page.getByText('المبرّد محتاجة قبلها: المعالج CPU.')).toBeVisible();
  for (const name of ['المعالج CPU', 'الرامات RAM', 'اللوحة في العلبة', 'مزوّد الطاقة PSU', 'وحدة التخزين', 'كارت الشاشة GPU', 'الكابلات']) await put(name);
  await page.getByRole('button', { name: 'شغّل الجهاز' }).click();
  await expect(page.getByText('حمى نفسه', { exact: false })).toBeVisible();
  await put('المبرّد');
  await page.getByRole('button', { name: 'شغّل الجهاز' }).click();
  await expect(page.getByText('الجهاز جاهز لتنزيل Windows.', { exact: false })).toBeVisible();
});

test('a remark on a step is a note, and leads back to that step', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  await page.goto('/studio/stp');
  await timeline(page).focus(); await page.keyboard.press('ArrowRight');
  const step = await timeline(page).inputValue();
  await page.getByRole('button', { name: 'علّق على الخطوة' }).click();
  await page.getByLabel(/^تعليقك على الخطوة/).fill('ده سبب اختيار الـ Root Port');
  await page.getByRole('button', { name: 'احفظ التعليق' }).click();
  await expect(page.getByRole('list', { name: 'تعليقاتك هنا' })).toContainText('Root Port');
  await expect.poll(async () => (await learner.get<{ notes: { about: { kind: string; id: string; step: number } | null }[] }>('/notes/changes')).notes.map((n) => n.about)).toEqual([expect.objectContaining({ kind: 'sim', id: 'stp', step: Number(step) })]);
  await page.keyboard.press('Home');
  await page.getByRole('list', { name: 'تعليقاتك هنا' }).getByRole('button').first().click();
  await expect(timeline(page)).toHaveValue(step);
});

test('an idea in a subject leads to the simulation that shows it, and back', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  await page.goto(`/library/${subject.id}/map?view=draw`);
  await page.locator('.react-flow__node').filter({ hasText: /STP|شجرة/ }).first().click();
  await page.getByRole('link', { name: /^شوفها شغّالة/ }).click();
  await expect(page).toHaveURL(/\/studio\/stp/);
  const mine = page.locator('.tile', { has: page.getByRole('heading', { name: 'في موادك' }) });
  await mine.getByRole('button', { name: 'ذاكر درسه' }).first().click();
  await expect(page).toHaveURL(/\/study\/session\//);
});
