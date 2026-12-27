/** Reviews: they work without a connection and nothing is counted twice when it returns. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { answerKey, API_DIR, Person, serviceWorkerReady } from './helpers';

interface Session { id: string; version: number; step: string; question: { id: string } | null }

/** Studies one lesson through the API, then lets its cards come due. */
async function withDueCards(learner: Person) {
  const subject = await learner.post<{ id: string }>('/starters/technical-reports');
  const [lesson] = await learner.get<{ id: string }[]>(`/subjects/${subject.id}/lessons`);
  let s = await learner.post<Session>(`/lessons/${lesson!.id}/sessions`);
  for (let i = 0; s.step !== 'summary'; i += 1) {
    const kind = s.step === 'recall' ? 'answer' : s.step === 'explain' || s.step === 'repair' ? 'ready' : 'continue';
    const answer = kind === 'answer' ? { answer: (await answerKey(s.question!.id))[s.question!.id], confidence: 3, response_ms: 9000 } : {};
    s = await learner.post<Session>(`/study-sessions/${s.id}/actions`, { client_id: `step-${s.id}-${i}`.slice(-60), version: s.version, kind, ...answer });
  }
  const script = `
import os, sys
from sqlalchemy import create_engine, text
url = os.environ.get("ASCEND_E2E_OWNER_URL", "postgresql+psycopg://ascend_owner:ascend_owner_dev@localhost:5433/ascend_e2e")
# A test database only. The second is the one of infra/supabase/lab.
assert "e2e" in url or "@localhost:55432/" in url
with create_engine(url).begin() as db:
    db.execute(text("update cards set due_at = now() - interval '1 hour', last_reviewed_at = last_reviewed_at - interval '2 days' where user_id = :u"), {"u": sys.argv[1]})
`;
  await promisify(execFile)(`${API_DIR}.venv/bin/python`, ['-c', script, String((learner.me.user as { id: string }).id)], { cwd: API_DIR });
}

test('cards reviewed offline are sent once when the connection returns', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!);
  await withDueCards(learner);
  const before = await learner.get<{ cards: unknown[] }>('/reviews/queue');
  expect(before.cards.length).toBeGreaterThan(1);
  const { page } = learner;
  await page.goto('/review');
  await serviceWorkerReady(page);
  await expect(page.getByRole('button', { name: 'قلتها في سري، ورّيني' })).toBeVisible();

  await page.context().setOffline(true);
  await page.reload();
  for (let i = 0; i < 2; i += 1) {
    await page.getByRole('button', { name: 'قلتها في سري، ورّيني' }).click();
    await page.getByRole('button', { name: /^عارفها/ }).click();
  }
  await expect(page.getByText('مفيش نت دلوقتي')).toBeVisible();

  const batch = page.waitForResponse((r) => r.url().endsWith('/reviews') && r.request().method() === 'POST' && r.ok());
  await page.context().setOffline(false);
  await batch;
  await expect.poll(async () => (await learner.get<{ cards: { due_at: string }[] }>('/reviews/queue')).cards.filter((c) => new Date(c.due_at) < new Date()).length).toBe(before.cards.length - 2);
  await page.reload();
  await page.waitForTimeout(400);
  const after = await learner.get<{ cards: { due_at: string }[] }>('/reviews/queue');
  expect(after.cards.filter((c) => new Date(c.due_at) < new Date()).length).toBe(before.cards.length - 2);
});

const wrong = async (page: Page) => (await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);

test('a card lies on its sheet: written on, turned, compared and graded, by day and by night', async ({ browser, baseURL }, info) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const { cards } = await learner.get<{ cards: { back: string }[] }>('/reviews/queue');
  const { page } = learner;
  const shot = async (name: string) => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(400); await page.screenshot({ path: `pictures/${info.project.name}-review-${name}.png` }); };
  await page.goto('/review');
  const answer = page.getByText(cards[0]!.back.split('\n')[0]!.slice(0, 30)).first();
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  // Whoever recalls has only the question before them.
  await expect(answer).toHaveCount(0);
  await shot('1-asked');
  expect(await wrong(page)).toEqual([]);
  await page.getByRole('textbox', { name: 'جرّب تكتبها' }).fill('الغلاف فيه عنوان التقرير واسم اللي كتبه وتاريخه.');
  await shot('2-written');
  await page.getByRole('button', { name: 'قارن اللي كتبته' }).click();
  await expect(answer).toBeVisible();
  await shot('3-turned');
  expect(await wrong(page)).toEqual([]);
  await page.keyboard.press('3');
  await expect(answer).toHaveCount(0);
  await page.getByRole('button', { name: 'مش فاكر' }).click();
  await expect(page.getByText('اقتراحنا: نسيتها')).toBeVisible();
  await shot('4-forgotten');
  await page.evaluate(() => localStorage.setItem('ascend.look.v1', JSON.stringify({ mode: 'dark' })));
  await page.reload();
  await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
  await shot('5-night');
  expect(await wrong(page)).toEqual([]);
});
