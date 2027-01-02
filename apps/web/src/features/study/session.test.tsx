import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { I18nProvider } from '@/i18n';
import { SessionPage } from './session';

/* The page of a lesson, where it meets the calm page of a part (features/part): which of the two is shown, and what it goes on with. */
type Session = Schemas['SessionOut'];
const me = { user: { id: 'u', display_name: 'زين', email: '', onboarded: true, preferences: { ladder: [1, 4, 7], locale: 'ar', digits: 'arab', explain: 'simple', visual_first: false } }, organization: { id: 'o', name: '', kind: 'personal' }, memberships: [], permissions: ['learn'], csrf_token: '' };
const session = (more: Partial<Session>) => ({
  id: 's', lesson_id: 'l', subject_id: 'sw', lesson_title: 'منع الحلقات: STP', origin: 'starter', status: 'active', version: 1, step: 'explain', outcome: null, part: 0,
  track: [{ title: 'Root Bridge', result: '' }, { title: 'أدوار المنافذ في STP', result: '' }], can_park: false, drawn: true, trial: null, scene: null, explain: null, question: null, feedback: null, mistake: null, growth: null, repair: null, link: null, summary: null, ...more,
}) as Session;
const EXPLAIN = { segment_id: 'g', title: 'Root Bridge', text: 'كل شجرة ليها جذر.', example: '', mnemonic: '', visual: null, sources: [], method: 'authored', contrasts: [] } as Session['explain'];
const TRIAL = { scene: 'root', ask: 'مين هيبقى الجذر في الشبكة التانية؟', about: '', hint: '', options: [], shown: '', example: [], best: '', tag: 'الجذر', devices: [], wrong: [], left: 2 } as Session['trial'];

const sent: Record<string, unknown>[] = [];
function open(first: Session, next: Session) {
  vi.stubGlobal('fetch', vi.fn(async (_: string, init?: RequestInit) => {
    if (init?.method === 'POST') sent.push(JSON.parse(String(init.body)) as Record<string, unknown>);
    return new Response(JSON.stringify(sent.length > 0 ? next : first), { headers: { 'Content-Type': 'application/json' } });
  }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['me'], me);
  const router = createMemoryRouter([{ path: 'study/session/:sessionId', element: <SessionPage /> }, { path: '*', element: <p>somewhere else</p> }], { initialEntries: ['/study/session/s'] });
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><RouterProvider router={router} /></I18nProvider></LookProvider></QueryClientProvider>);
}

beforeEach(() => {
  sent.length = 0;
  localStorage.clear();
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  window.scrollTo = () => undefined;
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('a lesson that stands at a guess, on a device with the lock closed', () => {
  it('goes on to the explanation by itself, once', async () => {
    open(session({ step: 'try', trial: TRIAL }), session({ version: 2, explain: EXPLAIN }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Root Bridge' })).toBeInTheDocument();
    await waitFor(() => expect(sent.map((x) => [x.kind, x.version])).toEqual([['skip', 1]]));
    expect(screen.queryByText(TRIAL!.ask)).toBeNull();
  });
});
