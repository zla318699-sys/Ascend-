/** Teachers and institutes: codes, spaces, work handed in by itself, and reports that stop at study progress. */
import { expect, test } from '@playwright/test';
import { answerKey, Person } from './helpers';

interface Session { id: string; version: number; step: string; question: { id: string } | null }

test('a teacher gives work, a student joins with a code and hands it in by studying', async ({ browser, baseURL }) => {
  test.setTimeout(100_000);
  const [teacher, student] = await Promise.all([Person.create(browser, baseURL!, { kind: 'teacher', name: 'عمر تجربة' }), Person.create(browser, baseURL!, { name: 'مريم تجربة' })]);
  await teacher.post('/starters/technical-reports');
  const t = teacher.page;
  await t.goto('/classes');
  await t.getByRole('button', { name: 'اعمل فصل' }).click();
  await t.getByLabel('اسم الفصل').fill('المجموعة أ');
  await t.getByRole('dialog').getByLabel('المادة').selectOption({ label: 'Technical Reports' });
  await t.getByRole('dialog').getByRole('button', { name: 'اعمل فصل' }).click();
  await expect(t.getByRole('heading', { level: 1, name: 'المجموعة أ' })).toBeVisible();
  await t.getByRole('button', { name: 'اعمل كود انضمام' }).click();
  const code = (await t.getByRole('dialog').locator('p.font-mono').textContent())!.trim();
  await t.keyboard.press('Escape');
  await t.getByRole('button', { name: 'اعمل واجب', exact: true }).click();
  await t.getByLabel('اختار درس').selectOption({ index: 1 });
  await t.getByRole('button', { name: 'شوفه قبل النشر' }).click();
  await t.getByRole('dialog').getByRole('button', { name: 'انشره' }).click();
  await expect(t.getByRole('dialog')).toBeHidden();

  const s = student.page;
  await s.goto('/classes');
  await s.getByLabel('الكود').fill(code);
  await s.getByRole('button', { name: 'انضم', exact: true }).click();
  await s.getByRole('status').getByRole('button', { name: 'افتح المساحة' }).click();
  await expect(s.getByRole('heading', { level: 1 })).toContainText('الخير يا مريم');
  await s.goto('/classes');
  await s.getByRole('button', { name: /^افتحه/ }).click();
  await expect(s).toHaveURL(/study\/session/);

  // The rest of the lesson goes through the API as the same student.
  student.me = await student.get('/auth/me');
  let now = await student.get<Session>(`/study-sessions/${s.url().split('/').at(-1)}`);
  for (let i = 0; now.step !== 'summary'; i += 1) {
    const kind = now.step === 'recall' ? 'answer' : now.step === 'explain' || now.step === 'repair' ? 'ready' : 'continue';
    const answer = kind === 'answer' ? { answer: (await answerKey(now.question!.id))[now.question!.id], confidence: 3, response_ms: 8000 } : {};
    now = await student.post<Session>(`/study-sessions/${now.id}/actions`, { client_id: `w-${i}-${now.id}`.slice(0, 60), version: now.version, kind, ...answer });
  }
  await s.goto('/classes');
  await expect(s.getByText('اتسلّم')).toBeVisible();

  // A note the student wrote is theirs alone.
  await student.post('/notes', { body: 'ملاحظة خاصة جدا' });
  await t.reload();
  // On a phone a line opens first, with the numbers behind it.
  if (test.info().project.name === 'phone') { await t.getByRole('button', { name: /^مريم تجربة/ }).click(); await t.getByRole('link', { name: 'التقرير كامل' }).click(); }
  else await t.getByRole('link', { name: 'مريم تجربة' }).click();
  await expect(t.getByRole('heading', { level: 1, name: 'مريم تجربة' })).toBeVisible();
  await expect(t.getByRole('heading', { name: 'التقدير لو الامتحان النهارده' })).toBeVisible();
  await expect(t.getByText('ملاحظة خاصة جدا')).toHaveCount(0);
  await t.getByRole('link', { name: 'ارجع للفصل' }).click();
  await t.getByRole('button', { name: /^سلّم/ }).click();
  await t.getByRole('dialog').getByText('مريم تجربة').click();
  await t.getByLabel('الدرجة من ١٠٠').fill('95');
  await t.getByRole('button', { name: 'احفظ الدرجة' }).click();
  await expect.poll(async () => (await student.get<{ mine: { score: number } | null }[]>('/assignments'))[0]?.mine?.score).toBe(0.95);
});

test('an owner changes roles, a removed teacher loses access at once', async ({ browser, baseURL }) => {
  const [owner, teacher] = await Promise.all([Person.create(browser, baseURL!, { kind: 'institute', name: 'سلمى تجربة' }), Person.create(browser, baseURL!, { name: 'عمر تجربة' })]);
  const p = owner.page;
  await p.goto('/institute');
  await p.getByRole('button', { name: 'كود لمدرّس' }).click();
  const code = (await p.getByRole('dialog').locator('p.font-mono').textContent())!.trim();
  await p.keyboard.press('Escape');
  const joined = await teacher.post<{ organization: { id: string } }>('/join', { code });
  teacher.me = await teacher.post('/auth/switch', { org_id: joined.organization.id });
  expect(await teacher.refused('/institute/members')).toBe(403);
  await teacher.get('/classes');

  await p.reload();
  await p.getByLabel('الدور: عمر تجربة').selectOption('admin');
  await expect(p.getByText('الدور اتغيّر')).toBeVisible();
  await teacher.get('/institute/members');
  await p.getByRole('button', { name: 'شيله من المعهد: عمر تجربة' }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'شيله من المعهد' }).click();
  await expect(p.getByLabel('الدور: عمر تجربة')).toHaveCount(0);
  expect(await teacher.refused('/institute/members')).toBe(403);
  await expect(p.getByText('شال عضو').first()).toBeVisible();
});
