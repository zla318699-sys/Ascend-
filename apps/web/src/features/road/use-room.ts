import { useLayoutEffect, useState, type RefObject } from 'react';
import type { Room, Size } from './way';

export type Measured = Pick<Room, 'width' | 'height' | 'title' | 'head' | 'foot' | 'names' | 'exam' | 'beside'> & {
  /** Letters are so large, or the page so narrow, that names cannot stand beside their stations: they stand under each other. */
  column: boolean;
  /** The window is so low that a card over it would leave nothing of the road. */
  low: boolean;
};
const ONE: Size = { w: 150, h: 39 };
/** In the width of a letter: under this a name and a station have no room beside each other. */
const NARROW = 19.9;
const LOW = 480;

function look(road: HTMLElement, count: number, wide: boolean): Measured {
  const all = road.getBoundingClientRect();
  const part = (name: string) => road.querySelector<HTMLElement>(`[data-measure='${name}']`);
  const size = (e: HTMLElement | null | undefined): Size => (e && e.offsetWidth > 0 ? { w: e.offsetWidth, h: e.offsetHeight } : ONE);
  const down = (e: HTMLElement | null) => (e ? Math.round(e.getBoundingClientRect().bottom - all.top) : 0);
  const width = road.clientWidth, height = window.innerHeight;
  const letter = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const aside = wide ? part('aside') : null;
  const beside = aside ? { width: aside.offsetWidth + 2.5 * letter, bottom: down(aside) } : undefined;
  const column = (width - (beside?.width ?? 0)) / letter < NARROW, low = !wide && height < LOW;
  const card = part('card');
  const names = [...road.querySelectorAll<HTMLElement>('.road-station [data-measure]')];
  return {
    width, height, column, low, ...(beside ? { beside } : {}),
    title: wide ? 0 : low ? down(part('card')) : down(part('title')) - 6, head: wide ? 0 : down(part(low ? 'card' : 'head')),
    foot: wide ? 0 : low || !card ? 78 : Math.round(height - card.getBoundingClientRect().top),
    names: Array.from({ length: count }, (_, i) => size(names[i])), exam: size(road.querySelector<HTMLElement>('.road-exam [data-measure]')),
  };
}

/**
 * What the road has to go around: the title, the card, and every name as it is written. It is looked at again after each
 * drawing, before anybody sees it, and whenever something changes its size: letters that arrive, a window that is turned.
 */
export function useRoom(road: RefObject<HTMLElement | null>, count: number, wide: boolean): Measured | null {
  const [room, setRoom] = useState<Measured | null>(null);
  useLayoutEffect(() => {
    const all = road.current;
    if (!all) return;
    const measure = () => { const now = look(all, count, wide); setRoom((old) => (JSON.stringify(old) === JSON.stringify(now) ? old : now)); };
    measure();
    const watch = new ResizeObserver(measure);
    for (const part of [all, ...all.querySelectorAll('[data-measure]')]) watch.observe(part);
    window.addEventListener('resize', measure);
    return () => { watch.disconnect(); window.removeEventListener('resize', measure); };
  });
  return room;
}
