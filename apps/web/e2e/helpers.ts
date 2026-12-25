import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { expect, type APIResponse, type Browser, type Locator, type Page } from '@playwright/test';

export const PASSWORD = 'olive-branch-27';
export const newEmail = () => `e2e-${randomUUID().slice(0, 12)}@example.com`;
export const API_DIR = fileURLToPath(new URL('../../api/', import.meta.url));
export const fixture = (name: string) => `${API_DIR}tests/fixtures/${name}`;

/** The day so many days from now where the people of these tests live. Around midnight it is not the day of London. */
export const dayIn = (days: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(Date.now() + days * 86_400_000);

/** Set where signing up needs a code. */
export const CODE = process.env.ASCEND_E2E_CODE ?? '';

/** Creates a fictional account through the real form. */
export async function register(page: Page, email = newEmail(), kind: 'طالب' | 'مدرّس' | 'معهد' = 'طالب') {
  await page.goto('/register');
  await page.getByRole('radio', { name: new RegExp(`^${kind}`) }).check({ force: true });
  if (CODE) await page.getByLabel('كود التسجيل').fill(CODE);
  await page.getByLabel('اسمك').fill('زين تجربة');
  if (kind !== 'طالب') await page.getByLabel('اسم المعهد أو المجموعة').fill('معهد تجريبي');
  await page.getByLabel('البريد الإلكتروني').fill(email);
  await page.getByLabel('كلمة السر', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'اعمل حساب' }).click();
  await expect(page.getByRole('heading', { name: 'اختار غرفتك' })).toBeVisible();
  return email;
}

export async function finishWelcome(page: Page, starters: string[] = []) {
  await page.getByRole('button', { name: 'كمّل' }).click();
  await page.getByRole('button', { name: 'كمّل' }).click();
  for (const name of starters) await page.getByRole('checkbox', { name }).check({ force: true });
  await page.getByRole('button', { name: starters.length > 0 ? 'ابدأ' : 'عدّي دلوقتي' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
}

export async function signIn(page: Page, email: string) {
  await page.goto('/signin');
  await signInHere(page, email);
}

export async function signInHere(page: Page, email: string) {
  await page.getByLabel('البريد الإلكتروني').fill(email);
  await page.getByLabel('كلمة السر', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'ادخل' }).click();
}

export const serviceWorkerReady = (page: Page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }));
    return registration.active?.state;
  });

type Json = Record<string, unknown>;
/** The same person through the API, for preparing what a test is not about. */
export class Person {
  private constructor(readonly page: Page, readonly email: string, public me: Json) {}

  static async create(browser: Browser, baseURL: string, options: { kind?: 'student' | 'teacher' | 'institute'; name?: string; welcomed?: boolean; still?: boolean } = {}) {
    const context = await browser.newContext({ baseURL, ignoreHTTPSErrors: baseURL.startsWith('https://localhost'), ...(options.still ? { reducedMotion: 'reduce' as const } : {}) });
    const email = newEmail();
    const r = await context.request.post('/api/v1/auth/register', {
      headers: { Origin: baseURL },
      data: { email, password: PASSWORD, display_name: options.name ?? 'زين تجربة', account_type: options.kind ?? 'student', code: CODE, ...(options.kind && options.kind !== 'student' ? { organization_name: 'معهد تجريبي' } : {}) },
    });
    expect(r.ok(), await r.text()).toBe(true);
    const person = new Person(await context.newPage(), email, (await r.json()) as Json);
    if (options.welcomed !== false) await person.patch('/me', { onboarded: true });
    return person;
  }

  private async read<T>(response: APIResponse): Promise<T> {
    expect(response.ok(), `${response.url()} ${response.status()} ${await response.text()}`).toBe(true);
    return (response.status() === 204 ? undefined : await response.json()) as T;
  }
  private get headers() { return { Origin: new URL(this.origin).origin, 'X-CSRF-Token': String(this.me.csrf_token) }; }
  private get origin() { return (this.page.context() as unknown as { _options: { baseURL: string } })._options.baseURL; }
  async get<T = Json>(path: string) { return this.read<T>(await this.page.request.get(`/api/v1${path}`)); }
  async post<T = Json>(path: string, data: unknown = {}) { return this.read<T>(await this.page.request.post(`/api/v1${path}`, { headers: this.headers, data: data as Json })); }
  async put<T = Json>(path: string, data: unknown) { return this.read<T>(await this.page.request.put(`/api/v1${path}`, { headers: this.headers, data: data as Json })); }
  async patch<T = Json>(path: string, data: unknown) { return this.read<T>(await this.page.request.patch(`/api/v1${path}`, { headers: this.headers, data: data as Json })); }
  /** A file of the tests, read to the end: what the library page is about begins after that. */
  async upload(subjectId: string, name: string, kind: 'study_guide' | 'exam' | 'exam_solution' = 'study_guide', title?: string) {
    const doc = await this.read<{ id: string }>(await this.page.request.post(`/api/v1/subjects/${subjectId}/documents`, { headers: this.headers, multipart: { kind, ...(title ? { title } : {}), file: { name, mimeType: 'application/pdf', buffer: await readFile(fixture(name)) } } }));
    await expect.poll(async () => (await this.get<{ status: string }>(`/documents/${doc.id}`)).status, { timeout: 40_000 }).toMatch(/ready|needs_attention|failed/);
    return doc.id;
  }
  /** What the server says when it refuses. */
  async refused(path: string) { return (await this.page.request.get(`/api/v1${path}`)).status(); }
}

interface Question { id: string; kind: string; stem: string; options: { id: string; text: string }[] }
export type Key = { option?: string; options?: string[]; value?: boolean; text?: string; order?: string[] };

/** The right answers, read behind the API, which never sends them early. */
export async function answerKey(...ids: string[]): Promise<Record<string, Key>> {
  const { stdout } = await promisify(execFile)(`${API_DIR}.venv/bin/python`, ['tests/support/answer_key.py', ...ids], { cwd: API_DIR });
  return JSON.parse(stdout) as Record<string, Key>;
}

interface Sitting { id: string; version: number; step: string; question: { id: string } | null }

/** Studies one lesson through the API, then lets its cards come due. */
export async function withDueCards(learner: Person, starter = 'technical-reports') {
  const subject = await learner.post<{ id: string }>(`/starters/${starter}`);
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  let s = await learner.post<Sitting>(`/lessons/${lesson!.id}/sessions`);
  for (let i = 0; s.step !== 'summary'; i += 1) {
    const kind = s.step === 'recall' ? 'answer' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
    const answer = kind === 'answer' ? { answer: (await answerKey(s.question!.id))[s.question!.id], confidence: 3, response_ms: 9000 } : {};
    s = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: `step-${s.id}-${i}`.slice(-60), version: s.version, kind, ...answer });
  }
  await passTime(learner, "update cards set due_at = now() - interval '1 hour', last_reviewed_at = last_reviewed_at - interval '2 days' where user_id = :u");
}

const SQL = `
import json, os, sys
from sqlalchemy import create_engine, text
url = os.environ.get("ASCEND_E2E_OWNER_URL", "postgresql+psycopg://ascend_owner:ascend_owner_dev@localhost:5433/ascend_e2e")
# A test database only. The second is the one of infra/supabase/lab.
assert "e2e" in url or "@localhost:55432/" in url
with create_engine(url).begin() as db:
    db.execute(text(sys.argv[1]), json.loads(sys.argv[2]))
`;
/** Days go by for one person: what no route can do, done to their own rows of the test database. `:u` is that person. */
export async function passTime(learner: Person, statement: string, values: Json = {}) {
  expect(statement, 'only this person').toContain('user_id = :u');
  await promisify(execFile)(`${API_DIR}.venv/bin/python`, ['-c', SQL, statement, JSON.stringify({ u: (learner.me.user as { id: string }).id, ...values })], { cwd: API_DIR });
}

/** Where another program finds ink on a page: a darkness for each cell of 200 by 283. */
export async function inkOf(name: string, page: number): Promise<number[]> {
  const { stdout } = await promisify(execFile)(`${API_DIR}.venv/bin/python`, ['tests/support/ink.py', fixture(name), String(page)], { cwd: API_DIR });
  return JSON.parse(stdout) as number[];
}

/** The same cells of what the app has drawn. */
export const inkOn = (canvas: Locator) => canvas.evaluate((c: HTMLCanvasElement) => {
  const small = new OffscreenCanvas(200, 283), pen = small.getContext('2d', { willReadFrequently: true })!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(c, 0, 0, 200, 283);
  const { data } = pen.getImageData(0, 0, 200, 283);
  return Array.from({ length: 200 * 283 }, (_, i) => data[i * 4 + 3] ? 255 - data[i * 4 + 1]! : 0);
});

/** 1 when two drawings are the same, near 0 when they have nothing to do with each other. */
export function likeness(a: number[], b: number[]) {
  const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
  const [ma, mb] = [mean(a), mean(b)];
  let both = 0, aa = 0, bb = 0;
  a.forEach((v, i) => { both += (v - ma) * (b[i]! - mb); aa += (v - ma) ** 2; bb += (b[i]! - mb) ** 2; });
  return both / Math.sqrt(aa * bb || 1);
}

/** Answers with the real controls, the way a learner does. */
export async function answerInPage(page: Page, question: Question, key: Key) {
  const text = (id: string) => question.options.find((o) => o.id === id)!.text;
  switch (question.kind) {
    case 'choice': await page.getByRole('radio', { name: text(key.option!), exact: true }).check({ force: true }); break;
    case 'multi': for (const id of key.options!) await page.getByRole('checkbox', { name: text(id), exact: true }).check({ force: true }); break;
    case 'boolean': await page.getByRole('radio', { name: key.value ? 'أيوه' : 'لأ', exact: true }).check({ force: true }); break;
    case 'numeric': await page.getByLabel('الرقم').fill(key.text!); break;
    case 'order': {
      const now = question.options.map((o) => o.id);
      for (const [target, id] of key.order!.entries()) {
        for (let at = now.indexOf(id); at > target; at -= 1) {
          await page.getByRole('button', { name: `قدّم ${text(id)}`, exact: true }).click();
          [now[at - 1], now[at]] = [now[at]!, now[at - 1]!];
        }
      }
      break;
    }
    default: await page.getByLabel('إجابتك').fill(key.text!);
  }
}
