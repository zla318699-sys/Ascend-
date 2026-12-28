import '@testing-library/jest-dom/vitest';

if (!('matchMedia' in window)) {
  Object.defineProperty(window, 'matchMedia', {
    value: (query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }),
  });
}
// React looks for it before it listens for a movement that begins, and jsdom has none.
if (!('AnimationEvent' in window)) Object.defineProperty(window, 'AnimationEvent', { value: class AnimationEvent extends Event {} });
