import { describe, expect, it } from 'vitest';

/** The made-up learner stands in the Style Lab, where the page says what it is, and in one preview that says so as well. */
const MAY = ['./lab.tsx', '../settings/surfaces.tsx'];

describe('the made-up learner', () => {
  it('is nowhere near anyone’s own pages', () => {
    const files: Record<string, string> = import.meta.glob('../../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
    const users = Object.entries(files).filter(([name, source]) => !/\.test\.tsx?$/.test(name) && /from '(@\/features\/lab|\.)\/sample'/.test(source)).map(([name]) => name);
    expect(Object.keys(files).length).toBeGreaterThan(200);
    expect(users.sort()).toEqual([...MAY].sort());
  });
});
