import { createContext } from 'react';

/* What the holder of a simulation tells its player. By itself, so that holding one does not fetch the player. */

/** Puts a simulation back to how it opened. Given by whoever holds it: see scenes.tsx. */
export const Restart = createContext<(() => void) | null>(null);
/** The step that whoever came here was sent to, counted from 0. */
export const Begin = createContext(0);
