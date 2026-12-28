import { describe, expect, it } from 'vitest';

const files = import.meta.glob<string>('../**/*.tsx', { query: '?raw', import: 'default', eager: true });

describe('class names', () => {
  it('writes "narrower than" the way that makes a style', () => {
    // `max-@md:` looks right and makes nothing at all. It is `@max-md:`.
    const silent = Object.entries(files).flatMap(([path, text]) => [...text.matchAll(/\bmax-@[\w/]+:[\w-]+/g)].map((m) => `${path}: ${m[0]}`));
    expect(Object.keys(files).length).toBeGreaterThan(80);
    expect(silent).toEqual([]);
  });

  it('has a colour for quiet words, and never makes them see-through', () => {
    // Half see-through is pale in one room and gone in another. ADE's quiet colours are measured in all of them.
    // What is left has no words in it, or stands there only until its successor comes.
    const without = ['features/lab/styles.tsx', 'features/mistakes/mistakes.tsx', 'features/insights/insights.tsx'];
    const pale = Object.entries(files).filter(([path]) => !without.some((f) => path.endsWith(f))).flatMap(([path, text]) => [...text.matchAll(/(?<![\w:-])opacity-(\d+)/g)].filter((m) => !['0', '100'].includes(m[1]!)).map((m) => `${path}: ${m[0]}`));
    expect(pale).toEqual([]);
  });
});
