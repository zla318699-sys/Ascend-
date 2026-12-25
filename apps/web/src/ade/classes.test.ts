import { describe, expect, it } from 'vitest';

const files = import.meta.glob<string>('../**/*.tsx', { query: '?raw', import: 'default', eager: true });

describe('class names', () => {
  it('writes "narrower than" the way that makes a style', () => {
    // `max-@md:` looks right and makes nothing at all. It is `@max-md:`.
    const silent = Object.entries(files).flatMap(([path, text]) => [...text.matchAll(/\bmax-@[\w/]+:[\w-]+/g)].map((m) => `${path}: ${m[0]}`));
    expect(Object.keys(files).length).toBeGreaterThan(80);
    expect(silent).toEqual([]);
  });
});
