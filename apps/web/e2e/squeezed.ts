import type { Page } from '@playwright/test';

/**
 * WCAG 1.4.10 and 1.4.4: a window of 320 px, and letters twice as large. No page is wider than its window, no name is
 * cut, no short word is broken in the middle, nothing that can be pressed is off the screen, and no picture and no
 * button in a corner lies on what is written. On a computer, only with the larger letters.
 */
export async function squeezed(page: Page, narrow = true) {
  const found: string[] = [];
  const size = page.viewportSize()!;
  for (const [what, width, letters] of [['at 320 px', 320, '100%'], ['with letters twice as large', size.width, '200%'], ['at 320 px with letters twice as large', 320, '200%']] as const) {
    if (width === 320 && !narrow) continue;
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
      const ways = [...(bar?.querySelectorAll('a, button') ?? [])].map((e) => {
        // As far as it is seen: what only a reader of the page hears takes no room.
        const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), seen: DOMRect[] = [];
        for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent?.trim() && !n.parentElement!.closest('.sr-only')) { const r = document.createRange(); r.selectNodeContents(n); seen.push(r.getBoundingClientRect()); }
        return { name: e.textContent.trim(), left: Math.min(...seen.map((r) => r.left)), right: Math.max(...seen.map((r) => r.right)) };
      }).sort((a, b) => a.left - b.left);
      const lost = [...off.map((e) => (e.getAttribute('aria-label') ?? e.textContent.trim()).slice(0, 30) || e.tagName), ...ways.filter((e, i) => i > 0 && e.left < ways[i - 1]!.right - 1).map((e) => e.name)];
      // In the bar over a lesson or an exam: the way out, the pieces of the progress, the time, and the notes.
      const inBar = [...document.querySelectorAll('header[data-chrome] :is(button, [role=timer], [role=img] > *)')].map((e) => ({ name: e.getAttribute('aria-label') ?? (e.textContent.trim() || 'the progress'), at: e.getBoundingClientRect() })).filter((e) => e.at.width > 0).sort((a, b) => a.at.left - b.at.left);
      lost.push(...new Set(inBar.filter((e, i) => i > 0 && e.at.left < inBar[i - 1]!.at.right - 1).map((e) => `${e.name}, in the bar`)));
      // What can be seen of something, after everything around it that cuts it off.
      const seen = (e: Element, at: DOMRect) => { let [l, t, r, b] = [at.left, at.top, at.right, at.bottom]; for (let up = e.parentElement; up && up !== document.body; up = up.parentElement) if (getComputedStyle(up).overflow !== 'visible') { const u = up.getBoundingClientRect(); [l, t, r, b] = [Math.max(l, u.left), Math.max(t, u.top), Math.min(r, u.right), Math.min(b, u.bottom)]; } return { l, t, r, b }; };
      const strong = (e: Element) => { let all = 1; for (let up: Element | null = e; up; up = up.parentElement) all *= Number(getComputedStyle(up).opacity); return all > 0.3; };
      const pinned = (e: Element) => getComputedStyle(e).position === 'absolute' || e.closest('.absolute') !== null;
      // A picture has air around the thing on it. A pin on a picture is meant to be there. The window of Today is the wall that the
      // words are written on: book.spec.ts keeps them off the plant, and measures each of them against what is behind it.
      // The road is drawn behind all its words as well: road.spec.ts holds each name clear of each station, and measures every word.
      // While a dialog is open, what stands behind it is not what is read.
      const front = document.querySelector('dialog[open]') ?? document.querySelector('main')!;
      const lying = [...front.querySelectorAll('img:not(.sun-view > *, .road-scene *, .road-piece *), .stage-corner button')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.clientWidth > 24 && strong(e)).map((e) => { const at = seen(e, e.getBoundingClientRect()); const air = e.matches('img') ? 0.14 : 0; const [w, h] = [at.r - at.l, at.b - at.t]; return { e, l: at.l + w * air, r: at.r - w * air, t: at.t + h * air, b: at.b - h * air }; });
      const words = [...front.querySelectorAll('button, a, h1, h2, h3, p, strong')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !pinned(e)).flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter((at) => at.width > 8 && at.height > 8).map((at) => ({ e, ...seen(e, at) })); });
      // A picture may touch the box of a line. A button covers what it lies on, if it is one letter.
      const on = lying.flatMap((i) => words.filter((x) => { if (x.e.contains(i.e) || i.e.contains(x.e)) return false; const [w, h] = [Math.min(i.r, x.r) - Math.max(i.l, x.l), Math.min(i.b, x.b) - Math.max(i.t, x.t)]; return w > 6 && h > 6 && w * h > (i.e.matches('img') ? 0.12 * (x.r - x.l) * (x.b - x.t) : 0); }).slice(0, 1).map((x) => `${i.e.matches('img') ? 'a picture' : 'a button in the corner'} lies on "${x.e.textContent.trim().slice(0, 30)}"`));
      // An address or a long name in code may break anywhere. A word that people read may not.
      const broken: string[] = []; const texts = document.createTreeWalker(front, NodeFilter.SHOW_TEXT);
      for (let node = texts.nextNode() as Text | null; node; node = texts.nextNode() as Text | null) {
        if (!node.data.trim() || /\S@\S/.test(node.data) || !node.parentElement!.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || node.parentElement!.closest('.sr-only, svg, code, pre, .react-flow')) continue;
        for (const word of node.data.matchAll(/[\p{L}\p{M}]{2,12}/gu)) { const r = document.createRange(); r.setStart(node, word.index); r.setEnd(node, word.index + word[0].length); const lines = new Set([...r.getClientRects()].filter((at) => at.width > 1).map((at) => Math.round(at.top / 6))); if (lines.size > 1) broken.push(word[0]); }
      }
      // What makes the page wider than its window, by name: the first thing that reaches past the edge where it can be moved to.
      const past = over > 1 ? [...document.querySelectorAll('body *')].filter((e) => { const at = e.getBoundingClientRect(); return at.width > 0 && (at.left < -1 || at.right > innerWidth + 1) && !e.closest('svg, .sr-only, .sr-only-focusable, [inert]') && !moves(e.parentElement); }).slice(-3).map((e) => `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''} "${e.textContent.trim().slice(0, 20)}"`) : [];
      root.style.fontSize = '';
      return [...[...new Set(broken)].slice(0, 6).map((t) => `${w}: the word "${t}" is broken`), ...on.map((t) => `${w}: ${t}`), ...lost.map((t) => `${w}: "${t}" has no room`), ...(over > 1 ? [`${w}: scrolls sideways by ${over}px, for ${past.join(', ')}`] : []), ...cut.map((t) => `${w}: "${t}" is cut`)];
    }, [what, letters] as const)));
  }
  await page.setViewportSize(size);
  return found;
}
