import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { HOME } from '@/features/lab/sample';
import { I18nProvider, loadLocale } from '@/i18n';
import { MePage } from './me';
import { Bar } from './places';
import { Road } from './road';
import type { Home, Lesson } from './state';

/* The page out of the server's answers, as somebody hears it: names, states in words, and where each press leads. Its places are in way.test.ts and in the browser. */
type Part = Lesson['states'][number];
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const NAMES = ['عاصفة البث', 'بروتوكول شجرة الامتداد', 'Root Bridge', 'أدوار المنافذ في STP'];
const lesson = (id: string, title: string, states: Part[], more: Partial<Lesson> = {}) => ({
  id, subject_id: 'sw', document_id: null, title, minutes: 14, origin: 'starter', exam_hits: 0, source: null, needs: [], concepts: NAMES.slice(0, states.length), concept_ids: states.map((_, i) => `${id}.${i}`), states,
  done: states.filter((s) => s === 'done').length, parked: states.filter((s) => s === 'parked').length, session_id: states.includes('now') ? 's' : null,
  status: states.every((s) => s === 'done' || s === 'parked') ? 'completed' : states.every((s) => s === 'left') ? 'new' : 'active', ...more,
}) as Lesson;
const D4: Part[] = ['done', 'done', 'done', 'done'], L4: Part[] = ['left', 'left', 'left', 'left'];
const card = (idea: string, due = -1) => ({ id: `${idea}${Math.random()}`, concept_id: idea, due_at: day(due), front: '', back: '', subject: 'Switching' });
interface Day { lessons?: Lesson[]; cards?: ReturnType<typeof card>[]; home?: Partial<Home>; fails?: string[]; /** Lessons of other subjects, by the id of each. */ others?: Record<string, Lesson[]> }
const MID = [lesson('a', 'السويتش بيعرف يبعت لمين إزاي؟', D4), lesson('b', 'الشبكات الافتراضية VLAN', D4), lesson('c', 'منع الحلقات: STP', ['done', 'done', 'now', 'left'])];
const EXAM = { id: 'e', title: '', subject: '', subject_id: 'sw', day: '2027-01-05', days_left: 7 };

const sent: { path: string; body: unknown }[] = [];
const me = { user: { id: 'u', display_name: 'زين', email: '', onboarded: true, preferences: { ladder: [1, 4, 7], locale: 'ar', digits: 'arab' } }, organization: { id: 'o', name: '', kind: 'personal' }, memberships: [{ id: 'o', name: '', kind: 'personal' }], permissions: ['learn', 'library.read', 'library.manage'], csrf_token: 't' };
function serve({ lessons = MID, cards = [], home = {}, fails = [], others = {} }: Day) {
  const answers: [RegExp, () => unknown][] = [
    [/\/auth\/me$/, () => me], [/\/home$/, () => ({ ...HOME, continue_lesson: null, due: 0, next_review_at: null, next_exam: null, subjects: [{ ...HOME.subjects[0]!, id: 'sw', title: 'Switching' }], ...home })],
    ...Object.entries(others).map(([id, its]): [RegExp, () => unknown] => [new RegExp(`/subjects/${id}/lessons$`), () => its]),
    [/\/subjects\/sw\/lessons$/, () => lessons], [/\/reviews\/queue/, () => ({ due: cards.length, cards, next_due_at: null })],
    [/\/subjects\/sw\/plant$/, () => ({ subject: { id: 'sw', title: 'Switching' }, leaves: [{ concept_id: 'c.1', title: '', level: 'weak', mastery: 0.5, risk: 0.5, answers: 2, last_seen_at: day(-4), due_at: day(-1) }, { concept_id: 'c.0', title: '', level: 'growing', mastery: 0.8, risk: 0, answers: 2, last_seen_at: day(-1), due_at: day(3) }] })],
    [/\/notifications$/, () => ({ unread: 0, items: [] })], [/\/mistakes$/, () => ({ open: 2, healing: 1, fixed: 0, causes: [], items: [], locked: false })], [/\/lessons\/\w+\/sessions$/, () => ({ id: 's-new' })],
  ];
  vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
    if (init?.method === 'POST') sent.push({ path: path.replace('/api/v1', ''), body: JSON.parse(String(init.body)) });
    const answer = fails.some((f) => path.includes(f)) ? undefined : answers.find(([is]) => is.test(path));
    return new Response(JSON.stringify(answer ? answer[1]() : { code: 'server', message: '' }), { status: answer ? 200 : 503, headers: { 'Content-Type': 'application/json' } });
  }));
}
async function open(of: Day, at = '/') {
  serve(of);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['me'], me);
  const router = createMemoryRouter([{ element: <><Outlet /><Bar world="switching" /></>, children: [{ index: true, element: <Road /> }, { path: 'me', element: <MePage /> }, { path: '*', element: <p>somewhere else</p> }] }], { initialEntries: [at] });
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><RouterProvider router={router} /></I18nProvider></LookProvider></QueryClientProvider>);
  if (at === '/') await screen.findByRole('list', { name: 'محطات الدرس' });
  return router;
}
const stations = () => within(screen.getByRole('list', { name: 'محطات الدرس' })).getAllByRole('button').map((b) => b.textContent);
const gold = () => [...document.querySelectorAll('.road-gold')].filter((b) => !b.closest('dialog:not([open])'));

beforeEach(() => {
  sent.length = 0;
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  // jsdom has no window over the page.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); };
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('the road, as it is heard', () => {
  it('says the subject, the lesson and how far it has come, and each station by its name, its state and its place', async () => {
    await open({ cards: [card('c.1'), card('c.1'), card('c.1')], home: { next_exam: EXAM as Home['next_exam'] } });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('منع الحلقات: STP');
    expect(screen.getByText('خلّصت جزئين من ٤')).toBeInTheDocument();
    expect(stations()).toEqual(['عاصفة البثفهمتها، ١ من ٤', 'بروتوكول شجرة الامتدادنورها بيخفت، ٢ من ٤', 'Root Bridgeإنت هنا، ٣ من ٤', 'أدوار المنافذ في STPلسه، ٤ من ٤']);
    expect(screen.getByRole('link', { name: /الامتحان/ })).toHaveTextContent('بعد ٧ أيام');
  });
  it('has one gold button, for the part whose turn it is, and it opens the lesson', async () => {
    const router = await open({});
    expect(gold().map((b) => b.textContent)).toEqual(['ابدأ']);
    expect(screen.getByText('اللي عليه الدور، حوالي ٤ دقايق')).toBeInTheDocument();
    fireEvent.click(gold()[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe('/study/session/s-new'));
    expect(sent).toEqual([{ path: '/lessons/c/sessions', body: { only_parked: false } }]);
  });
  it('leads to the review of the idea that fades, and says how many cards wait', async () => {
    await open({ cards: [card('c.1'), card('c.1'), card('c.1'), card('a.0')] });
    expect(screen.getByRole('link', { name: /راجع بروتوكول شجرة الامتداد/ })).toHaveAttribute('href', '/review?idea=c.1');
    expect(screen.getByRole('link', { name: /راجع بروتوكول شجرة الامتداد/ })).toHaveTextContent('٣ بطاقات');
    // The bar counts all that waits, and says so.
    expect(await screen.findByRole('link', { name: 'المراجعة، ٤ بطاقات مستنياك' })).toHaveAttribute('href', '/review');
  });
  it('tells someone on the first day what lies ahead, and when the first review will be', async () => {
    await open({ lessons: [lesson('a', 'السويتش بيعرف يبعت لمين إزاي؟', L4), lesson('b', 'VLAN', L4), lesson('c', 'STP', L4)] });
    expect(screen.getByText('قدامك ٤ أجزاء، حوالي ١٤ دقيقة')).toBeInTheDocument();
    expect(screen.getByText('أول جزء، حوالي ٤ دقايق')).toBeInTheDocument();
    expect(screen.getByText('مراجعة أول جزء هتبقى بكرة.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /الامتحان/ })).toHaveTextContent('بعد درسين كمان');
  });
  it('offers questions from all lessons when every lesson is finished', async () => {
    await open({ lessons: [lesson('a', 'أول درس', D4)] });
    expect(gold()[0]).toHaveAttribute('href', '/practice?subject=sw');
    expect(screen.getByRole('link', { name: /الامتحان/ })).toHaveTextContent('جرّبه وقت ما تحب');
  });
  it('leaves out a lesson that has no parts, whose ideas were deleted', async () => {
    await open({ lessons: [lesson('x', 'درس فاضي', []), ...MID] });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('منع الحلقات: STP');
    fireEvent.click(screen.getByRole('button', { name: /Switching/ }));
    expect(within(await screen.findByRole('dialog', { name: 'دروس Switching' })).queryByText('درس فاضي')).toBeNull();
  });
  it('still stands when the cards cannot be read, and says what went wrong when the lessons cannot', async () => {
    await open({ fails: ['/reviews/queue'], home: { due: 3 } });
    expect(stations()).toHaveLength(4);
    expect(screen.getByRole('link', { name: /راجع اللي فات/ })).toHaveTextContent('٣ بطاقات');
  });
  it('says what went wrong when the lessons cannot be read, and asks again', async () => {
    serve({ fails: ['/lessons'] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); client.setQueryData(['me'], me);
    render(<QueryClientProvider client={client}><LookProvider><I18nProvider><RouterProvider router={createMemoryRouter([{ path: '/', element: <Road /> }])} /></I18nProvider></LookProvider></QueryClientProvider>);
    fireEvent.click(within(await screen.findByRole('alert')).getByRole('button'));
    serve({});
    fireEvent.click(within(await screen.findByRole('alert')).getByRole('button'));
    expect(await screen.findByRole('list', { name: 'محطات الدرس' })).toBeInTheDocument();
  });
});

describe('a station that is touched', () => {
  const sheet = async (name: RegExp) => { fireEvent.click(screen.getByRole('button', { name })); return within(await screen.findByRole('dialog')); };
  it('that fades: what is due, when it was last seen, where it comes from, and the way to its review, its lab and a question', async () => {
    await open({ cards: [card('c.1'), card('c.1'), card('c.1')] });
    const it = await sheet(/شجرة الامتداد/);
    expect(it.getByText('نورها بيخفت. عليها ٣ بطاقات مراجعة النهارده.')).toBeInTheDocument();
    expect(await it.findByText('آخر مرة شفتها من ٤ أيام')).toBeInTheDocument();
    expect(it.getByText('شرح تمهيدي كتبه فريق ASCEND')).toBeInTheDocument();
    expect(it.getByRole('link', { name: 'راجعها دلوقتي' })).toHaveAttribute('href', '/review?idea=c.1');
    expect(await it.findByRole('link', { name: 'المعمل' })).toHaveAttribute('href', expect.stringMatching(/^\/studio\//));
    expect(it.getByRole('link', { name: 'اسأل عنها' })).toHaveAttribute('href', `/ask?q=${encodeURIComponent('بروتوكول شجرة الامتداد')}`);
    fireEvent.click(it.getByRole('button', { name: 'اقفل' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
  it('that is understood asks questions, and says when it comes back', async () => {
    await open({});
    const it = await sheet(/عاصفة البث/);
    expect(it.getByRole('link', { name: 'أسئلة عليها' })).toHaveAttribute('href', '/practice?subject=sw&concepts=c.0');
    expect(await it.findByText('مراجعتها الجاية بعد ٣ أيام')).toBeInTheDocument();
  });
  it('that is still to come says after which one, and goes on from where the lesson is open', async () => {
    await open({});
    const it = await sheet(/أدوار المنافذ/);
    expect(it.getByText((_, e) => e?.className === 'road-says' && e.textContent === 'لسه. دورها بعد Root Bridge.')).toBeInTheDocument();
    fireEvent.click(it.getByRole('button', { name: 'كمّل من Root Bridge' }));
    await waitFor(() => expect(sent).toEqual([{ path: '/lessons/c/sessions', body: { only_parked: false } }]));
  });
  it('can be the first one, while the lesson is not open', async () => {
    await open({ lessons: [lesson('a', 'درس', L4)] });
    fireEvent.click((await sheet(/أدوار المنافذ/)).getByRole('button', { name: 'ابدأ من هنا' }));
    await waitFor(() => expect(sent).toEqual([{ path: '/lessons/a/sessions', body: { only_parked: false, at: 3 } }]));
  });
  it('names the file and the page that it comes from, and says when the page is not known', async () => {
    await open({ lessons: [lesson('a', 'درس', L4, { origin: 'user' as Lesson['origin'], source: { document_id: 'd', title: 'مذكرة الشبكات', first_page: 3, last_page: 5 } as Lesson['source'] })] });
    expect((await sheet(/عاصفة/)).getByRole('link', { name: 'من صفحة ٣، ملف «مذكرة الشبكات»' })).toHaveAttribute('href', '/read/d?page=3');
  });
  it('names the lecture and the page behind a subject that everybody gets, with nothing to open', async () => {
    const source = { document_id: null, title: 'المحاضرة الأولى', kind: null, first_page: 6, last_page: 9 };
    await open({ lessons: MID.map((l) => ({ ...l, source })) });
    const it = await sheet(/عاصفة/);
    expect(it.getByText((_, e) => e?.className === 'road-fact' && e.textContent === 'من صفحة ٦، «المحاضرة الأولى»')).toBeInTheDocument();
    expect(it.queryByRole('link', { name: /المحاضرة/ })).toBeNull();
  });
});

describe('the lessons of the subject', () => {
  it('can be chosen, and the road shows the one that was', async () => {
    await open({});
    fireEvent.click(screen.getByRole('button', { name: /Switching/ }));
    const list = within(await screen.findByRole('dialog', { name: 'دروس Switching' }));
    expect(list.getAllByRole('button').slice(1).map((b) => b.textContent)).toEqual(['السويتش بيعرف يبعت لمين إزاي؟خلّصت الـ٤ أجزاء', 'الشبكات الافتراضية VLANخلّصت الـ٤ أجزاء', 'منع الحلقات: STPخلّصت جزئين من ٤']);
    expect(list.getByRole('link', { name: 'كل المواد والملفات' })).toHaveAttribute('href', '/library');
    fireEvent.click(list.getByRole('button', { name: /VLAN/ }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('الشبكات الافتراضية VLAN');
    expect(screen.getByText('خلّصت الدرس ده. الجاي حوالي ١٤ دقيقة')).toBeInTheDocument();
    fireEvent.click(gold()[0]!);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('منع الحلقات: STP');
  });
});

describe('the other subjects', () => {
  const growth = (id: string, title: string) => ({ ...HOME.subjects[0]!, id, title });
  const TWO = { subjects: [growth('sw', 'شبكات متسعة WAN'), growth('li', 'نظم تشغيل Linux')] };
  afterEach(() => localStorage.clear());
  it('stand under the lessons, and the one that is picked gets the road, also the next time', async () => {
    await open({ home: TWO, others: { li: [lesson('x', 'يعني إيه لينكس؟', L4)] } });
    fireEvent.click(screen.getByRole('button', { name: /WAN/ }));
    const list = within(await screen.findByRole('dialog', { name: 'دروس شبكات متسعة WAN' }));
    expect(within(list.getByRole('list', { name: 'موادك التانية' })).getAllByRole('button').map((b) => b.textContent)).toEqual(['نظم تشغيل Linux']);
    fireEvent.click(list.getByRole('button', { name: 'نظم تشغيل Linux' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'يعني إيه لينكس؟' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem('ascend.road.of')).toBe('li');
  });
  it('are not spoken of when there is only one', async () => {
    await open({});
    fireEvent.click(screen.getByRole('button', { name: /Switching/ }));
    await screen.findByRole('dialog', { name: 'دروس Switching' });
    expect(screen.queryByRole('list', { name: 'موادك التانية' })).toBeNull();
  });
  it('the page of the learner counts the one that stands on the road', async () => {
    localStorage.setItem('ascend.road.of', 'li');
    await open({ home: TWO, others: { li: [lesson('x', 'يعني إيه لينكس؟', L4)] } }, '/me');
    expect(await screen.findByRole('link', { name: /مستواك في نظم تشغيل Linux/ })).toHaveAttribute('href', '/insights?subject=li');
  });
});

describe('the page of the learner', () => {
  it('holds a way to everything that is not in the bar, and counts from real answers', async () => {
    await open({ cards: [card('a.0')], home: { next_exam: EXAM as Home['next_exam'] } }, '/me');
    expect(screen.getByRole('heading', { level: 1, name: 'أنا' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /مستواك في Switching/ })).toHaveAttribute('href', '/insights?subject=sw');
    await waitFor(() => expect(screen.getByRole('link', { name: /مستواك/ })).toHaveTextContent('٩فهمتهم١بيخفت٢لسه'));
    expect(await screen.findByText('غلطتين مستنيين')).toBeInTheDocument();
    expect(screen.getByText('الجاي بعد ٧ أيام')).toBeInTheDocument();
    const ways = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    for (const to of ['/plan', '/exams', '/mistakes', '/notes', '/ask', '/studio', '/focus', '/settings', '/', '/review', '/library', '/me']) expect(ways, to).toContain(to);
    // Nobody is shown a class who has none.
    expect(ways).not.toContain('/classes');
    expect(screen.getByRole('button', { name: 'دوّر في كل حاجة' })).toBeInTheDocument();
  });
});

it('says the same in English', async () => {
  localStorage.setItem('ascend.look.v1', JSON.stringify({ locale: 'en' }));
  await loadLocale('en');
  serve({ cards: [card('c.1')] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); client.setQueryData(['me'], me);
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><RouterProvider router={createMemoryRouter([{ path: '/', element: <Road /> }])} /></I18nProvider></LookProvider></QueryClientProvider>);
  await screen.findByRole('list', { name: 'Stations of the lesson' });
  expect(screen.getByText('2 parts of 4 done')).toBeInTheDocument();
  expect(gold()[0]).toHaveTextContent('Start');
  expect(screen.getByRole('link', { name: /Review بروتوكول شجرة الامتداد/ })).toHaveTextContent('one card');
  localStorage.clear();
});
