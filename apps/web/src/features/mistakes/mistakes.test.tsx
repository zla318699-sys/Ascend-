import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider } from '@/i18n';
import { Mistakes } from './mistakes';

/* The notebook, opened by somebody who comes from one mistake: that idea is the one that is open and in the window. */
const idea = (id: string, title: string) => ({ asked: 0, cause: 'missing', concept: { id, title }, confidence: 2, last_at: '2026-12-30T10:00:00Z', state: 'open', subject: { id: 'sw', title: 'Switching' }, times: 1, why: { kind: 'half_known', concept: null } });
const items = [idea('a', 'عاصفة البث'), idea('b', 'Root Bridge')];
const seen: string[] = [];

beforeEach(() => {
  seen.length = 0;
  Element.prototype.scrollIntoView = function (this: Element) { seen.push(this.textContent ?? ''); };
  vi.stubGlobal('fetch', vi.fn(async (path: string) => new Response(JSON.stringify(
    /\/mistakes\/\w+/.test(path) ? { ...items[1], history: [], sides: [], others: 2, locked: false, question: null, feedback: null, repair: null }
      : path.includes('/mistakes') ? { open: 2, healing: 0, fixed: 0, causes: [], items, locked: false } : [],
  ), { status: 200, headers: { 'Content-Type': 'application/json' } })));
});
afterEach(() => { vi.unstubAllGlobals(); });

async function open(at: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: '/mistakes', element: <Mistakes /> }], { initialEntries: [at] });
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><RouterProvider router={router} /></I18nProvider></LookProvider></QueryClientProvider>);
  await screen.findByRole('list', { name: 'الأفكار' });
  return router;
}
const row = (name: RegExp) => screen.getByRole('button', { name });

describe('the notebook of mistakes', () => {
  it('opens at the idea that somebody comes from, brings it into the window and goes on from there with the keyboard', async () => {
    await open('/mistakes?subject=sw&idea=b');
    expect(row(/Root Bridge/)).toHaveAttribute('aria-expanded', 'true');
    expect(row(/عاصفة البث/)).toHaveAttribute('aria-expanded', 'false');
    expect(row(/Root Bridge/)).toHaveFocus();
    expect(seen.filter((x) => x.includes('Root Bridge'))).toHaveLength(1);
  });
  it('opens closed for whoever comes by itself, and for an idea that is not in it', async () => {
    await open('/mistakes?idea=gone');
    for (const button of [row(/Root Bridge/), row(/عاصفة البث/)]) expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(seen).toEqual([]);
  });
  it('does not come back to that idea when another one is opened', async () => {
    const router = await open('/mistakes?subject=sw&idea=b');
    fireEvent.click(row(/عاصفة البث/));
    expect(row(/عاصفة البث/)).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: /^مفتوحة/ }));
    expect(router.state.location.search).not.toContain('idea');
    expect(seen).toHaveLength(1);
  });
});
