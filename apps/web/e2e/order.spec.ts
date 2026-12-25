/** An Arabic page with English names in it: everything stands on the page's side, and every term keeps its own order. */
import { expect, type Locator } from '@playwright/test';
import { test } from './pages';

/** Where two pieces of one text stand, from the left of the window. */
const places = (on: Locator, a: string, b: string) => on.evaluate((e, [x, y]) => {
  const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  const at = (piece: string, from: number) => { for (let n = walk.currentNode as Text | null; n; n = walk.nextNode() as Text | null) { const i = n.nodeType === 3 ? n.data.indexOf(piece, from) : -1; if (i >= 0) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + piece.length); return { left: r.getBoundingClientRect().left, node: n, next: i + piece.length }; } } return null; };
  walk.nextNode();
  const first = at(x!, 0)!; const second = at(y!, first.next)!;
  return [first.left, second.left] as const;
}, [a, b]);

test('names in the other script stand on the page’s side', async ({ people }) => {
  test.setTimeout(90_000);
  const { page } = people.learner;
  const found: string[] = [];
  for (const [name, path] of Object.entries(people.learnerPages)) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    found.push(...(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main bdi, main [dir]')].flatMap((e) => {
      const up = getComputedStyle(e.parentElement!); const s = getComputedStyle(e);
      // Only names and short answers: a paragraph in English begins where English begins.
      if (s.display === 'inline' || s.direction !== 'ltr' || up.direction !== 'rtl' || /center|left/.test(up.textAlign) || !e.textContent.trim() || e.closest('.reading, svg, pre, textarea, [dir="ltr"].well, .react-flow') || e.children.length > 0) return [];
      const range = document.createRange(); range.selectNodeContents(e); const text = range.getBoundingClientRect(); const box = e.getBoundingClientRect();
      if (box.width === 0 || range.getClientRects().length > 1) return [];
      return box.right - parseFloat(s.paddingRight) - text.right > 2 ? [e.textContent.trim().slice(0, 40)] : [];
    }))).map((x) => `${name}: ${x}`));
  }
  expect(found).toEqual([]);
});

test('a device, a ratio and a menu are where they are read', async ({ people }) => {
  const { page } = people.learner;
  await page.goto('/settings/account');
  const device = page.getByText(/^Chrome على/).first();
  const [browser, on] = await places(device, 'Chrome', 'على');
  expect(browser, 'the browser is named first, so it stands to the right').toBeGreaterThan(on);
  await page.goto('/studio');
  const ratio = page.getByText('والمفتاح الأجنبي بيروح فين').first();
  await ratio.scrollIntoViewIfNeeded();
  const [left, right] = await ratio.evaluate((e) => { const n = [...e.childNodes].find((x) => x.textContent!.includes('N'))! as Text; const i = n.data.indexOf(':N'); const box = (from: number) => { const r = document.createRange(); r.setStart(n, from); r.setEnd(n, from + 1); return r.getBoundingClientRect().left; }; return [box(i - 1), box(i + 1)] as const; });
  expect(left, 'one to many, and not many to one').toBeLessThan(right);
  await page.goto('/plan');
  // Late in the evening nothing is left of today, and early in the morning all may stand on it: whichever day has several things to do is opened.
  const { today, days } = await people.learner.get<{ today: string; days: { day: string; blocks: unknown[] }[] }>('/plan?days=7');
  const full = days.find((d) => d.blocks.length > 1)!;
  // Today is open already, and on a phone a press would fold it.
  if (full.day !== today) await page.locator(`[data-day="${full.day}"]`).click();
  // On a phone the sessions stand inside the row of their day, and the day itself is not one of them.
  const rows = page.locator('ol > li').filter({ has: page.getByRole('button', { name: /^عدّل/ }) }).filter({ hasNot: page.locator('li') });
  await expect(rows.first()).toBeVisible();
  // The first one has a button of its own under its text on a phone. The rest have the menu alone, at the end of the row.
  for (const row of (await rows.all()).slice(1)) {
    const menu = (await row.getByRole('button', { name: /^عدّل/ }).boundingBox())!; const text = (await row.locator('p').last().boundingBox())!;
    expect(menu.y, 'the menu stands beside the text').toBeLessThan(text.y + text.height);
    expect(menu.x, 'at the end of the row').toBeLessThan(text.x + 1);
  }
});

test('every part of the network is inside its frame', async ({ people }) => {
  const { page } = people.learner;
  await page.goto('/studio/topology');
  const node = page.locator('.react-flow__node');
  await expect(node).toHaveCount(7);
  await expect.poll(() => page.locator('.react-flow').first().evaluate((frame) => {
    const f = frame.getBoundingClientRect(); const all = [...frame.querySelectorAll('.react-flow__node')].map((n) => n.getBoundingClientRect());
    return Math.min(...all.flatMap((n) => [n.left - f.left, f.right - n.right, n.top - f.top, f.bottom - n.bottom]));
  })).toBeGreaterThanOrEqual(10);
});
