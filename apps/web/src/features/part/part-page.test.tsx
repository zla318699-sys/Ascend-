import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { SessionPage } from '@/features/study/session';
import { I18nProvider } from '@/i18n';
import { ToastProvider } from '@/ui/feedback';

/* The calm page of a part, on a device that has opened the lock. The server is played by a list of answers, one after the other. */
type Session = Schemas['SessionOut'];
const me = { user: { id: 'u', display_name: 'زين', email: '', onboarded: true, preferences: { ladder: [1, 4, 7], locale: 'ar', digits: 'arab', explain: 'simple', visual_first: false } }, organization: { id: 'o', name: '', kind: 'personal' }, memberships: [], permissions: ['learn'], csrf_token: '' };
const D = (name: string, number: number, mac = '') => ({ name, number, mac });
const DEVICES = [D('SW1', 32768), D('SW2', 20480), D('SW3', 28672)];
const TRIAL = { scene: 'root', ask: 'مين هيبقى الجذر في الشبكة التانية؟', about: 'الجذر: السويتش اللي باقي الشبكة بتحسب طريقها ليه.', hint: 'بص على المثال: الجذر كان صاحب الرقم الأكبر ولا الأقل؟', example: [D('SW-A', 32768), D('SW-B', 24576)], best: 'SW-B', tag: 'الجذر', options: ['SW1', 'SW2', 'SW3'], shown: '', devices: DEVICES, wrong: [], left: 2 } as NonNullable<Session['trial']>;
const SCENE = { scene: 'root', devices: DEVICES, right: 'SW2', tag: 'الجذر', line: 'صح، SW2 هو الجذر: رقمه الأقل.', found: true, wrong: [], name: 'السويتش الجذر', point: 'الجذر هو صاحب أقل Bridge ID.', text: 'الـ Bridge ID هو الأولوية، وبعدها عنوان MAC.', tie: { devices: [D('SW1', 32768, '0A'), D('SW2', 32768, '0B'), D('SW3', 32768, '0C')], right: 'SW1', says: ['هنا التلاتة زي بعض.', '0A أقل، فـ SW1 هو الجذر.'] } } as NonNullable<Session['scene']>;
const ASCEND = [{ origin: 'ascend', document_id: null, title: null, page: null }] as unknown as NonNullable<Session['explain']>['sources'];
const EXPLAIN = { segment_id: 'g', title: 'Root Bridge', text: 'كل شجرة ليها جذر.\nالـ Bridge ID مكوّن من الأولوية وبعدها عنوان MAC.', example: 'سويتش A أولويته 24576.', mnemonic: 'في STP الأقل هو اللي بيحكم.', visual: null, sources: ASCEND, method: 'authored', contrasts: [] } as Session['explain'];
const REPAIR = { ...EXPLAIN, text: 'المقارنة على مرحلتين:\n- الأولوية الأول: الأقل يكسب.\n- لو اتساوت: عنوان MAC الأقل يكسب.', cause: { kind: 'half_known', concept: null, evidence: [] }, confused_with: null } as unknown as Session['repair'];
const ASKED = { id: 'q1', kind: 'short', stem: 'الـ Root Bridge بيتحدد إزاي؟ ولو حصل تعادل؟', options: [], difficulty: 0.5, concept_id: null } as unknown as Session['question'];
const POINTS = [{ id: 'a', text: 'السويتش صاحب أقل قيمة Bridge ID' }, { id: 'b', text: 'عند تساوي الأولوية يفوز صاحب أقل عنوان MAC' }];
const told = (more: Record<string, unknown>) => ({ attempt_id: 't', verdict: 'correct', score: 1, given: { text: 'أقل Bridge ID' }, matched: POINTS, missing: [], notes: [], claimed: false, can_claim: false, confused_with: null, misconception: null, solution: {}, explanation: 'Root Bridge هو السويتش صاحب أقل قيمة Bridge ID.', sources: ASCEND, ...more }) as unknown as Session['feedback'];

let version = 1;
const session = (more: Partial<Session>) => ({
  id: 's', lesson_id: 'l', subject_id: 'sw', lesson_title: 'منع الحلقات: STP', origin: 'starter', status: 'active', version: version++, step: 'explain', outcome: null, part: 2,
  track: [{ title: 'شجرة الامتداد', result: 'passed' }, { title: 'المشكلة', result: 'passed' }, { title: 'Root Bridge', result: '' }, { title: 'أدوار المنافذ في STP', result: '' }],
  can_park: false, drawn: true, pictured: true, trial: null, scene: null, explain: null, question: null, feedback: null, mistake: null, due_at: null, growth: null, repair: null, link: null, summary: null, ...more,
}) as Session;
/* A part that no drawing carries: the same page, in words. */
const OPTIONS = ['كان على الهارد واتمسح', 'كان في الـRAM وبس', 'كان في الشاشة'];
const IN_WORDS = { ...TRIAL, scene: 'words', ask: 'كنت بتكتب والنور قطع. اللي ما اتحفظش راح فين؟', about: '', hint: 'اللي كان على الهارد فضل. اللي راح كان فين؟', shown: 'ملف محفوظ من إمبارح بيفتح تاني.', options: OPTIONS, example: [], best: '', tag: '', devices: [] } as Session['trial'] & object;
const PLAIN = { ...SCENE, scene: 'words', devices: [], right: OPTIONS[1], tag: '', line: 'صح، كان في الـRAM وبس.', name: 'ذاكرة مؤقتة', point: 'الـRAM بتفضى لما الكهربا تقطع.', text: 'عشان كده بتحفظ.', tie: null } as unknown as Session['scene'];
const words = (more: Partial<Session>) => session({ pictured: false, ...more });
const TRY = () => session({ step: 'try', trial: TRIAL });
const UNDERSTAND = (scene: Partial<typeof SCENE> = {}) => session({ step: 'explain', explain: EXPLAIN, scene: { ...SCENE, ...scene } });
const ASK = (question: Partial<NonNullable<Session['question']>> = {}) => session({ step: 'recall', lesson_title: '', question: { ...ASKED!, ...question }, track: [{ title: 'شجرة الامتداد', result: 'passed' }, { title: 'المشكلة', result: 'passed' }, { title: '', result: '' }, { title: 'أدوار المنافذ في STP', result: '' }] });
const TOLD = (more: Partial<Session>, scene: Partial<typeof SCENE> = {}) => session({ step: 'feedback', question: ASKED, outcome: 'passed', feedback: told({}), scene: { ...SCENE, ...scene }, growth: { before: 0, after: 0.4 }, ...more });
const NEXT = () => session({ step: 'explain', drawn: false, part: 3, explain: { ...EXPLAIN!, title: 'أدوار المنافذ في STP' } });

const sent: { path: string; body: Record<string, unknown> }[] = [];
let asked: string[] = [];
let client: QueryClient;
function open(...answers: Session[]) {
  let at = 0;
  vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
    asked.push(path);
    if (init?.method === 'POST') {
      sent.push({ path, body: JSON.parse(String(init.body ?? '{}')) as Record<string, unknown> });
      if (path.endsWith('/rephrase')) return new Response(JSON.stringify({ text: 'بكلام أبسط.', method: 'rules' }), { headers: { 'Content-Type': 'application/json' } });
      if (path.endsWith('/actions')) at = Math.min(at + 1, answers.length - 1);
    }
    return new Response(JSON.stringify(path.includes('/study-sessions/') ? answers[at] : []), { headers: { 'Content-Type': 'application/json' } });
  }));
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['me'], me);
  const router = createMemoryRouter([{ path: 'study/session/:sessionId', element: <SessionPage /> }, { path: '/', element: <p>the road</p> }, { path: '*', element: <p>somewhere else</p> }], { initialEntries: ['/study/session/s'] });
  render(<QueryClientProvider client={client}><LookProvider><I18nProvider><ToastProvider><RouterProvider router={router} /></ToastProvider></I18nProvider></LookProvider></QueryClientProvider>);
  return router;
}
const actions = () => sent.filter((x) => x.path.endsWith('/actions')).map((x) => x.body);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const drawing = (name: RegExp) => screen.findByRole('img', { name });

beforeEach(() => {
  version = 1; sent.length = 0; asked = [];
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('ascend.road', 'open');
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} });
  window.scrollTo = () => undefined;
  Element.prototype.scrollIntoView = () => undefined;
  HTMLDialogElement.prototype.showModal = function show() { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); };
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('try', () => {
  it('shows a solved example and the network to guess at, and waits for a choice', async () => {
    open(TRY());
    expect(await screen.findByRole('heading', { level: 1, name: TRIAL.ask })).toBeInTheDocument();
    expect(await drawing(/SW-B: 24576، وهو الجذر/)).toBeInTheDocument();
    expect(await drawing(/^SW1: 32768، SW2: 20480، SW3: 28672$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'جاوب' })).toBeDisabled();
    expect(within(screen.getByRole('list', { name: 'خطوات الجزء' })).getByText('جرّب').closest('li')).toHaveAttribute('aria-current', 'step');
  });
  it('sends what was picked in the row, or touched in the drawing', async () => {
    open(TRY(), UNDERSTAND());
    fireEvent.click(await screen.findByRole('radio', { name: 'SW3' }));
    fireEvent.click(document.querySelector('[data-name="SW2"]')!);
    expect(screen.getByRole('radio', { name: 'SW2' })).toBeChecked();
    press('جاوب');
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'try', pick: 'SW2' }]));
    expect(await screen.findByText(SCENE.line)).toBeInTheDocument();
  });
  it('opens a hint for whoever asks, and draws the eye to the example', async () => {
    open(TRY());
    const hint = await screen.findByText('محتاج تلميح؟');
    expect(screen.getByText(TRIAL.hint)).not.toBeVisible();
    fireEvent.click(hint);
    expect(screen.getByText(TRIAL.hint)).toBeVisible();
    await waitFor(() => expect(document.querySelectorAll('.part-tray[data-look]')).toHaveLength(1));
  });
  it('after a wrong guess: where it was, a hint, and another turn', async () => {
    open(TRY(), session({ step: 'try', trial: { ...TRIAL, wrong: ['SW1'], left: 1 } }), UNDERSTAND({ wrong: ['SW1', 'SW3'], found: false, line: 'الجذر هو SW2: رقمه الأقل.' }));
    fireEvent.click(await screen.findByRole('radio', { name: 'SW1' }));
    press('جاوب');
    const card = await screen.findByRole('heading', { level: 2, name: 'مش SW1، ولا يهمك' });
    await waitFor(() => expect(card).toHaveFocus());
    expect(screen.getByText(TRIAL.hint)).toBeInTheDocument();
    expect(screen.getByText(/الشرارة على/)).toHaveTextContent('الشرارة على SW1: دي لسه محتاجة تتصلّح.');
    expect(await drawing(/SW1: 32768، وجرّبته، .*شرارة على SW1/)).toBeInTheDocument();
    press('جرّب تاني');
    expect(screen.getByRole('radio', { name: /SW1/ })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole('radio', { name: 'SW2' })).toHaveFocus());
    fireEvent.click(screen.getByRole('radio', { name: 'SW3' }));
    press('جاوب');
    // Nobody is kept: the explanation comes after the second guess, whatever it was.
    expect(await screen.findByText('الجذر هو SW2: رقمه الأقل.')).toBeInTheDocument();
    expect(await drawing(/شرارة على SW1، شرارة على SW3/)).toBeInTheDocument();
  });
  it('can be gone past by whoever does not want to guess', async () => {
    open(TRY(), UNDERSTAND({ line: '', found: false }));
    await screen.findByRole('heading', { level: 1 });
    press(/الجزء ٣ من ٤/);
    fireEvent.click(screen.getByRole('button', { name: 'عدّي للشرح على طول', hidden: true }));
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'skip' }]));
  });
});

describe('a part in words', () => {
  it('shows a solved case and the answers to pick from, and draws nothing', async () => {
    open(words({ step: 'try', trial: IN_WORDS }), words({ step: 'explain', explain: EXPLAIN, scene: PLAIN }));
    expect(await screen.findByRole('heading', { level: 1, name: IN_WORDS.ask })).toBeInTheDocument();
    expect(screen.getByText('ملف محفوظ من إمبارح بيفتح تاني.')).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((x) => x.closest('label')!.textContent)).toEqual(OPTIONS);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByRole('group', { name: 'اختار إجابة' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: OPTIONS[1]! }));
    press('جاوب');
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'try', pick: OPTIONS[1] }]));
    expect(await screen.findByText('صح، كان في الـRAM وبس.')).toBeInTheDocument();
    expect(screen.getByText('الـRAM بتفضى لما الكهربا تقطع.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByRole('list', { name: 'من الأقل للأكبر' })).toBeNull();
    // There is no lab behind it, so none is offered.
    expect(screen.queryByRole('button', { name: /المعمل/ })).toBeNull();
  });
  it('after a wrong guess: says so without the long answer in the heading, and gives the hint', async () => {
    open(words({ step: 'try', trial: { ...IN_WORDS, wrong: [OPTIONS[0]!], left: 1 } }));
    expect(await screen.findByRole('heading', { level: 2, name: 'مش دي، ولا يهمك' })).toBeInTheDocument();
    expect(screen.getByText(IN_WORDS.hint)).toBeInTheDocument();
    expect(screen.queryByText(/الشرارة على/)).toBeNull();
    press('جرّب تاني');
    expect(screen.getByRole('radio', { name: new RegExp(OPTIONS[0]!) })).toBeDisabled();
  });
  it('covers no drawing while it asks', async () => {
    open(words({ step: 'recall', lesson_title: '', question: ASKED }));
    expect(await screen.findByText('الشرح مستخبي لحد ما تجاوب')).toBeInTheDocument();
    expect(document.querySelector('.part-covers')).toBeNull();
  });
  it('leads to the lab that shows its idea, where there is one', async () => {
    open(words({ step: 'explain', explain: { ...EXPLAIN!, title: 'لو ناقصه واحدة من التلاتة' }, scene: PLAIN }));
    expect(await screen.findByRole('link', { name: 'جرّبها في المعمل' })).toHaveAttribute('href', '/studio/workshop');
  });
  it('offers no lab that is not there', async () => {
    open(words({ step: 'explain', explain: { ...EXPLAIN!, title: 'التفويض' }, scene: PLAIN }));
    await screen.findByRole('heading', { level: 1, name: 'التفويض' });
    await waitFor(() => expect(screen.getByRole('button', { name: 'ملاحظاتي' })).toBeInTheDocument());
    expect(screen.queryByRole('link', { name: 'جرّبها في المعمل' })).toBeNull();
  });
  it('explains it again in the words of its author, and corrects without a drawing', async () => {
    open(words({ step: 'repair', repair: REPAIR, scene: PLAIN }), words({ step: 'feedback', question: ASKED, outcome: 'passed', feedback: told({}), scene: { ...PLAIN!, wrong: [OPTIONS[0]!] } }));
    expect(await screen.findByText('المقارنة على مرحلتين:')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /المعمل/ })).toBeNull();
    press('تمام، اسألني تاني');
    expect(await screen.findByRole('heading', { level: 1, name: 'صح، ثبّتها' })).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });
});

describe('understand', () => {
  it('says how the guess went, the point, and the order from the lowest', async () => {
    open(UNDERSTAND(), ASK());
    expect(await screen.findByRole('heading', { level: 1, name: 'Root Bridge' })).toBeInTheDocument();
    for (const words of [SCENE.line, SCENE.point, SCENE.text, EXPLAIN!.mnemonic, 'شرح تمهيدي كتبه فريق ASCEND، مش من ملفاتك.']) expect(screen.getByText(words)).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'من الأقل للأكبر' })).getAllByRole('listitem').map((x) => x.getAttribute('data-name'))).toEqual(['SW2', 'SW3', 'SW1']);
    press('فهمت، اسألني');
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'ready' }]));
  });
  it('shows the words of whoever changed them by hand', async () => {
    open(UNDERSTAND({ point: '', text: '' }));
    expect(await screen.findByText('كل شجرة ليها جذر.')).toBeInTheDocument();
  });
  it('keeps the whole explanation, the example and four other ways behind one press', async () => {
    open(UNDERSTAND());
    fireEvent.click(await screen.findByRole('button', { name: 'بطريقة تانية' }));
    const sheet = screen.getByRole('dialog', { name: 'بطريقة تانية' });
    expect(within(sheet).getByText('كل شجرة ليها جذر.')).toBeInTheDocument();
    expect(within(sheet).getByText(EXPLAIN!.example)).toBeInTheDocument();
    fireEvent.click(within(sheet).getByRole('button', { name: 'أبسط' }));
    expect(await within(sheet).findByText('بكلام أبسط.')).toBeInTheDocument();
  });
  it('opens the lab over the page, and comes back to the words', async () => {
    open(UNDERSTAND());
    fireEvent.click(await screen.findByRole('button', { name: 'المعمل' }));
    const back = await screen.findByRole('button', { name: 'ارجع للشرح' }, { timeout: 8000 });
    fireEvent.click(back);
    expect(await screen.findByText(SCENE.point)).toBeInTheDocument();
  }, 12_000);
});

describe('answer', () => {
  it('asks from memory: neither the lesson nor the part is named, and the drawing is covered', async () => {
    open(ASK(), TOLD({}));
    expect(await screen.findByRole('heading', { level: 1, name: ASKED!.stem })).toBeInTheDocument();
    expect(screen.getByText('سؤال من الذاكرة')).toBeInTheDocument();
    expect(screen.queryByText(/منع الحلقات/)).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
    const field = screen.getByRole('textbox', { name: 'إجابتك' });
    fireEvent.change(field, { target: { value: 'أقل Bridge ID' } });
    fireEvent.click(screen.getByRole('radio', { name: 'نص نص' }));
    press('جاوب');
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'answer', answer: { text: 'أقل Bridge ID' }, confidence: 2 }]));
  });
  it('takes "I do not remember" for an answer, and goes back to the explanation for whoever wants that', async () => {
    open(ASK(), ASK(), UNDERSTAND());
    fireEvent.click(await screen.findByRole('button', { name: 'رجّعني للشرح' }));
    await waitFor(() => expect(actions()).toHaveLength(1));
    fireEvent.click(await screen.findByRole('button', { name: 'مش فاكر' }));
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'reread' }, { kind: 'answer', answer: { text: '' } }]));
  });
  it('asks with choices and with a number as well', async () => {
    open(ASK({ id: 'q2', kind: 'choice', stem: 'مين الجذر؟', options: [{ id: '1', text: 'X' }, { id: '2', text: 'Y' }] }), ASK({ id: 'q3', kind: 'numeric', stem: 'الأولوية الافتراضية هي ____.' }), TOLD({}));
    fireEvent.click(await screen.findByRole('radio', { name: 'Y' }));
    press('جاوب');
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'answer', answer: { option: '2' } }]));
    fireEvent.change(await screen.findByRole('textbox', { name: 'الرقم' }), { target: { value: '32768' } });
    press('جاوب');
    await waitFor(() => expect(actions()[1]).toMatchObject({ kind: 'answer', answer: { text: '32768' } }));
  });
  it('gives hints and notes behind the same press as the parts', async () => {
    open(ASK());
    fireEvent.click(await screen.findByRole('button', { name: /الجزء ٣ من ٤/ }));
    expect(screen.getByRole('button', { name: 'اطلب تلميح', hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ملاحظاتي', hidden: true })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'أجزاء الدرس', hidden: true })).getAllByRole('listitem', { hidden: true })[2]).toHaveTextContent('السؤال المفتوح دلوقتي');
  });
});

describe('the correction', () => {
  it('right: what was said, the spark of the guess is a light now, and the first review', async () => {
    open(TOLD({}, { wrong: ['SW1'] }), NEXT());
    expect(await screen.findByRole('heading', { level: 1, name: 'صح، ثبّتها' })).toBeInTheDocument();
    for (const point of POINTS) expect(screen.getByText(point.text)).toBeInTheDocument();
    expect(await drawing(/نور على SW1/)).toBeInTheDocument();
    expect(screen.getByText(/بقت نور/)).toHaveTextContent('الشرارة على SW1 بقت نور.');
    expect(screen.getByText('أول مراجعة بكرة')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /دفترك/ })).toBeNull();
  });
  it('not whole: the spark stands by the point that is missing, and it is in the notebook', async () => {
    open(TOLD({ outcome: 'again', can_park: true, feedback: told({ verdict: 'partial', matched: [POINTS[0]], missing: [POINTS[1]], can_claim: true, notes: ['overconfident'] }), mistake: { concept_id: 'root', state: 'open', missed: POINTS[1]!.text } }), session({ step: 'repair', repair: REPAIR, scene: SCENE }));
    expect(await screen.findByRole('heading', { level: 1, name: 'قريب، ناقصك حاجة' })).toBeInTheDocument();
    expect(screen.getByText(POINTS[1]!.text).closest('li')).toHaveTextContent('دي لسه محتاجة تتصلّح');
    expect(screen.getByRole('link', { name: /اتكتبت في دفترك/ })).toHaveAttribute('href', '/mistakes?subject=sw&idea=root');
    expect(screen.getByText(/كنت متأكد/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'بلّغ عن السؤال' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'سيبها لبكرة' })).toBeInTheDocument();
    press('قلتها بطريقة تانية');
    fireEvent.click(screen.getByRole('checkbox', { name: POINTS[1]!.text }));
    press('احسبهالي');
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'claim', claimed: ['b'] }]));
  });
  it('mended: the first right answer makes a light of it, and the second crosses it out', async () => {
    open(TOLD({ mistake: { concept_id: 'root', state: 'healing', missed: POINTS[1]!.text }, question: { ...ASKED!, id: 'q2', kind: 'numeric', stem: 'الأولوية الافتراضية هي ____.' }, feedback: told({ matched: [], solution: { text: '32768' }, given: { text: '32768' } }) }), TOLD({ mistake: { concept_id: 'root', state: 'fixed', missed: POINTS[1]!.text } }));
    expect(await screen.findByRole('heading', { level: 2, name: 'الشرارة بقت نور' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /فاضل إجابة صح كمان/ })).toBeInTheDocument();
    expect(screen.getByText('الأولوية الافتراضية هي ____.')).toBeInTheDocument();
    press('كمّل');
    expect(await screen.findByRole('link', { name: /اتشطبت من دفترك/ })).toBeInTheDocument();
    expect(screen.getByText('اتصلّحت')).toBeInTheDocument();
    expect(document.querySelector('s')).toHaveTextContent(POINTS[1]!.text);
  });
  it('shows which choice was right, and why the other one was not', async () => {
    open(TOLD({ outcome: 'again', question: { ...ASKED!, kind: 'choice', stem: 'مين الجذر؟', options: [{ id: '1', text: 'X' }, { id: '2', text: 'Y' }] } as unknown as Session['question'], feedback: told({ verdict: 'incorrect', given: { option: '1' }, matched: [], misconception: 'المقارنة تبدأ بالأولوية', solution: { ids: ['2'] } }), mistake: { concept_id: 'root', state: 'open', missed: '' } }));
    expect(await screen.findByRole('heading', { level: 1, name: 'مش دي' })).toBeInTheDocument();
    expect(screen.getByText('المقارنة تبدأ بالأولوية')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^Y/ })).toBeDisabled();
  });
});

describe('from another side, and tied to what came before', () => {
  it('explains the tie in its steps, and says what each comes to in the drawing', async () => {
    open(session({ step: 'repair', repair: REPAIR, scene: SCENE, can_park: true }), ASK());
    expect(await screen.findByRole('heading', { level: 1, name: 'نشرحها من زاوية تانية' })).toBeInTheDocument();
    expect(screen.getByText('عارف نصها، وناقص النص التاني.')).toBeInTheDocument();
    expect(screen.getByText('الأولوية الأول: الأقل يكسب.').closest('li')).toHaveTextContent('هنا التلاتة زي بعض.');
    expect(await drawing(/SW1: 32768، وعنوانه …0A، وهو الجذر/)).toBeInTheDocument();
    press('سيبها لبكرة');
    await waitFor(() => expect(actions()).toMatchObject([{ kind: 'park' }]));
  });
  it('ties the idea to the one before, keeps the sentence, and lights the station on the road', async () => {
    const idea = (id: string, title: string) => ({ id, title, summary: `${title}.` });
    const router = open(session({ step: 'link', scene: SCENE, link: { segment_id: 'g', relation: 'prerequisite', concept: idea('root', 'Root Bridge'), other: idea('stp', 'شجرة الامتداد') } as unknown as Session['link'] }), NEXT());
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Root Bridge مبنية على شجرة الامتداد. إزاي؟');
    fireEvent.change(screen.getByRole('textbox', { name: 'اكتبها بجملة من عندك' }), { target: { value: 'الشجرة بتتحسب من الجذر.' } });
    press('قارن بالمصدر');
    expect(screen.getByText('شجرة الامتداد.')).toBeInTheDocument();
    press('نوّر المحطة');
    expect(await screen.findByText('the road')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(sent.map((x) => x.body)).toContainEqual({ lesson_id: 'l', body: 'الشجرة بتتحسب من الجذر.', segment_id: 'g' });
  });
});

describe('the width of the page, in letters', () => {
  afterEach(() => vi.restoreAllMocks());
  it.each([[390, 16, false], [320, 16, false], [390, 32, true], [320, 32, true]])('in %i px with letters of %i px the button waits at the end of the page: %s', async (width, letters, waits) => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(width);
    document.documentElement.style.fontSize = `${letters}px`;
    open(TRY());
    await screen.findByRole('heading', { level: 1, name: TRIAL.ask });
    expect(document.querySelector('.part')!.hasAttribute('data-narrow')).toBe(waits);
    document.documentElement.style.fontSize = '';
  });
});

describe('the way in and out', () => {
  it('is closed by the lock: the page of today is shown, and nothing of the new one is asked for', async () => {
    localStorage.clear();
    open(UNDERSTAND());
    expect(await screen.findByRole('heading', { level: 1, name: 'Root Bridge' })).toBeInTheDocument();
    expect(document.querySelector('.part')).toBeNull();
  });
  it('leaves to the road and keeps the place', async () => {
    const router = open(UNDERSTAND());
    fireEvent.click(await screen.findByRole('button', { name: 'اقفل الدرس' }));
    expect(await screen.findByText('the road')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });
  it('shows how long it has taken, and every part with how far it is', async () => {
    open(UNDERSTAND());
    fireEvent.click(await screen.findByRole('button', { name: /الجزء ٣ من ٤/ }));
    const parts = within(screen.getByRole('list', { name: 'أجزاء الدرس', hidden: true })).getAllByRole('listitem', { hidden: true });
    expect(parts.map((x) => x.textContent)).toEqual(['شجرة الامتدادخلصت', 'المشكلةخلصت', 'Root Bridgeدلوقتي', 'أدوار المنافذ في STPلسه']);
    expect(screen.getByRole('timer', { hidden: true })).toBeInTheDocument();
  });
});
