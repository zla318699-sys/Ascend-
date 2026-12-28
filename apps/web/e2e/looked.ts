/** What a person would see, measured on the page as it is drawn. */
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

export const wrong = async (page: Page) => (await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);

/** How light the page is in one spot, as it is drawn: 0 is black and 255 is white. */
export async function lightAt(page: Page, x: number, y: number) {
  const shot = (await page.screenshot({ clip: { x: x - 3, y: y - 3, width: 6, height: 6 }, scale: 'css' })).toString('base64');
  return page.evaluate(async (data) => {
    const picture = new Image(); picture.src = `data:image/png;base64,${data}`; await picture.decode();
    const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!;
    pen.drawImage(picture, 0, 0, 1, 1);
    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  }, shot);
}

/** Words in smaller letters than a phone may have. What only a reader of the page hears has no size. */
export const small = (page: Page, where: string, least = 15) => page.evaluate(([where, least]) => {
  const found = new Set<string>();
  for (const root of document.querySelectorAll(where)) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const e = n.parentElement!;
      if (!n.textContent?.trim() || e.closest('.sr-only') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const size = parseFloat(getComputedStyle(e).fontSize);
      if (size < least) found.add(`${size}: ${n.textContent.trim().slice(0, 30)}`);
    }
  }
  return [...found];
}, [where, least] as const);

/**
 * Words against what is really drawn behind them, on a photograph as well, where axe has no answer: the same place without
 * its letters, and of that the tenth that is worst for them. The owner's measure: 5.5 for words, 4.5 from 24 px.
 */
export async function faint(page: Page, which: string, least = 5.5, large = 4.5) {
  // A colour on its way to another is no colour of the page.
  const calm = await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
  const words = await page.evaluate((which) => {
    const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
    const read = (c: string) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data]; };
    const found = new Map<string, { text: string; box: number[]; ink: number[]; size: number }>();
    // The bar at the foot of a phone floats a little above the edge. What shows in that gap is on its way, in the shadow of the bar. It is read, and measured, above it.
    const bar = [...document.querySelectorAll('[data-dock]')].find((e) => e.checkVisibility())?.getBoundingClientRect().top ?? Infinity;
    for (const root of document.querySelectorAll(which)) {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const e = n.parentElement!;
        if (!n.textContent?.trim() || e.closest('.sr-only, :disabled') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          // The letters stand in the middle of their line. Above and below them is only the line.
          const [top, foot] = [r.top + r.height * 0.24, r.bottom - r.height * 0.2];
          const [x, y, w, h] = [Math.max(0, r.left), Math.max(0, top), Math.min(innerWidth, r.right) - Math.max(0, r.left), Math.min(innerHeight, foot) - Math.max(0, top)];
          if (w < 3 || h < 6 || (r.top >= bar && !e.closest('[data-dock]'))) continue;
          // Only what is seen: nothing else lies over the middle of it.
          const over = document.elementsFromPoint(x + w / 2, y + h / 2).find((at) => getComputedStyle(at).pointerEvents !== 'none' && at.checkVisibility());
          if (getComputedStyle(e).pointerEvents !== 'none' && over && !over.contains(e) && !e.contains(over)) continue;
          const s = getComputedStyle(e);
          found.set(`${n.textContent.trim()} ${Math.round(x)} ${Math.round(y)}`, { text: n.textContent.trim().slice(0, 32), box: [x, y, w, h], ink: read(s.color), size: parseFloat(s.fontSize) });
        }
      }
    }
    // The hint in an empty field is no text of the page. It stands on the first line of the field.
    for (const e of document.querySelectorAll<HTMLTextAreaElement>(`:is(${which}) :placeholder-shown`)) {
      const [r, s, hint] = [e.getBoundingClientRect(), getComputedStyle(e), getComputedStyle(e, '::placeholder')];
      const [line, rtl, wide] = [parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.5, s.direction === 'rtl', Math.min(120, r.width / 2)];
      const y = r.top + parseFloat(s.paddingTop) + line * 0.3;
      if (e.checkVisibility() && y > 0 && y + line * 0.4 < innerHeight) found.set(`hint ${e.placeholder}`, { text: e.placeholder.slice(0, 32), box: [rtl ? r.right - parseFloat(s.paddingRight) - wide : r.left + parseFloat(s.paddingLeft), y, wide, line * 0.4], ink: read(hint.color), size: parseFloat(s.fontSize) });
    }
    return [...found.values()];
  }, which);
  const quiet = await page.addStyleTag({ content: '*, ::placeholder { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .stp-traffic { visibility: hidden !important; }' });
  const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
  for (const tag of [quiet, calm]) await tag.evaluate(async (e) => { (e as Element).remove(); await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); });
  return page.evaluate(async ({ shot, words, least, large }) => {
    const picture = new Image(); picture.src = `data:image/png;base64,${shot}`; await picture.decode();
    const pen = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height }).getContext('2d', { willReadFrequently: true })!;
    pen.drawImage(picture, 0, 0);
    const light = (c: number[]) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
    return words.flatMap(({ text, box: [x, y, w, h], ink, size }) => {
      const { data } = pen.getImageData(Math.round(x!), Math.round(y!), Math.max(1, Math.round(w!)), Math.max(1, Math.round(h!)));
      const all: number[] = [];
      const share = ink[3]! / 255;
      for (let i = 0; i < data.length; i += 4) {
        const on = [data[i]!, data[i + 1]!, data[i + 2]!];
        const [a, b] = [light(on.map((v, k) => ink[k]! * share + v * (1 - share))), light(on)].sort((p, q) => q - p);
        all.push((a! + 0.05) / (b! + 0.05));
      }
      const worst = all.sort((a, b) => a - b)[Math.floor(all.length / 10)]!;
      return worst < (size >= 24 ? large : least) ? [`${worst.toFixed(1)} "${text}" (${size} px)`] : [];
    });
  }, { shot, words, least, large });
}
