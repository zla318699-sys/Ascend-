import { describe, expect, it } from 'vitest';
import { shelfKey } from './space';

const org = (id: string, kind: 'personal' | 'institute' = 'institute') => ({ id, kind, name: id, role: 'student' as const });
const me = (here: string, ...memberships: ReturnType<typeof org>[]) => ({ user: { id: 'zain' }, organization: memberships.find((o) => o.id === here)!, memberships }) as unknown as Parameters<typeof shelfKey>[0];

describe('the shelf of a space', () => {
  it('leaves the shelf that a person already has with their own space', () => {
    expect(shelfKey(me('home', org('home', 'personal')))).toBe('zain');
    expect(shelfKey(me('home', org('school'), org('home', 'personal')))).toBe('zain');
  });
  it('gives every other space a shelf of its own', () => {
    expect(shelfKey(me('school', org('home', 'personal'), org('school')))).toBe('zain.school');
    expect(shelfKey(me('second', org('home', 'personal'), org('school'), org('second')))).toBe('zain.second');
  });
  it('knows a teacher whose first space is not a personal one', () => {
    expect(shelfKey(me('own', org('own'), org('school')))).toBe('zain');
    expect(shelfKey(me('school', org('own'), org('school')))).toBe('zain.school');
  });
});
