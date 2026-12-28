/** In a build every file brings the Arabic words that it says (vite.config.ts). Whatever a page says, it says in words, and never by the name of a word. */
import { expect, type Page } from '@playwright/test';
import { ar } from '../src/i18n/ar';
import { test } from './pages';

/** All that is written on the page, or read out from it, and looks like 'study.start'. */
const names = (page: Page) => page.evaluate((sections) => {
  const name = new RegExp(`(?<![\\w./-])(?:${sections})\\.[a-z]\\w*(?:\\.\\w+)*`, 'g');
  const said = [document.title];
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, (n) => (n.parentElement?.closest('script, style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
  while (texts.nextNode()) said.push(texts.currentNode.textContent ?? '');
  for (const e of document.querySelectorAll('*')) for (const a of ['aria-label', 'aria-description', 'aria-valuetext', 'placeholder', 'title', 'alt']) said.push(e.getAttribute(a) ?? '');
  return [...new Set(said.flatMap((text) => text.match(name) ?? []))];
}, Object.keys(ar).join('|'));

for (const who of ['learner', 'pupil', 'teacher'] as const) test(`every page of a ${who} speaks in words`, async ({ people }) => {
  test.setTimeout(120_000);
  const { page } = people[who];
  const found: Record<string, string[]> = {};
  for (const [name, url] of Object.entries(people[`${who}Pages`])) {
    // Opened by itself, so that nothing another page brought is there.
    await page.goto(url);
    await expect(page.getByRole('heading').first(), name).toBeVisible();
    await expect(page.locator('[aria-busy="true"], .skeleton'), name).toHaveCount(0);
    const left = await names(page);
    if (left.length > 0) found[name] = left;
  }
  expect(found).toEqual({});
});

test('the way in speaks in words', async ({ page }) => {
  for (const url of ['/signin', '/register', '/recover']) {
    await page.goto(url);
    await expect(page.getByRole('button').first()).toBeVisible();
    expect(await names(page), url).toEqual([]);
  }
});
