import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { I18nProvider, loadLocale } from '@/i18n';
import { NewStudent } from './new-student';
import { Students } from './students';

type Student = Schemas['LearnerOut'];
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const one = (id: string, name: string, state: Student['state'], more: Partial<Student> = {}): Student => ({ id, name, state, phone: null, last_seen_at: null, closes_at: null, stopped_at: null, asking: null, ...more });
const ALL = [
  one('k', 'كريم', 'in', { phone: 'Redmi Note 13', last_seen_at: ago(0) }),
  one('s', 'سلمى', 'waiting', { phone: 'Samsung A15', last_seen_at: ago(1), asking: { id: 'p', phone: 'OPPO A58', asked_at: ago(0), same_phone: false } }),
  one('o', 'عمر', 'new', { closes_at: ago(-5) }),
  one('z', 'زياد', 'stopped', { stopped_at: ago(9) }),
];
const page = (students = ALL): Schemas['LearnersOut'] => ({ count: 23, limit: 50, students });
let sent: string[] = [];
let answer: (path: string, method: string) => [unknown, number?];

async function open(at = '/students') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><RouterProvider router={createMemoryRouter([{ path: '/students', element: <Students /> }, { path: '/students/new', element: <NewStudent /> }], { initialEntries: [at] })} /></I18nProvider></LookProvider></QueryClientProvider>);
}

beforeEach(async () => {
  await loadLocale('ar');
  sent = [];
  answer = () => [page()];
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); };
  vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
    const at = path.replace('/api/v1', ''), method = init?.method ?? 'GET';
    if (method !== 'GET') sent.push(`${method} ${at} ${String(init?.body ?? '').replace('{}', '')}`.trim());
    const [body, status = 200] = answer(at, method);
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe('the page of learners', () => {
  it('says how many there are, and where each one stands, in words', async () => {
    await open();
    expect(await screen.findByText('٢٣ طالب من ٥٠')).toBeVisible();
    const rows = within(screen.getByRole('region', { name: 'كل الطلبة' })).getAllByRole('button').map((b) => b.textContent);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toContain('شغال');
    expect(rows[1]).toContain('مستني موافقتك');
    expect(rows[2]).toMatch(/بعد ٥ أيام.*لسه ما اتفتحش/);
    expect(rows[3]).toContain('موقوف');
  });

  it('puts whoever waits first, with both phones, and lets them in with one press', async () => {
    await open();
    const card = await screen.findByRole('region', { name: 'مستني موافقتك' });
    expect(card).toHaveTextContent('OPPO A58');
    expect(card).toHaveTextContent('Samsung A15');
    answer = () => [page(ALL.map((s) => (s.id === 's' ? { ...s, state: 'in', asking: null } : s)))];
    fireEvent.click(within(card).getByRole('button', { name: /اسمح/ }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'مستني موافقتك' })).toBeNull());
    expect(sent).toEqual(['POST /phones/p/allow']);
  });

  it('refuses with the other', async () => {
    await open();
    fireEvent.click(await screen.findByRole('button', { name: /ارفض/ }));
    await waitFor(() => expect(sent).toEqual(['POST /phones/p/refuse']));
  });

  it('says when it is most likely the same phone with the app put back', async () => {
    answer = () => [page([{ ...ALL[1]!, asking: { ...ALL[1]!.asking!, phone: 'Samsung A15', same_phone: true } }])];
    await open();
    expect(await screen.findByText(/غالبًا نفس الموبايل/)).toBeVisible();
  });

  it('stops a code only after a question', async () => {
    await open();
    fireEvent.click(await screen.findByRole('button', { name: /كريم/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'وقّف الكود' }));
    expect(sent).toEqual([]);
    fireEvent.click(await screen.findByRole('button', { name: 'أيوه، وقّفه' }));
    await waitFor(() => expect(sent).toEqual(['POST /students/k/stop']));
  });

  it('is an invitation while there is nobody', async () => {
    answer = () => [{ ...page([]), count: 0 }];
    await open();
    expect(await screen.findByText('لسه مفيش طلبة')).toBeVisible();
    expect(screen.getByRole('link', { name: 'اعمل كود لطالب جديد' })).toHaveAttribute('href', '/students/new');
  });

  it('does not offer a code when there is no room', async () => {
    answer = () => [{ ...page(), count: 50 }];
    await open();
    expect(await screen.findByText(/العدد كمل/)).toBeVisible();
    expect(screen.queryByRole('link', { name: 'اعمل كود لطالب جديد' })).toBeNull();
  });
});

describe('a new code', () => {
  const NEW = { id: 'n', name: 'نور', code: 'K7QM-3WXP-9TRD', closes_at: ago(-7) };
  it('needs a name, shows the code once, and says so', async () => {
    answer = () => [NEW, 201];
    await open('/students/new');
    const make = await screen.findByRole('button', { name: 'اعمل الكود' });
    expect(make).toBeDisabled();
    fireEvent.change(screen.getByRole('textbox', { name: 'اسم الطالب' }), { target: { value: ' نور ' } });
    fireEvent.click(make);
    expect(await screen.findByText('هيظهر المرة دي بس، فابعته دلوقتي.')).toBeVisible();
    expect(screen.getByLabelText('كود نور')).toHaveTextContent('K7QM3WXP9TRD');
    expect(sent).toEqual(['POST /students {"name":"نور"}']);
  });

  it('copies it, and hands it to the phone to send', async () => {
    const written: string[] = [], shared: ShareData[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { written.push(t); } } });
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d: ShareData) => { shared.push(d); } });
    answer = () => [NEW, 201];
    await open('/students/new');
    fireEvent.change(await screen.findByRole('textbox', { name: 'اسم الطالب' }), { target: { value: 'نور' } });
    fireEvent.click(screen.getByRole('button', { name: 'اعمل الكود' }));
    fireEvent.click(await screen.findByRole('button', { name: 'انسخه' }));
    await waitFor(() => expect(written).toEqual(['K7QM-3WXP-9TRD']));
    fireEvent.click(screen.getByRole('button', { name: /ابعته/ }));
    await waitFor(() => expect(shared[0]?.text).toContain('K7QM-3WXP-9TRD'));
    // The code stands in the words of a message, and never in an address.
    expect(shared[0]).not.toHaveProperty('url');
    for (const own of ['clipboard', 'share']) Reflect.deleteProperty(navigator, own);
  });

  it('replaces a lost one for the same learner', async () => {
    answer = (_, method) => (method === 'GET' ? [page()] : [{ ...NEW, id: 'k', name: 'كريم' }]);
    await open();
    fireEvent.click(await screen.findByRole('button', { name: /كريم/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'اعمل كود بداله' }));
    expect(await screen.findByLabelText('كود كريم')).toHaveTextContent('K7QM3WXP9TRD');
    expect(sent).toEqual(['POST /students/k/code']);
  });
});
