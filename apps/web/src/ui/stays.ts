import type { RefCallback } from 'react';

/** The same as the page has where there is no bar: `scroll-padding-block` in app.css. */
const ROOM = 16;

/**
 * For a bar that stays at the top or the bottom of the window while the page goes on under it. The page is told how much
 * the bars take, whatever the size of their letters, so that what gets the focus stops beside them and not behind them.
 * What stands in the bar itself is in view already: `[data-stays]` in app.css keeps the page from moving when it is reached.
 */
const staysAt = (side: 'Top' | 'Bottom'): RefCallback<HTMLElement> => {
  const taken = new Map<HTMLElement, number>();
  const measures = new Map<HTMLElement, () => void>();
  const tell = () => { const most = Math.max(0, ...taken.values()); document.documentElement.style[`scrollPadding${side}`] = most > 0 ? `${most + ROOM}px` : ''; };
  return (bar) => {
    if (!bar) return;
    const measure = () => {
      const s = getComputedStyle(bar);
      const own = bar.offsetHeight > 0 && /fixed|sticky/.test(s.position) ? bar.offsetHeight + parseFloat(side === 'Top' ? s.top : s.bottom) : 0;
      if (taken.get(bar) === own) return;
      taken.set(bar, own);
      bar.dataset.stays = side;
      bar.style.setProperty('--stays', `${own + ROOM}px`);
      // What floats right above the lowest bar asks where that one ends: `bottom: calc(var(--floor) + …)`. It has just been moved, without a change of its size.
      if (bar.dataset.floor !== undefined) { document.documentElement.style.setProperty('--floor', `${own}px`); for (const [other, again] of measures) if (other !== bar) again(); }
      tell();
    };
    const watch = new ResizeObserver(measure);
    measures.set(bar, measure);
    watch.observe(bar);
    return () => {
      watch.disconnect(); taken.delete(bar); measures.delete(bar);
      if (bar.dataset.floor !== undefined) { document.documentElement.style.removeProperty('--floor'); for (const again of measures.values()) again(); }
      tell();
    };
  };
};
export const staysOnTop = staysAt('Top');
export const staysBelow = staysAt('Bottom');

/**
 * For what stays beside the text, with the class `beside-*`, which has to know how high it is. What is higher than the
 * window stays by its lower edge. While something near its upper edge has the focus, it stays by that one, or nobody would see it.
 */
export const staysBeside: RefCallback<HTMLElement> = (it) => {
  if (!it) return;
  const watch = new ResizeObserver(() => it.style.setProperty('--own', `${it.offsetHeight}px`));
  watch.observe(it);
  const show = (e: FocusEvent) => { const above = (e.target as Element).getBoundingClientRect().top - it.getBoundingClientRect().top; it.toggleAttribute('data-upper', above < it.offsetHeight - innerHeight + 2 * ROOM); };
  const leave = () => it.removeAttribute('data-upper');
  it.addEventListener('focusin', show);
  it.addEventListener('focusout', leave);
  return () => { watch.disconnect(); it.removeEventListener('focusin', show); it.removeEventListener('focusout', leave); };
};
