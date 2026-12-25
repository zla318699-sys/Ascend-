import type { Page } from '@playwright/test';

/** WCAG 1.4.10 and 1.4.4: a window of 320 px, and letters twice as large. No page is wider than its window, no name is cut, and nothing that can be pressed is off the screen. */
export async function squeezed(page: Page) {
  const found: string[] = [];
  const size = page.viewportSize()!;
  for (const [what, width, letters] of [['at 320 px', 320, '100%'], ['with letters twice as large', size.width, '200%']] as const) {
    await page.setViewportSize({ width, height: size.height });
    found.push(...(await page.evaluate(async ([w, l]) => {
      const root = document.documentElement;
      root.style.fontSize = l;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const over = root.scrollWidth - root.clientWidth;
      const cut = [...document.querySelectorAll('main :is(button, a, h1, h2, h3, label, time, strong)')].filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && !e.closest('.sr-only')).map((e) => e.textContent.trim().slice(0, 30));
      // What can be pressed or written in is on the screen, or in something that can be moved sideways. No name in the bar runs into the next.
      const moves = (e: Element | null): boolean => { for (let at = e; at; at = at.parentElement) if (at.matches('.react-flow') || (at.scrollWidth > at.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(at).overflowX))) return true; return false; };
      const off = [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary')].filter((e) => { const at = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && at.width > 1 && (at.left < -1 || at.right > innerWidth + 1) && !e.closest('.sr-only, .sr-only-focusable, [inert]') && !moves(e.parentElement); });
      const bar = [...document.querySelectorAll('nav')].find((n) => getComputedStyle(n).position === 'fixed' && n.clientHeight > 0);
      const ways = [...(bar?.querySelectorAll('a, button') ?? [])].map((e) => { const r = document.createRange(); r.selectNodeContents(e); const at = r.getBoundingClientRect(); return { name: e.textContent.trim(), left: at.left, right: at.right }; }).sort((a, b) => a.left - b.left);
      const lost = [...off.map((e) => (e.getAttribute('aria-label') ?? e.textContent.trim()).slice(0, 30) || e.tagName), ...ways.filter((e, i) => i > 0 && e.left < ways[i - 1]!.right - 1).map((e) => e.name)];
      // In the bar over a lesson or an exam: the way out, the pieces of the progress, the time, and the notes.
      const on = [...document.querySelectorAll('header[data-chrome] :is(button, [role=timer], [role=img] > *)')].map((e) => ({ name: e.getAttribute('aria-label') ?? (e.textContent.trim() || 'the progress'), at: e.getBoundingClientRect() })).filter((e) => e.at.width > 0).sort((a, b) => a.at.left - b.at.left);
      lost.push(...new Set(on.filter((e, i) => i > 0 && e.at.left < on[i - 1]!.at.right - 1).map((e) => `${e.name}, in the bar`)));
      root.style.fontSize = '';
      return [...lost.map((t) => `${w}: "${t}" has no room`), ...(over > 1 ? [`${w}: scrolls sideways by ${over}px`] : []), ...cut.map((t) => `${w}: "${t}" is cut`)];
    }, [what, letters] as const)));
  }
  await page.setViewportSize(size);
  return found;
}
