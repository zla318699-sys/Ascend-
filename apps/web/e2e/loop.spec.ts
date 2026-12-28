/**
 * The whole circle once, as a learner goes through it: an empty first day, an introduction, a lesson, a question whose
 * answer is nowhere yet, a wrong answer that is put right, a review on its day, and a Today that knows about all of it.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { answerKey, API_DIR, Person } from './helpers';

interface Sitting { id: string; version: number; step: string; part: number; can_park: boolean; explain: { title: string } | null; question: { id: string; kind: string } | null; track: { title: string; result: string }[] }

/** What the database holds of one learner, read behind the API. */
async function behind(learner: Person, sql: string): Promise<string> {
  const script = `
import os, sys
from sqlalchemy import create_engine, text
url = os.environ.get("ASCEND_E2E_OWNER_URL", "postgresql+psycopg://ascend_owner:ascend_owner_dev@localhost:5433/ascend_e2e")
assert "e2e" in url or "@localhost:55432/" in url
with create_engine(url).begin() as db:
    found = db.execute(text(sys.argv[2]), {"u": sys.argv[1]})
    print("|".join(str(v) for v in found.first()) if found.returns_rows else "")
`;
  const { stdout } = await promisify(execFile)(`${API_DIR}.venv/bin/python`, ['-c', script, String((learner.me.user as { id: string }).id), sql], { cwd: API_DIR });
  return stdout.trim();
}
const COUNTS = 'select (select count(*) from attempts where user_id = :u), (select coalesce(sum(answers), 0) from mastery where user_id = :u), (select count(*) from cards where user_id = :u), (select count(*) from learning_events where user_id = :u)';

test('from an empty day to a review on its day, with one attempt for one answer', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const { page } = learner;
  // An empty first day offers a way to begin, and an introduction says that it is one.
  await page.goto('/');
  await page.getByRole('button', { name: 'ضيفها: Switching' }).click();
  await expect(page.getByRole('list', { name: 'اللي مستنيك النهارده' })).toBeVisible();
  const [subject] = await learner.get<{ id: string }[]>('/subjects');

  // The lesson about spanning tree, up to the part about the root bridge. What is before it was learned another time.
  const lesson = (await learner.get<{ id: string; title: string; concepts: string[] }[]>(`/subjects/${subject!.id}/lessons`)).find((l) => l.concepts.includes('Root Bridge'))!;
  let s = await learner.post<Sitting>(`/lessons/${lesson.id}/sessions`);
  for (let i = 0; s.explain?.title !== 'Root Bridge'; i += 1) {
    const kind = s.step === 'recall' ? 'answer' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
    s = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: `g-${i}-${s.id}`.slice(0, 60), version: s.version, kind, ...(kind === 'answer' ? { answer: (await answerKey(s.question!.id))[s.question!.id], confidence: 3, response_ms: 6000 } : {}) });
  }

  // Today leads back to this very place with one press.
  await page.goto('/');
  await expect(page.locator('.sun-top')).toContainText(lesson.title);
  await page.locator('.sun-top').getByRole('button', { name: 'كمّل الدرس' }).click();
  await expect(page).toHaveURL(`/study/session/${s.id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Root Bridge' })).toBeVisible();
  await expect(page.locator('main')).toContainText('شرح تمهيدي كتبه فريق ASCEND');

  const heard: string[] = [];
  page.on('response', async (r) => { if (r.url().includes('/study-sessions/')) heard.push(await r.text().catch(() => '')); });
  await page.getByRole('button', { name: 'فهمت، اسألني' }).click();
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  s = await learner.get<Sitting>(`/study-sessions/${s.id}`);
  const first = s.question!.id;
  // The question is on the page, its answer is not: neither in what the page shows nor in what it was sent, and the part has lost its name.
  expect(s.track[s.part]!.title).toBe('');
  expect(heard.join()).not.toMatch(/"(answer|solution|points|accept|right)":\s*[[{"]/);
  await expect(page.locator('main')).not.toContainText(/أقل|Bridge ID/);

  const before = await behind(learner, COUNTS);
  await page.getByLabel('إجابتك').fill('السويتش صاحب أعلى أولوية هو اللي بيكسب');
  await page.getByRole('radio', { name: 'متأكد', exact: true }).check({ force: true });
  const sent = page.waitForRequest((r) => r.url().endsWith('/actions') && r.method() === 'POST');
  await page.getByRole('button', { name: 'سجّل إجابتك' }).click();
  const action = (await sent).postDataJSON() as object;
  // It is marked, the right answer is said, and where it comes from.
  await expect(page.getByRole('heading', { level: 1, name: /مش دي|قريب/ })).toBeVisible();
  await expect(page.locator('main')).toContainText(/أقل/);
  await expect(page.locator('main')).toContainText('شرح تمهيدي كتبه فريق ASCEND');
  const after = await behind(learner, COUNTS);
  expect(after).not.toBe(before);

  // The same answer that arrives once more, from a bad network, is the same answer: nothing grows twice.
  const now = await learner.get<Sitting>(`/study-sessions/${s.id}`);
  const again = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, action);
  expect(again.version).toBe(now.version);
  expect(await behind(learner, COUNTS)).toBe(after);
  // Coming back opens the same step.
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /مش دي|قريب/ })).toBeVisible();

  // Another explanation, and then another question about the same idea.
  await page.getByRole('button', { name: 'اشرحهالي تاني' }).click();
  await page.getByRole('button', { name: 'تمام، اسألني تاني' }).click();
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  s = await learner.get<Sitting>(`/study-sessions/${s.id}`);
  expect(s.question!.id).not.toBe(first);
  for (let i = 0; s.step !== 'summary' && i < 60; i += 1) {
    const kind = s.step === 'recall' ? 'answer' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
    s = await learner.post<Sitting>(`/study-sessions/${s.id}/actions`, { client_id: `h-${i}-${s.id}`.slice(0, 60), version: s.version, kind, ...(kind === 'answer' ? { answer: (await answerKey(s.question!.id))[s.question!.id], confidence: 3, response_ms: 6000 } : {}) });
  }
  // Nothing of it is due today. A day later all of it is, and Today says so before anything else.
  expect((await learner.get<{ due: number }>('/home')).due).toBe(0);
  await behind(learner, "update cards set due_at = now() - interval '1 hour', last_reviewed_at = last_reviewed_at - interval '1 day' where user_id = :u");
  const { due } = await learner.get<{ due: number }>('/home');
  expect(due).toBe(s.track.length);
  await page.goto('/');
  const cards = page.getByRole('list', { name: 'اللي مستنيك النهارده' }).getByRole('link').first();
  await expect(cards).toContainText(due.toLocaleString('ar-EG'));
  await cards.click();
  await expect(page).toHaveURL('/review');
  await page.getByRole('button', { name: 'قلتها في سري، ورّيني' }).click();
  const kept = page.waitForResponse((r) => r.url().endsWith('/reviews') && r.request().method() === 'POST' && r.ok());
  await page.getByRole('button', { name: /^عارفها/ }).click();
  await kept;
  await page.goto('/');
  await expect(cards).toContainText((due - 1).toLocaleString('ar-EG'));
});
