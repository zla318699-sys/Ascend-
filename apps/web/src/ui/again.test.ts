import { describe, expect, it } from 'vitest';

const files = import.meta.glob<string>('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true });
/** What a page asked for: by useQuery itself, or by one of the shared questions of api/queries.ts. */
const ASKED = /const (\w+) = (?:useQuery|useSubjects|useLessons|usePlant|useReviews)\b/g;

describe('a page that could not get something', () => {
  it('offers to ask for it again', () => {
    const without: string[] = [];
    for (const [file, text] of Object.entries(files)) {
      for (const [, name] of text.matchAll(ASKED)) if (text.includes(`<ErrorState error={${name}.error} />`)) without.push(`${file}: ${name}`);
    }
    expect(Object.keys(files).length).toBeGreaterThan(100);
    expect(without).toEqual([]);
  });
});
