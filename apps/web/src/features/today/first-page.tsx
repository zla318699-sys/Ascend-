import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLook } from '@/ade/theme';
import type { HomeProps } from './day';
import { HomeWaiting } from './home-waiting';
import type { HomeView } from './home-view';
import { Sunlit, SunlitWaiting } from './sunlit';

/*
 * The house style opens a book under the plant at the window. The other eight keep the tiles that make them what they are,
 * and whoever has one of them fetches the tiles as well: src/boot.js asks for the file before the app is here. It is kept
 * once it has come. A lazy part would be drawn first and shown a third of a second later, and the light would come on twice.
 */
let Tiles: typeof HomeView | undefined;
const waiting = new Set<() => void>();
const fetchTiles = () => import('./home-view').then((m) => { Tiles = m.HomeView; for (const tell of waiting) tell(); });
const listen = (tell: () => void) => { waiting.add(tell); return () => { waiting.delete(tell); }; };
// The style is known before the app is here, so they are ready with the first answer. If that fails, the page asks again and says so.
if (!['botanical', undefined].includes(document.documentElement.dataset.style)) fetchTiles().catch(() => undefined);

function useTiles(wanted: boolean): boolean {
  // They may come at any moment, also between drawing the page and looking after it.
  const here = useSyncExternalStore(listen, () => Tiles !== undefined);
  const [failed, setFailed] = useState<Error | null>(null);
  useEffect(() => { if (wanted && !here) fetchTiles().catch((e: Error) => setFailed(e)); }, [wanted, here]);
  // The page around it says what went wrong, and offers to try again.
  if (failed) throw failed;
  return here;
}

export function FirstPage({ framed, ...props }: HomeProps & { framed?: boolean }) {
  const { style } = useLook();
  const book = style === 'botanical';
  const here = useTiles(!book);
  if (book) return <Sunlit {...props} {...(framed ? { framed } : {})} />;
  return here && Tiles ? <Tiles {...props} /> : <HomeWaiting />;
}

/** The frame of the page while its first answer is on the way: the same shapes in the same places. */
export function FirstWaiting() {
  const { style } = useLook();
  const book = style === 'botanical';
  useTiles(!book);
  return book ? <SunlitWaiting /> : <HomeWaiting />;
}
