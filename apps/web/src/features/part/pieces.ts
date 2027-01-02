import { createContext, useContext } from 'react';
import { worldNamed, type WorldId } from '@/features/road/world';
import { media } from '@/ui/media';

/** What is drawn for a lesson: art/worlds/lesson.py. The strip over it and its two stations are those of the place that the subject has. */
const file = (name: string) => media(`/worlds/switching/${name}.webp`);
export const piece = { device: file('switch'), out: file('switch-out'), spark: file('spark'), notebook: file('notebook') } as const;
/** Which place the lesson that is open belongs to. */
export const Place = createContext<WorldId>('switching');
export function usePieces() {
  const { id, file: of } = worldNamed(useContext(Place));
  const night = id === 'switching';
  return { strip: of('strip'), before: of(night ? 'cyan-r' : 'done-r'), after: of(night ? 'gold-l' : 'done-l'), light: file(night ? 'light' : 'star') };
}
