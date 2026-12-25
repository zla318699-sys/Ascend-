/**
 * What a simulation draws, what the learner has chosen, what it says and what its marks mean are one state. Spanning
 * tree is the example, because its first picture was once read as showing priorities that nobody had chosen.
 */
import { expect, test, type Page } from '@playwright/test';
import { Person } from './helpers';

const player = (page: Page) => page.locator('[data-player]');
/** On a phone what can be changed is folded above the steps, and folds again when the original is put back. */
const change = async (page: Page) => { const button = page.getByRole('button', { name: 'غيّر فيها' }); if (await button.isVisible()) await button.click(); };
const timeline = (page: Page) => page.getByRole('slider', { name: 'الخط الزمني' });
const to = async (page: Page, key: 'Home' | 'End' | 'ArrowUp') => { await timeline(page).focus(); await page.keyboard.press(key); };
/** Everything the page claims about the tree, read from four places. */
const claims = (page: Page) => player(page).evaluate((it) => {
  const boxes = [...it.querySelectorAll('svg g')].map((g) => [...g.children].filter((c) => c.tagName === 'text').map((c) => c.textContent ?? '')).filter((x) => /^SW\d/.test(x[0] ?? ''));
  return {
    drawn: Object.fromEntries(boxes.map(([name, id]) => [name!.replace(' ★', ''), Number(id!.split(':')[0])])),
    star: boxes.find(([name]) => name!.includes('★'))?.[0]?.replace(' ★', '') ?? null,
    chosen: Object.fromEntries([...it.querySelectorAll('select')].filter((s) => /^SW\d/.test(s.labels?.[0]?.textContent ?? '')).map((s) => [s.labels![0]!.textContent!.slice(0, 3), Number(s.selectedOptions[0]!.textContent)])),
    said: it.querySelector('figcaption p')!.textContent!.replace(/[\u2066-\u2069]/g, ''),
    label: it.querySelector('svg[role=img]')!.getAttribute('aria-label'),
  };
});

test('spanning tree: the drawing, the choices, the words and the marks agree, whatever is chosen', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/studio/stp');
  await expect(player(page)).toBeVisible();
  const choose = (name: string, value: string) => page.getByLabel(`${name} priority`).selectOption(value);
  const root = async (name: string, why: RegExp) => {
    await to(page, 'Home'); await to(page, 'ArrowUp');
    const now = await claims(page);
    expect(now.drawn).toEqual(now.chosen);
    expect(now.star).toBe(name);
    expect(now.label).toContain(`root ${name}`);
    expect(now.said).toContain(`${name} هو الجذر`);
    expect(now.said).toMatch(why);
  };
  await change(page);
  // As it opens, before anything is touched.
  await to(page, 'Home');
  expect((await claims(page)).drawn).toEqual((await claims(page)).chosen);
  await root('SW1', /أقل عنوان MAC/);
  await choose('SW3', '24576');
  await root('SW3', /24576/);
  // All three equal, at another value than the first one: the lowest address decides again.
  await choose('SW1', '24576'); await choose('SW2', '24576');
  await root('SW1', /أقل عنوان MAC/);
  await choose('SW1', '32768');
  await root('SW2', /أقل عنوان MAC/);

  // A cut cable brings the spare one in, and mending it brings the picture back.
  await page.getByRole('button', { name: 'رجّع الأصل' }).click();
  await root('SW1', /أقل عنوان MAC/);
  await to(page, 'End');
  const whole = await claims(page);
  expect(whole.label).toBe('root SW1, blocked SW2-SW3 at SW3');
  await change(page);
  await page.getByRole('checkbox', { name: 'SW1-SW2' }).check();
  await to(page, 'End');
  expect((await claims(page)).label).toBe('root SW1');
  expect((await claims(page)).said).toContain('مفيش وصلة زيادة');
  await page.getByRole('button', { name: 'رجّع الأصل' }).click();
  await to(page, 'End');
  expect(await claims(page)).toEqual(whole);
  // It is the classic protocol and says so.
  await change(page);
  await expect(player(page)).toContainText('802.1D');
});

test('whoever guesses first is not shown the answer first, and a change of the network asks again', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!, { still: true });
  await page.goto('/studio/stp');
  await page.getByRole('button', { name: 'توقّع الأول' }).click();
  expect(await claims(page)).toMatchObject({ star: null });
  const who = player(page).getByRole('group', { name: 'مين هيبقى الجذر؟' });
  await expect(who).toBeVisible();
  await expect(player(page).getByText('هو الجذر')).toHaveCount(0);
  await who.getByRole('button', { name: 'SW2' }).click();
  await expect(player(page).getByText('لأ. الصح: SW1.')).toBeVisible();
  await player(page).getByRole('button', { name: 'الخطوة اللي بعدها' }).click();
  expect((await claims(page)).star).toBe('SW1');
  await change(page);
  await page.getByLabel('SW2 priority').selectOption('24576');
  // Another network is another question, and its answer waits as well.
  expect((await claims(page)).star).toBeNull();
  await player(page).getByRole('group', { name: 'مين هيبقى الجذر؟' }).getByRole('button', { name: 'SW2' }).click();
  await expect(player(page).getByText('توقّعك صح.')).toBeVisible();
});
