/** Every page at the widths that people have, and on its side: nothing is wider than its window, and nothing to press or to write in is outside it. */
import { expect } from '@playwright/test';
import { test } from './pages';

const SIZES = { phone: [[320, 640], [360, 740], [390, 844], [412, 915], [844, 390]], desktop: [[768, 1024], [1024, 768], [1280, 800], [1440, 900]] } as const;

for (const part of [0, 1, 2]) test(`no page is wider than its window, whatever the window: ${part + 1} of 3`, async ({ people }) => {
  test.setTimeout(150_000);
  const { learner, teacher, learnerPages, teacherPages } = people;
  const all = [...Object.entries(learnerPages).map(([name, path]) => ({ person: learner, name, path })), ...Object.entries(teacherPages).map(([name, path]) => ({ person: teacher, name, path }))];
  const found: string[] = [];
  for (const person of [learner, teacher]) {
    const page = await person.page.context().newPage();
    for (const { name, path } of all.filter((p, i) => p.person === person && i % 3 === part)) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      for (const [width, height] of SIZES[test.info().project.name as keyof typeof SIZES]) {
        await page.setViewportSize({ width, height });
        // What measures the page to choose a layout has done so.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 90))));
        found.push(...(await page.evaluate(() => {
          const wrong: string[] = []; const extra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          if (extra > 0) wrong.push(`scrolls sideways by ${extra}px`);
          const scrolls = (e: Element | null): boolean => { for (let at = e?.parentElement ?? null; at && at !== document.body; at = at.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(at).overflowX)) return true; return false; };
          for (const e of document.querySelectorAll('main :is(a, button, input, select, textarea, h1, h2, [role=tab]), nav :is(a, button)')) {
            const box = e.getBoundingClientRect();
            if (box.width < 2 || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('.sr-only, [inert]') || scrolls(e)) continue;
            if (box.left < -1 || box.right > innerWidth + 1) wrong.push(`outside: ${e.tagName.toLowerCase()} ${(e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 30)}`);
          }
          return wrong.slice(0, 3);
        })).map((what) => `${name} at ${width}x${height}: ${what}`));
      }
    }
    await page.close();
  }
  expect(found).toEqual([]);
});
