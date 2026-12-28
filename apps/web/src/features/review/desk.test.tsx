import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider } from '@/i18n';
import { Desk, stackFor } from './desk';
import type { QueueCard, Turned } from './turn';

/** A card as the queue holds it: its other side is empty, and only `/cards/{id}/turn` has it. */
const card: QueueCard = { id: '01a2ad3c-5f82-7ab7-87f3-9adbf5273daf', kind: 'concept', concept_id: 'k1', subject: 'Switching', subject_id: 's1', stage: 1, suspended: false, front: 'الهَب', back: '', hint: 'بيكرر', due_at: '2026-12-27T10:00:00Z', last_reviewed_at: null, lapses: 0, recall: 0.8, reviews: 0, sources: [], next_days: { again: 1, hard: 2, good: 4, easy: 7 } };
const BACK = 'جهاز بيبعت اللي يوصله لكل المنافذ.';
const AGAIN = 'زي واحد بينادي على الشارع كله.';
const asked: { path: string; sent: unknown }[] = [];
/** The server, at the one place where the page meets it. */
const server = (answer: Partial<Turned>) => vi.stubGlobal('fetch', vi.fn(async (path: string, init: RequestInit) => {
  asked.push({ path, sent: init.body ? JSON.parse(String(init.body)) : null });
  return new Response(JSON.stringify({ back: BACK, sources: [], again: '', check: null, ...answer }), { status: 200, headers: { 'Content-Type': 'application/json' } });
}));
const show = (onGrade = vi.fn()) => { render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LookProvider><I18nProvider><Desk card={card} left={11} onGrade={onGrade}><p>السؤال ٣ من ١٣</p></Desk></I18nProvider></LookProvider></MemoryRouter></QueryClientProvider>); return onGrade; };
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => { asked.length = 0; server({}); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('a card on its sheet', () => {
  it('holds no answer, asks for none, and takes no grade before the learner has tried', () => {
    const onGrade = show();
    expect(screen.getByRole('heading', { name: 'اشرح «الهَب» بكلامك' })).toBeInTheDocument();
    expect(screen.getByText('السؤال ٣ من ١٣')).toBeInTheDocument();
    expect(screen.getByText('أول مراجعة ليها')).toBeInTheDocument();
    expect(screen.queryByText(card.hint)).toBeNull();
    expect(screen.queryByRole('heading', { name: 'الإجابة' })).toBeNull();
    fireEvent.keyDown(window, { key: '3' });
    expect(onGrade).not.toHaveBeenCalled();
    expect(asked).toEqual([]);
  });
  it('is turned by whoever said it to themselves: the answer comes from the server then, and a key in either writing grades it', async () => {
    const onGrade = show();
    press('قلتها في سري، ورّيني');
    expect(await screen.findByText(BACK)).toBeInTheDocument();
    expect(asked).toEqual([{ path: `/api/v1/cards/${card.id}/turn`, sent: { how: 'said', text: '' } }]);
    expect(screen.getByRole('heading', { name: 'الإجابة' })).toHaveFocus();
    fireEvent.keyDown(window, { key: '٣' });
    expect(onGrade).toHaveBeenCalledWith(3, expect.any(Number));
  });
  it('holds what was written against the answer, and says what was right and what is missing', async () => {
    server({ check: { score: 0.5, suggested_grade: 2, matched: [{ id: '1', text: 'بيبعت لكل المنافذ' }], missing: [{ id: '2', text: 'من غير ما يقرا العنوان' }] } as unknown as Turned['check'] });
    show();
    fireEvent.change(screen.getByLabelText('اكتب اللي فاكره'), { target: { value: 'بيبعت لكله' } });
    press('قارن إجابتي');
    expect(await screen.findByText(BACK)).toBeInTheDocument();
    expect(asked[0]!.sent).toEqual({ how: 'wrote', text: 'بيبعت لكله' });
    expect(screen.getByText('بيبعت لكله')).toBeInTheDocument();
    expect(screen.getByText('بيبعت لكل المنافذ')).toBeInTheDocument();
    expect(screen.getByText('من غير ما يقرا العنوان')).toBeInTheDocument();
    expect(screen.getByText('اقتراحنا: صعبة')).toBeInTheDocument();
  });
  it('runs from the right while an Arabic answer that opens with an English word is written', () => {
    show();
    const field = screen.getByLabelText('اكتب اللي فاكره');
    expect(field).not.toHaveAttribute('dir');
    fireEvent.change(field, { target: { value: 'Hub بيبعت الإطار لكل المنافذ' } });
    expect(field).toHaveAttribute('dir', 'rtl');
  });
  it('does not call an answer forgotten because it was said in other words', async () => {
    server({ check: { score: 0, suggested_grade: 1, matched: [], missing: [{ id: '1', text: 'يكرر الإشارة على كل المنافذ' }] } as unknown as Turned['check'] });
    const onGrade = show();
    fireEvent.change(screen.getByLabelText('اكتب اللي فاكره'), { target: { value: 'بينادي على الكل' } });
    press('قارن إجابتي');
    expect(await screen.findByText(BACK)).toBeInTheDocument();
    // Words were compared and none was found. That is no ground for a grade, nor for calling the whole answer missing, and the page says so.
    expect(screen.queryByText('يكرر الإشارة على كل المنافذ')).toBeNull();
    expect(screen.queryByText(/اقتراحنا/)).toBeNull();
    expect(screen.getByText('المقارنة بالكلمات بس، فاحكم إنت.')).toBeInTheDocument();
    press(/^عارفها/);
    expect(onGrade).toHaveBeenCalledWith(3, expect.any(Number));
  });
  it('has one way on for whoever forgot: the idea in other words, and the card again tomorrow', async () => {
    server({ again: AGAIN });
    const onGrade = show();
    press('مش فاكر');
    expect(await screen.findByText(BACK)).toBeInTheDocument();
    expect(screen.getByText(AGAIN)).toBeInTheDocument();
    expect(asked[0]!.sent).toEqual({ how: 'forgot', text: '' });
    expect(screen.queryByRole('button', { name: /^(نسيتها|صعبة|عارفها|سهلة)/ })).toBeNull();
    fireEvent.keyDown(window, { key: '4' });
    expect(onGrade).not.toHaveBeenCalled();
    press('تمام، رجّعهالي بكرة');
    expect(onGrade).toHaveBeenCalledWith(1, expect.any(Number));
  });
  it('stays with its question when the answer cannot be fetched', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ code: 'server', title: 'x', status: 500 }), { status: 500 })));
    show();
    press('مش فاكر');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'الإجابة' })).toBeNull();
    expect(screen.getByRole('button', { name: 'مش فاكر' })).toBeEnabled();
  });
  it('the stack is as thick as what waits', () => expect([1, 2, 3, 5, 7, 60].map(stackFor)).toEqual([1, 2, 2, 4, 7, 7]));
});
