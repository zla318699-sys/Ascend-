import { useEffect, type RefObject } from 'react';

/** The system's own bar takes the colour that a page has at its top, and gives it back when the page is left. `again` asks for it once more. */
export function useSystemBar(page: RefObject<HTMLElement | null> | (() => HTMLElement | null), name: string, again?: unknown) {
  useEffect(() => {
    const bar = document.querySelector('meta[name="theme-color"]');
    const was = bar?.getAttribute('content');
    const top = typeof page === 'function' ? page() : page.current;
    if (!bar || !was || !top) return;
    bar.setAttribute('content', getComputedStyle(top).getPropertyValue(name).trim() || was);
    return () => bar.setAttribute('content', was);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it is the same page for as long as `again` is the same
  }, [again, name]);
}
