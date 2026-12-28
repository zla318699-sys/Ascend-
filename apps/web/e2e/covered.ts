import type { Page } from '@playwright/test';

/** WCAG 2.4.11: a page is gone through with the keyboard alone. Whatever has the focus is on the screen, and no bar that stays in its place lies over any part of it. */
export async function covered(page: Page) {
  const found = new Set<string>();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); });
  for (let stop = 0; stop < 150; stop += 1) {
    await page.keyboard.press('Tab');
    const said = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      // Something drawn, such as a cable in the lab, takes the focus as well. Its box says nothing about where it is seen.
      if (!(e instanceof HTMLElement)) return '';
      if (e.closest('.react-flow')) return '';
      // A choice is a small mark, or none at all, with the words that name it around it.
      const it = (e.matches('input[type=radio], input[type=checkbox], .sr-only') && (e.closest('label') ?? (e as HTMLInputElement).labels?.[0])) || e;
      // Of a field with many lines, a browser shows the line that is written in, which is the first.
      const whole = it.getBoundingClientRect(), b = new DOMRect(whole.x, whole.y, whole.width, e.matches('textarea') ? Math.min(whole.height, 44) : whole.height); if (b.height > innerHeight / 2) return '';
      const name = (e.getAttribute('aria-label') ?? it.textContent.trim().replace(/\s+/g, ' ')).slice(0, 40) || e.tagName;
      if (b.top < -1 || b.bottom > innerHeight + 1) return `"${name}" is off the screen`;
      const bar = (x: number, y: number) => { for (let at = document.elementFromPoint(x, y); at && !at.contains(it); at = at.parentElement) if (/fixed|sticky/.test(getComputedStyle(at).position)) return at; return null; };
      const [x, y] = [Math.min(8, b.width / 4), Math.min(4, b.height / 4)];
      const over = [[b.left + b.width / 2, b.top + b.height / 2], [b.left + x, b.top + y], [b.right - x, b.top + y], [b.left + x, b.bottom - y], [b.right - x, b.bottom - y]].map(([px, py]) => bar(px!, py!)).find(Boolean);
      return over ? `"${name}" is under ${over.getAttribute('aria-label') ?? over.tagName.toLowerCase()}` : '';
    });
    if (said === null) break;
    if (said) found.add(said);
  }
  // Nor does a bar keep the last words of a page for itself when there is nowhere further to go.
  for (const words of await page.evaluate(async () => {
    scrollTo(0, document.documentElement.scrollHeight); await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const bars = [...document.querySelectorAll<HTMLElement>('nav, main div, main form')].filter((e) => { const s = getComputedStyle(e); return e.offsetHeight > 0 && /fixed|sticky/.test(s.position) && s.bottom !== 'auto'; });
    const under: string[] = []; const main = document.querySelector('main'); if (!main || bars.length === 0 || document.querySelector('dialog[open]')) return under;
    const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent?.trim() || !n.parentElement!.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || n.parentElement!.closest('.sr-only, .react-flow, [role=img], [inert]')) continue;
      const r = document.createRange(); r.selectNodeContents(n); const at = r.getBoundingClientRect();
      if (at.width > 2 && bars.some((bar) => { const b = bar.getBoundingClientRect(); return !bar.contains(n) && at.bottom > b.top + 2 && at.top < b.bottom && at.left < b.right && at.right > b.left; })) under.push(n.textContent.trim().slice(0, 40));
    }
    return under;
  })) found.add(`"${words}" stays under a bar at the end of the page`);
  return [...found];
}
