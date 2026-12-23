import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useLook } from '@/ade/theme';
import { MOTION } from '@/ade/tokens';

/**
 * When rows change places, each slides from where it was, so the eye can follow the one that moved.
 * Every row carries `data-row`; `order` changes when the rows do.
 */
export function useSlide<T extends HTMLElement>(order: string): RefObject<T | null> {
  const list = useRef<T>(null);
  const before = useRef(new Map<string, number>());
  const { still } = useLook();
  useLayoutEffect(() => {
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    for (const row of rows) {
      const from = before.current.get(row.dataset.row ?? '');
      if (still || from === undefined || from === row.offsetTop || !row.animate) continue;
      row.animate([{ transform: `translateY(${from - row.offsetTop}px)` }, { transform: 'none' }], { duration: MOTION.ui.gentle, easing: `cubic-bezier(${MOTION.ease.move.join()})` });
    }
    before.current = new Map(rows.map((row) => [row.dataset.row ?? '', row.offsetTop]));
  }, [order, still]);
  return list;
}
