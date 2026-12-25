/** The week: what every day has room for, in words; what was missed and where it could go; and a way back from every move. */
import { expect, test, type Page } from '@playwright/test';
import { passTime, Person } from './helpers';

test.use({ actionTimeout: 10_000 });
interface Block { id: string; day: string; start_minute: number; minutes: number; kind: string; status: string; locked: boolean; title: string }
interface Plan { today: string; days: { day: string; free_minutes: number; blocks: Block[]; gaps: { start_minute: number }[] }[]; behind: Block[] }
const cell = (page: Page, day: string) => page.locator(`[data-day="${day}"]`);
const plan = (learner: Person) => learner.get<Plan>('/plan?days=14');
const everyDay = (start: number, end: number) => Array.from({ length: 7 }, (_, weekday) => ({ weekday, start_minute: start, end_minute: end }));
const weekday = (day: string) => (new Date(`${day}T12:00`).getDay() + 6) % 7;

test('every day says what is free, what is planned and what is left', async ({ browser, baseURL, isMobile }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات ٢' });
  const days = (await plan(learner)).days.map((d) => d.day);
  // Two hours every day, a quarter of an hour on the fourth, and the third is a day off.
  await learner.put('/availability', { windows: everyDay(1020, 1140).filter((w) => w.weekday !== weekday(days[3]!)).map((w) => (w.weekday === weekday(days[4]!) ? { ...w, end_minute: 1035 } : w)) });
  const at = (day: string, start_minute: number, minutes: number) => learner.post('/plan/blocks', { kind: 'practice', subject_id: subject.id, day, start_minute, minutes });
  await at(days[2]!, 1050, 30);
  await at(days[4]!, 480, 60);
  await learner.post('/milestones', { subject_id: subject.id, title: 'نهائي الشبكات', day: days[5] });
  const { page } = learner;
  await page.goto('/plan');
  await expect(cell(page, days[1]!)).toContainText('فاضل ساعتين');
  await expect(cell(page, days[2]!)).toContainText('متخطط ٣٠ دقيقة');
  await expect(cell(page, days[2]!)).toContainText('فاضل ١:٣٠');
  await expect(cell(page, days[3]!)).toContainText('مفيش وقت مذاكرة');
  await expect(cell(page, days[5]!)).toContainText('نهائي الشبكات');
  // One hour by hand on a day that has a quarter of an hour: it is there, and it says that it is outside.
  await cell(page, days[4]!).click();
  await expect(page.getByText('ساعة منهم برّه مواعيدك')).toBeVisible();
  if (isMobile) {
    // An agenda: each day opens where it stands, and today is open from the start.
    await expect(cell(page, days[0]!)).toHaveAttribute('aria-expanded', 'true');
    await expect(cell(page, days[4]!)).toHaveAttribute('aria-expanded', 'true');
    return;
  }
  // One stop for the Tab key, and the arrows go through the days the way they are read.
  await cell(page, days[0]!).click();
  await page.keyboard.press('ArrowLeft');
  await expect(cell(page, days[1]!)).toBeFocused();
  await expect(cell(page, days[1]!)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(cell(page, days[6]!)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(cell(page, days[5]!)).toBeFocused();
  await page.keyboard.press('Home');
  await expect(cell(page, days[0]!)).toBeFocused();
  await expect(page.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);
});

test('what was missed is offered a place, moves only when that is accepted, and can go back', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  await learner.put('/availability', { windows: everyDay(9 * 60, 23 * 60 + 50) });
  await learner.post('/plan/rebuild');
  const lessons = (await plan(learner)).days.flatMap((d) => d.blocks).filter((b) => b.kind === 'learn').slice(0, 3);
  for (const [i, back] of [3, 2, 1].entries()) await passTime(learner, 'update plan_blocks set day = day - (day - current_date) - cast(:back as int) where user_id = :u and id = cast(:id as uuid)', { back, id: lessons[i]!.id });
  const before = await plan(learner);
  expect(before.behind).toHaveLength(3);
  const { page } = learner;
  await page.goto('/plan');
  const offer = page.getByRole('region', { name: 'فاتتك ٣ جلسات' });
  const rows = offer.getByRole('listitem');
  await expect(rows).toHaveCount(3);
  // From where, to where, why there, and what that does to the day.
  await expect(rows.first()).toContainText(/كانت .+، تبقى /);
  await expect(offer).toContainText('أول وقت فاضي يكفيها');
  await expect(offer).toContainText(/اليوم يبقى متخطط فيه .+ من/);
  expect(await plan(learner)).toEqual(before);
  await rows.first().getByRole('checkbox').uncheck({ force: true });
  await offer.getByRole('button', { name: 'انقل الجلستين' }).click();
  await expect(page.getByText('اتنقلت جلستين')).toBeVisible();
  const after = await plan(learner);
  expect(after.behind.map((b) => b.id)).toEqual([lessons[0]!.id]);
  // Nothing else has moved.
  const places = (p: Plan) => p.days.flatMap((d) => d.blocks).map((b) => `${b.id} ${b.day} ${b.start_minute}`);
  expect(places(after)).toEqual(expect.arrayContaining(places(before)));
  await page.getByRole('button', { name: 'رجّع' }).click();
  await expect.poll(() => plan(learner)).toEqual(before);
  await expect(offer).toBeVisible();
});

test('a block moves to a time that is free, and back again', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.post('/starters/switching');
  await learner.put('/availability', { windows: everyDay(9 * 60, 23 * 60 + 50) });
  await learner.post('/plan/rebuild');
  const before = await plan(learner);
  const block = before.days.slice(0, 7).flatMap((d) => d.blocks).find((b) => b.kind === 'learn')!;
  const { page } = learner;
  await page.goto('/plan');
  // Today is open from the start.
  if (block.day !== before.today) await cell(page, block.day).click();
  await page.getByRole('button', { name: `عدّل: درس: ${block.title}` }).first().click();
  const dialog = page.getByRole('dialog');
  const free = dialog.getByRole('group', { name: 'أوقات فاضية تكفيها' }).getByRole('button');
  expect(await free.count()).toBeGreaterThan(2);
  await free.last().click();
  await expect(free.last()).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'انقلها' }).click();
  await expect(dialog).toBeHidden();
  const moved = (await plan(learner)).days.flatMap((d) => d.blocks).find((b) => b.id === block.id)!;
  expect([moved.day, moved.start_minute]).not.toEqual([block.day, block.start_minute]);
  expect(moved.locked).toBe(true);
  await page.getByRole('button', { name: 'رجّع' }).click();
  await expect.poll(async () => (await plan(learner)).days.flatMap((d) => d.blocks).find((b) => b.id === block.id)).toEqual(block);
  // Outside the hours is allowed, because it is the learner's own day, and it is said.
  await page.getByRole('button', { name: /^عدّل/ }).first().click();
  await dialog.getByLabel('الساعة').fill('04:30');
  await expect(dialog.getByText('الوقت ده برّه مواعيد مذاكرتك')).toBeVisible();
});

test('the focus clock offers the length from the settings', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  await learner.patch('/me/preferences', { block_minutes: 30 });
  const { page } = learner;
  await page.goto('/plan');
  const lengths = page.getByRole('group', { name: 'المدة' }).getByRole('radio');
  await expect(lengths).toHaveCount(4);
  await expect(page.getByRole('radio', { name: '٣٠' })).toBeChecked();
});
