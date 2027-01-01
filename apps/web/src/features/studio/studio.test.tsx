import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider, loadLocale } from '@/i18n';
import { Player } from './player';
import { Studio } from './studio';

const TERM = ['kab', 'linux', 'advanced-databases', 'wan', 'applied-labs', 'office-apps'];
const me = { user: { id: 'u', display_name: 'زين', email: '', onboarded: true, preferences: { ladder: [1, 4, 7], locale: 'ar', digits: 'arab' } }, organization: { id: 'o', name: '', kind: 'personal' }, memberships: [{ id: 'o', name: '', kind: 'personal' }], permissions: ['learn', 'library.read', 'library.manage'], csrf_token: 't' };
function client() {
  const made = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  made.setQueryData(['me'], me);
  return made;
}
const inside = (children: React.ReactNode) => <QueryClientProvider client={client()}><LookProvider><I18nProvider>{children}</I18nProvider></LookProvider></QueryClientProvider>;
function open(path: string, slugs: string[] | null) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const body = /\/starters$/.test(url) ? slugs?.map((slug) => ({ slug, title: slug, description: '', lessons: 1, concepts: 1, subject_id: null })) : null;
    return new Response(JSON.stringify(body ?? { code: 'server', message: '' }), { status: body ? 200 : 503, headers: { 'Content-Type': 'application/json' } });
  }));
  render(inside(<RouterProvider router={createMemoryRouter([{ path: '/studio/:simId?', element: <Studio /> }], { initialEntries: [path] })} />));
}
const shelves = () => screen.getAllByRole('heading', { level: 2, hidden: true }).map((h) => h.textContent);
const choices = () => [...screen.getByLabelText<HTMLSelectElement>('المادة').options].map((o) => o.textContent);

beforeEach(async () => { await loadLocale('ar'); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => vi.unstubAllGlobals());

describe('the page of the labs', () => {
  it('shows the six subjects of the term, and nothing of an older one', async () => {
    open('/studio', TERM);
    await screen.findByLabelText('المادة');
    await waitFor(() => expect(shelves()).toContain('الورشة بتقف فين؟'));
    expect(choices()).toEqual(['كل المواد', 'كاب KAB', 'نظم تشغيل Linux', 'قواعد بيانات متقدمة', 'شبكات متسعة WAN', 'معامل تطبيقية', 'تطبيقات مكتبية وإنترنت']);
    expect(shelves().join()).not.toMatch(/Switching|Visual Basic|Windows|المعالجات/);
  });
  it('keeps the labs of an older subject for whoever studies it', async () => {
    open('/studio', [...TERM, 'switching']);
    await waitFor(() => expect(choices()).toContain('Switching'));
    expect(choices()).not.toContain('Windows');
  });
  it('shows the term when the list of subjects does not come', async () => {
    open('/studio', null);
    await waitFor(() => expect(choices()).toHaveLength(7));
  });
  it('offers no list of other labs where a subject has only one', async () => {
    open('/studio/workshop', TERM);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('الورشة بتقف فين؟');
    expect(screen.queryByText('محاكاة تانية من نفس المادة')).toBeNull();
  });
});

describe('a guess before a step', () => {
  /** What is pressed inside the drawing changes the question as well. */
  function Coin() {
    const [up, setUp] = useState(true);
    const [step, setStep] = useState(0);
    return <Player title="عملة" total={2} step={step} onStep={setStep} caption={() => 'عملة'} view={() => <button type="button" onClick={() => setUp(!up)}>اقلبها</button>} guess={(i) => (i === 0 ? { ask: 'أنهي وش؟', options: ['ملك', 'كتابة'], right: up ? 0 : 1 } : null)} />;
  }
  it('is asked again when something in the drawing has changed its answer', () => {
    render(inside(<Coin />));
    fireEvent.click(screen.getByRole('button', { name: 'توقّع الأول' }));
    fireEvent.click(screen.getByRole('button', { name: 'ملك' }));
    expect(screen.getByRole('status')).toHaveTextContent('توقّعك صح.');
    fireEvent.click(screen.getByRole('button', { name: 'اقلبها' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('button', { name: 'ملك' })).toBeEnabled();
  });
});
