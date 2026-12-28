import { useLayoutEffect, useState, type RefObject } from 'react';

/** How the page is composed: words above the plant on a phone, beside it on a wide page, and over two open pages where there is room for both. */
export type Shape = 'tall' | 'wide' | 'spread';
/** In rem, so that a page in letters of twice the size is composed for half the room. */
const shapeOf = (width: number): Shape => (width >= 54 ? 'spread' : width >= 40 ? 'wide' : 'tall');
const letters = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
/** Before the page is there to be measured: a window of 43.25rem leaves it 40 between its margins. src/boot.js asks for the photograph by the same rule. */
const guess = (window: number): Shape => (window < 43.25 ? 'tall' : shapeOf(Math.max(40, window - 4)));

/**
 * The shape for the room that a part of the page has, known before the first paint. It also tells the style sheet how far
 * the part lies from both edges of the window (`--at-left`, `--at-right`), because the photograph goes from edge to edge.
 * In a frame of its own the edges are the frame's, and the style sheet knows them.
 */
export function useShape(ref: RefObject<HTMLElement | null>, framed = false): Shape {
  const [shape, setShape] = useState(() => guess(window.innerWidth / letters()));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      if (el.offsetWidth === 0) return;
      setShape(shapeOf(el.offsetWidth / letters()));
      if (framed) return;
      const { left, right } = el.getBoundingClientRect();
      el.style.setProperty('--at-left', `${left}px`);
      el.style.setProperty('--at-right', `${document.documentElement.clientWidth - right}px`);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    // Where the page is as wide as it gets, only its distance from the edges changes. In the other language it changes sides,
    // and it is as wide as before: that happens after the page is here, when the account says another one than the device.
    addEventListener('resize', measure);
    const turned = new MutationObserver(measure);
    turned.observe(document.documentElement, { attributeFilter: ['dir', 'style'] });
    measure();
    return () => { watch.disconnect(); turned.disconnect(); removeEventListener('resize', measure); };
  }, [ref, framed]);
  return shape;
}
