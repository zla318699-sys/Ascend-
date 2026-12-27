import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { I18nProvider } from '@/i18n';
import { Desk, stackFor } from './desk';

const card: Schemas['QueueCard'] = { id: 'c1', kind: 'concept', concept_id: 'k1', subject: 'Switching', subject_id: 's1', stage: 'new', suspended: false, front: 'الهَب', back: 'جهاز بيبعت اللي يوصله لكل المنافذ.', hint: 'بيكرر', due_at: '2026-12-27T10:00:00Z', lapses: 0, recall: 0.8, reviews: 0, sources: [], next_days: { again: 1, hard: 2, good: 4, easy: 7 } };
const show = (onGrade = vi.fn()) => { render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LookProvider><I18nProvider><Desk card={card} done={2} left={11} onGrade={onGrade} /></I18nProvider></LookProvider></MemoryRouter></QueryClientProvider>); return onGrade; };

describe('a card on its sheet', () => {
  it('holds no answer, and takes no grade, before the learner has tried', () => {
    const onGrade = show();
    expect(screen.getByRole('heading', { name: 'اشرح «الهَب» بكلامك' })).toBeInTheDocument();
    expect(screen.getByText(/^٣ من ١٣/)).toBeInTheDocument();
    expect(screen.queryByText(card.back)).toBeNull();
    expect(screen.queryByText(card.hint)).toBeNull();
    fireEvent.keyDown(window, { key: '3' });
    expect(onGrade).not.toHaveBeenCalled();
  });
  it('is turned by whoever said it to themselves, and graded with a key in either writing', () => {
    const onGrade = show();
    fireEvent.click(screen.getByRole('button', { name: 'قلتها في سري، ورّيني' }));
    expect(screen.getByText(card.back)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: '٣' });
    expect(onGrade).toHaveBeenCalledWith(3, expect.any(Number));
  });
  it('suggests "again" to whoever did not remember, and leaves the choice to them', () => {
    const onGrade = show();
    fireEvent.click(screen.getByRole('button', { name: 'مش فاكر' }));
    expect(screen.getByText('اقتراحنا: نسيتها')).toBeInTheDocument();
    expect(onGrade).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^نسيتها/ }));
    expect(onGrade).toHaveBeenCalledWith(1, expect.any(Number));
  });
  it('the stack is as thick as what waits', () => expect([1, 2, 3, 5, 7, 60].map(stackFor)).toEqual([1, 2, 2, 4, 7, 7]));
});
