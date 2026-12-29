import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider } from '@/i18n';
import { TextArea, TextField } from './field';

const way = (field: ReactNode) => { const { unmount } = render(<LookProvider><I18nProvider>{field}</I18nProvider></LookProvider>); const dir = screen.getByLabelText('إجابتك').getAttribute('dir'); unmount(); return dir; };
const written = (value: string) => [way(<TextArea label="إجابتك" value={value} onChange={() => undefined} />), way(<TextField label="إجابتك" dir="auto" value={value} onChange={() => undefined} />)];

describe('a field runs the way of what is written in it', () => {
  it('an Arabic sentence that opens with an English word runs from the right', () => {
    expect(written('STP بيمنع الـ loops')).toEqual(['rtl', 'rtl']);
    expect(written('Hub بيبعت الإطار لكل المنافذ')).toEqual(['rtl', 'rtl']);
  });
  it('English runs from the left, and an empty field follows the page', () => {
    expect(written('SELECT name FROM students')).toEqual(['ltr', 'ltr']);
    expect(written('')).toEqual([null, null]);
  });
  it('a field that has a way of its own keeps it', () => {
    expect(way(<TextField label="إجابتك" dir="ltr" value="زين@example.com" onChange={() => undefined} />)).toBe('ltr');
  });
});
