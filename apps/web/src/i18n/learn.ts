import { ar } from './ar';
import type { Tree } from './core';

/**
 * Puts the Arabic words that a file brings with it into the one list. In a build src/i18n/ar.ts is empty, and each file
 * calls this with the words that it says itself: a page fetches its own words with its own code, and nobody else's.
 * While developing and in tests the list is whole from the start, and nothing calls this.
 */
export function learn(words: Tree, list: Tree = ar as unknown as Tree): void {
  for (const [key, value] of Object.entries(words)) {
    const known = list[key];
    if (typeof value === 'object' && typeof known === 'object') learn(value as Tree, known as Tree);
    else list[key] = typeof value === 'object' ? { ...value } as Tree : value;
  }
}
