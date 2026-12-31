import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider, loadLocale } from '@/i18n';
import { Door } from './door';

const ME = { user: { id: 'u', display_name: '', email: null, onboarded: true, preferences: { locale: 'ar', digits: 'arab' } }, organization: { id: 'o', name: '', kind: 'personal', role: 'owner' }, memberships: [], permissions: ['learn'], role: 'owner', csrf_token: 't' };
type Answer = { status: number; body: unknown };
const say = (body: unknown, status = 200): Answer => ({ status, body });
const waiting = say({ status: 'waiting', asked_at: '2026-12-31T19:20:00Z', me: null });
let sent: { path: string; body: unknown }[] = [];
let answers: Record<string, Answer[]> = {};

async function open(of: Record<string, Answer[]>, state?: object) {
  answers = of;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['me'], null);
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><RouterProvider router={createMemoryRouter([{ path: '/code', element: <Door /> }, { path: '*', element: <p>somewhere else</p> }], { initialEntries: [{ pathname: '/code', state }] })} /></I18nProvider></LookProvider></QueryClientProvider>);
  await screen.findByRole('heading', { level: 1 });
  return client;
}
const box = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'اكتب الكود اللي وصلك' });
const type = (value: string) => fireEvent.change(box(), { target: { value } });

beforeEach(async () => {
  await loadLocale('ar');
  sent = [];
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
    const at = path.replace('/api/v1', '');
    sent.push({ path: at, body: init?.body ? JSON.parse(String(init.body)) : null });
    const queue = answers[at] ?? [];
    const { status, body } = (queue.length > 1 ? queue.shift() : queue[0]) ?? say({ code: 'server' }, 503);
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('the door of a learner', () => {
  it('takes a code as people type it, and shows it in three groups', async () => {
    await open({});
    expect(screen.getByRole('button', { name: 'ادخل' })).toBeDisabled();
    type('k7qm 3wx');
    expect(box().value).toBe('K7QM3WX');
    expect([...document.querySelectorAll('.door-group')].map((g) => g.textContent)).toEqual(['K7QM', '3WX_', '____']);
    expect(screen.getByRole('button', { name: 'ادخل' })).toBeDisabled();
    type('k7qm-3wxp-9trd');
    expect(screen.getByRole('button', { name: 'ادخل' })).toBeEnabled();
  });

  it('asks for nothing else, and lets the learner in', async () => {
    const client = await open({ '/auth/code': [say({ status: 'in', asked_at: null, me: ME })] });
    type('K7QM3WXP9TRD');
    fireEvent.click(screen.getByRole('button', { name: 'ادخل' }));
    await waitFor(() => expect(client.getQueryData(['me'])).toMatchObject({ user: { id: 'u' } }));
    expect(screen.queryByLabelText(/إيميل|كلمة السر/)).toBeNull();
    expect(sent.find((s) => s.path === '/auth/code')?.body).toMatchObject({ code: 'K7QM3WXP9TRD' });
  });

  it('says that a code opens nothing, and keeps what was typed', async () => {
    await open({ '/auth/code': [say({ code: 'invalid_code', message: '' }, 401)] });
    type('K7QM3WXP9TRD');
    fireEvent.click(screen.getByRole('button', { name: 'ادخل' }));
    expect(await screen.findByText(/الكود ده مش بيفتح/)).toBeVisible();
    expect(box().value).toBe('K7QM3WXP9TRD');
  });

  it('waits on another phone, and opens by itself once it is allowed', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const client = await open({ '/auth/code': [waiting], '/auth/phone': [waiting, waiting, say({ status: 'in', asked_at: null, me: ME })] });
    type('K7QM3WXP9TRD');
    fireEvent.click(screen.getByRole('button', { name: 'ادخل' }));
    expect(await screen.findByRole('heading', { name: 'الموبايل ده جديد' })).toBeVisible();
    expect(screen.getByText(/لسه مستني الموافقة/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'شوف الرد' }));
    await waitFor(() => expect(sent.filter((s) => s.path === '/auth/phone').length).toBeGreaterThan(0));
    await vi.advanceTimersByTimeAsync(40_000);
    await waitFor(() => expect(client.getQueryData(['me'])).toMatchObject({ user: { id: 'u' } }));
  });

  it('still waits after the app was closed and opened again', async () => {
    localStorage.setItem('ascend.asked', '1');
    await open({ '/auth/phone': [waiting] });
    expect(await screen.findByRole('heading', { name: 'الموبايل ده جديد' })).toBeVisible();
  });

  it('says when the phone was not allowed, and lets another code be typed', async () => {
    localStorage.setItem('ascend.asked', '1');
    await open({ '/auth/phone': [say({ status: 'refused', asked_at: null, me: null })] });
    expect(await screen.findByRole('heading', { name: 'الموبايل ده ما اتسمحلوش' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'اكتب كود' }));
    expect(box()).toBeVisible();
    expect(localStorage.getItem('ascend.asked')).toBeNull();
  });

  it('comes back to the code when nobody knows of a request', async () => {
    localStorage.setItem('ascend.asked', '1');
    await open({ '/auth/phone': [say({ code: 'signed_out' }, 401)] });
    await waitFor(() => expect(box()).toBeVisible());
  });

  it('says to whoever was signed out what most likely happened', async () => {
    await open({}, { expired: true });
    expect(screen.getByText(/لو اتفتحلك موبايل جديد/)).toBeVisible();
  });

  it('tells whoever has no code where one comes from, and shows a teacher the other way in', async () => {
    await open({});
    fireEvent.click(screen.getByRole('button', { name: 'مش معاك كود؟' }));
    expect(screen.getByRole('link', { name: /بالإيميل/ })).toHaveAttribute('href', '/signin');
  });
});
