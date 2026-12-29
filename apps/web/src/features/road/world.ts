import { media } from '@/ui/media';
import type { Station } from './state';

/** The world of Switching: what is drawn in art/worlds, and what the app draws over it. */
const file = (name: string) => media(`/worlds/switching/${name}.webp`);
export const picture = { phone: file('phone'), computer: file('computer'), moon: file('moon'), around: [file('around-a'), file('around-b')] } as const;

/** A piece is drawn in a frame of these points, with the middle of its stand here. */
export const FRAME = { w: 176, h: 190, x: 88, y: 126 };
export const MOON = { w: 140, h: 160, x: 70, y: 122 };
/** The light on the track, only where the station does not stand before it. */
export const RINGS = {
  l: 'M50.8 95.9A50 32.14 0 1 0 121.8 93.7', r: 'M53.9 93.9A50 32.14 0 1 0 125.4 96.1',
  outer: 'M49.9 85.2A71 45.64 0 1 0 126.1 85.2', third: 'M57.2 142.7A50 32.14 0 0 0 119.5 142.4',
};

export type Look = 'pink' | 'cyan' | 'gold' | 'mint' | 'dim' | 'here' | 'off';
/** One that is understood has the colour of its place: they take turns on each side. */
export function lookOf({ state }: Station, side: 'l' | 'r', j: number): Look {
  if (state === 'here') return 'here';
  if (state === 'not-yet') return 'off';
  if (state !== 'understood') return 'dim';
  return side === 'l' ? (j % 2 ? 'gold' : 'pink') : j % 2 ? 'mint' : 'cyan';
}
export const pieceOf = (look: Look, side: 'l' | 'r') => file(`${look}-${side}`);
