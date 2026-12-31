import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider, loadLocale } from '@/i18n';
import { AccountPage } from './account';
import { DataPage } from './data';

/** A learner who came in with a code has no email and no password, and is never asked for either. */
const me = (email: string | null) => ({ user: { id: 'u', display_name: '', email, onboarded: true, preferences: { locale: 'ar', digits: 'arab' } }, organization: { id: 'o', name: '', kind: 'personal', role: 'owner' }, memberships: [{ id: 'o', name: '', kind: 'personal', role: 'owner' }], permissions: ['learn'], role: 'owner', csrf_token: 't' });
function open(page: ReactElement, email: string | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['me'], me(email));
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><MemoryRouter>{page}</MemoryRouter></I18nProvider></LookProvider></QueryClientProvider>);
}
beforeEach(async () => {
  await loadLocale('ar');
  vi.stubGlobal('fetch', vi.fn(async (path: string) => new Response(JSON.stringify(path.includes('/sessions') ? [] : path.includes('/me/export') ? { status: 'none' } : {}), { status: 200, headers: { 'Content-Type': 'application/json' } })));
});
afterEach(() => vi.unstubAllGlobals());

describe('the settings of a learner who came in with a code', () => {
  it('has no password to change and none to recover', () => {
    open(<AccountPage />, null);
    expect(screen.queryByLabelText(/كلمة السر/)).toBeNull();
    expect(screen.getByRole('textbox', { name: /اسمك/ })).toBeVisible();
  });
  it('says before signing out that the code will be needed', () => {
    open(<AccountPage />, null);
    expect(screen.getByText(/هتحتاج الكود بتاعك/)).toBeVisible();
  });
  it('still has them for everybody else', () => {
    open(<AccountPage />, 'a@example.com');
    expect(screen.getAllByLabelText(/كلمة السر/).length).toBeGreaterThan(1);
  });
  it('asks for the code where others type a password', async () => {
    open(<DataPage />, null);
    expect(await screen.findByRole('textbox', { name: 'الكود اللي بتدخل بيه' })).toBeVisible();
    expect(screen.queryByLabelText(/كلمة السر/)).toBeNull();
  });
});
