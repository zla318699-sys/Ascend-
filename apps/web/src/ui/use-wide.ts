import { useSyncExternalStore } from 'react';

const query = '(min-width: 1024px)';
const watch = (changed: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', changed);
  return () => media.removeEventListener('change', changed);
};

/** True where the side navigation shows. A hidden modal would still block the page, so choose in code, not in CSS. */
export const useWide = () => useSyncExternalStore(watch, () => window.matchMedia(query).matches, () => false);
