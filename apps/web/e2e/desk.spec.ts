/** The two sides of a class: what a learner has to do next, and what a teacher decides with. */
import { readFile } from 'node:fs/promises';
import { expect, test, type Browser } from '@playwright/test';
import { passTime, Person, register } from './helpers';

interface Room { id: string }
interface Work { id: string; title: string }
type Lesson = { id: string; title: string };

/** A teacher with a class of three: one is fine, one has work that is overdue, one has been away. */
async function desk(browser: Browser, baseURL: string) {
  const teacher = await Person.create(browser, baseURL, { kind: 'teacher', name: 'عمر تجربة' });
  const subject = await teacher.post<Room>('/starters/technical-reports');
  const [lesson] = await teacher.get<Lesson[]>(`/subjects/${subject.id}/lessons`);
  const room = await teacher.post<Room>('/classes', { name: 'المجموعة أ', subject_id: subject.id });
  const { code } = await teacher.post<{ code: string }>(`/classes/${room.id}/codes`);
  const people: Record<string, Person> = {};
  for (const name of ['مريم تجربة', 'سيف تجربة', 'نور تجربة']) {
    const person = await Person.create(browser, baseURL, { name });
    const joined = await person.post<{ organization: { id: string } }>('/join', { code });
    person.me = await person.post('/auth/switch', { org_id: joined.organization.id });
    people[name.split(' ')[0]!] = person;
  }
  // Nour came three weeks ago and has not studied since.
  await passTime(people.نور!, "update enrollments set joined_at = now() - interval '21 days' where user_id = :u");
  const give = (title: string, due_at: string | null = null) => teacher.post<Work>(`/classes/${room.id}/assignments`, { kind: 'lesson', title, lesson_id: lesson!.id, due_at });
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
  return { teacher, room, lesson: lesson!, people, give, day, titles: async (who: Person) => (await who.get<Work[]>('/assignments')).map((w) => w.title) };
}

test('a learner without a class types the code where they are, and sees whose space is whose', async ({ browser, baseURL }) => {
  const teacher = await Person.create(browser, baseURL!, { kind: 'institute', name: 'مدير تجربة' });
  const { code } = await teacher.post<{ code: string }>('/institute/codes', { role: 'student' });
  const learner = await Person.create(browser, baseURL!);
  const { page } = learner;
  // The list of classes comes late. The field may wait for it, but what was typed into it is not lost.
  await page.route('**/api/v1/classes', async (route) => { await new Promise((done) => setTimeout(done, 900)); await route.continue(); }, { times: 1 });
  await page.goto('/classes');
  await page.getByLabel('الكود').fill('ABCD');
  await page.waitForLoadState('networkidle');
  await expect(page.getByLabel('الكود')).toHaveValue('ABCD');
  const spaces = page.getByRole('region', { name: 'مساحاتك' });
  await expect(spaces.getByRole('listitem')).toHaveCount(1);
  await expect(spaces.getByRole('listitem').filter({ hasText: 'مساحتي الشخصية' })).toContainText('إنت هنا');
  // Making a class is a teacher's, so nobody else is shown it.
  await expect(page.getByRole('button', { name: 'اعمل فصل' })).toHaveCount(0);
  await expect(page.getByLabel('الكود')).toHaveCount(1);
  await page.getByLabel('الكود').fill('ZZZZ-ZZZZ');
  await page.getByRole('button', { name: 'انضم', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  expect((await learner.get<{ memberships: unknown[] }>('/auth/me')).memberships).toHaveLength(1);
  await page.getByLabel('الكود').fill(code);
  await page.getByLabel('الكود').press('Enter');
  await expect(page.getByText('انضميت لـ')).toBeVisible();
  await expect(spaces.getByRole('listitem')).toHaveCount(2);
  await spaces.getByRole('button', { name: 'افتح المساحة: معهد تجريبي' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/classes');
  await expect(spaces.getByRole('listitem').filter({ hasText: 'معهد تجريبي' })).toContainText(/طالب.*إنت هنا/s);
});

test('a learner sees first what is due first', async ({ browser, baseURL }) => {
  test.setTimeout(70_000);
  const { teacher, give, day, people } = await desk(browser, baseURL!);
  for (const [title, due] of [['بعد أسبوع', day(7)], ['بكرة', day(1)], ['من غير ميعاد', null]] as const) await teacher.post(`/assignments/${(await give(title, due)).id}/publish`);
  await give('مسودة محدش يشوفها', day(1));
  const { page } = people.مريم!;
  await page.goto('/classes');
  const next = page.locator('.tile').filter({ has: page.getByRole('heading', { name: 'أقرب واجب' }) });
  await expect(next).toContainText('بكرة');
  await expect(page.getByText('مسودة محدش يشوفها')).toHaveCount(0);
  // Classmates are nobody's business.
  for (const name of ['سيف', 'نور']) await expect(page.getByText(name)).toHaveCount(0);
  await next.getByRole('button', { name: /^افتحه/ }).click();
  await expect(page).toHaveURL(/study\/session/);
});

test('the desk says who needs help and why, and everybody is one press away', async ({ browser, baseURL }) => {
  test.setTimeout(70_000);
  const { teacher, room, give, day } = await desk(browser, baseURL!);
  const { page } = teacher;
  await page.goto(`/classes/${room.id}`);
  const help = page.getByRole('radio', { name: 'محتاجين مساعدة (١)' });
  await expect(help).toBeChecked();
  const main = page.getByRole('main');
  await expect(main.getByText('نور تجربة')).toBeVisible();
  await expect(main.getByText('من غير أي مذاكرة')).toBeVisible();
  await expect(main.getByText('مريم تجربة')).toHaveCount(0);
  await page.getByRole('radio', { name: 'كلهم (٣)' }).check({ force: true });
  await expect(main.getByText('مريم تجربة')).toBeVisible();
  // Overdue work is a reason for everybody who did not hand it in, and says how much.
  await teacher.post(`/assignments/${(await give('فات ميعاده', day(-1))).id}/publish`);
  await page.reload();
  await expect(page.getByRole('radio', { name: 'محتاجين مساعدة (٣)' })).toBeChecked();
  await expect(main.getByText('واجب ناقص').first()).toBeVisible();
  // From a line to the whole report of one learner.
  if (test.info().project.name === 'phone') { await page.getByRole('button', { name: /نور تجربة/ }).click(); await page.getByRole('link', { name: 'التقرير كامل' }).click(); }
  else await page.getByRole('link', { name: 'نور تجربة' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'نور تجربة' })).toBeVisible();
});

test('work is seen as a learner will see it before it goes out, and can be changed or thrown away until then', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const { teacher, room, people, titles } = await desk(browser, baseURL!);
  const { page } = teacher;
  await page.goto(`/classes/${room.id}`);
  await page.getByRole('button', { name: 'اعمل واجب', exact: true }).click();
  await page.getByLabel('اختار درس').selectOption({ index: 1 });
  await page.getByLabel(/^عنوان الواجب/).fill('واجب الأسبوع');
  await page.getByRole('button', { name: 'شوفه قبل النشر' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'كده هيشوفه الطالب' })).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'واجب الأسبوع' })).toBeVisible();
  await expect(dialog.getByText('هيوصل لـ ٣ طلاب')).toBeVisible();
  // Closing it leaves a draft, which no learner sees.
  await page.keyboard.press('Escape');
  await expect(page.getByText('مسودة', { exact: true })).toBeVisible();
  expect(await titles(people.مريم!)).toEqual([]);
  await page.getByRole('button', { name: 'شوفها وانشرها: واجب الأسبوع' }).click();
  await dialog.getByRole('button', { name: 'عدّله' }).click();
  await dialog.getByLabel('عنوان الواجب').fill('واجب الأسبوع التاني');
  await dialog.getByRole('button', { name: 'احفظ التعديل' }).click();
  await expect(dialog.getByRole('heading', { name: 'واجب الأسبوع التاني' })).toBeVisible();
  await dialog.getByRole('button', { name: 'انشره' }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(() => titles(people.مريم!)).toEqual(['واجب الأسبوع التاني']);
  // A draft that is thrown away asks first.
  await page.getByRole('button', { name: 'اعمل واجب', exact: true }).click();
  await page.getByLabel('اختار درس').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'احفظه مسودة' }).click();
  await page.getByRole('button', { name: /^شوفها وانشرها/ }).click();
  await dialog.getByRole('button', { name: 'امسح المسودة' }).click();
  await expect(dialog.getByText('مفيش طالب شافها')).toBeVisible();
  await dialog.getByRole('button', { name: 'امسح', exact: true }).click();
  await expect(page.getByRole('button', { name: /^شوفها وانشرها/ })).toHaveCount(0);
});

test('the report goes out as a table of names and numbers, and a code says how long it works', async ({ browser, baseURL }) => {
  test.setTimeout(70_000);
  const { teacher, room, people } = await desk(browser, baseURL!);
  const { page } = teacher;
  await page.goto(`/classes/${room.id}`);
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'نزّل التقرير' }).click()]);
  const told = await readFile((await file.path())!, 'utf8');
  expect(file.suggestedFilename()).toMatch(/^class-.*\.csv$/);
  for (const name of ['مريم تجربة', 'سيف تجربة', 'نور تجربة']) expect(told).toContain(name);
  expect(told).not.toContain('@');
  const invite = page.getByRole('region', { name: 'دعوة الطلاب' });
  await expect(invite).toContainText('فيه كود شغّال لحد');
  await expect(invite).toContainText('لسه يدخّل ٥٧ طالب');
  await invite.getByRole('button', { name: 'وقّف كل الأكواد' }).click();
  await expect(invite).toContainText('مفيش كود شغّال');
  expect(await people.مريم!.refused(`/classes/${room.id}/report.csv`)).toBe(403);
});

test('whoever teaches is not asked for hours to study in, and ends where a class begins', async ({ page }) => {
  await register(page, undefined, 'مدرّس');
  await page.getByRole('button', { name: 'كمّل' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'المادة اللي بتدرّسها' })).toBeVisible();
  await page.getByRole('button', { name: 'عدّي دلوقتي' }).click();
  await expect(page).toHaveURL(/\/classes$/);
  await expect(page.getByText('اعمل فصل واختار مادته.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'اعمل فصل' })).toBeVisible();
});
