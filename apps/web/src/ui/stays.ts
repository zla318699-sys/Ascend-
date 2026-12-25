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
  const tell = () => { const most = Math.max(0, ...taken.values()); document.documentElement.style[`scrollPadding${side}`] = most > 0 ? `${most + ROOM}px` : ''; };
  return (bar) => {
    if (!bar) return;
    const watch = new ResizeObserver(() => {
      const s = getComputedStyle(bar);
      const own = bar.offsetHeight > 0 && /fixed|sticky/.test(s.position) ? bar.offsetHeight + parseFloat(side === 'Top' ? s.top : s.bottom) : 0;
      taken.set(bar, own);
      bar.dataset.stays = side;
      bar.style.setProperty('--stays', `${own + ROOM}px`);
      // What floats right above the lowest bar asks where that one ends: `bottom: calc(var(--floor) + …)`.
      if (bar.dataset.floor !== undefined) document.documentElement.style.setProperty('--floor', `${own}px`);
      tell();
    });
    watch.observe(bar);
    return () => { watch.disconnect(); taken.delete(bar); if (bar.dataset.floor !== undefined) document.documentElement.style.removeProperty('--floor'); tell(); };
  };
};
export const staysOnTop = staysAt('Top');
export const staysBelow = staysAt('Bottom');

/** For what stays beside the text, with the class `beside-*`, which has to know how high it is. */
export const staysBeside: RefCallback<HTMLElement> = (it) => {
  if (!it) return;
  const watch = new ResizeObserver(() => it.style.setProperty('--own', `${it.offsetHeight}px`));
  watch.observe(it);
  return () => watch.disconnect();
};
