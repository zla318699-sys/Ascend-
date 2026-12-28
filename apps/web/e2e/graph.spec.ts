/** The map of a subject: a list where there is little room, a drawing that fits where there is more, and evidence behind every idea. */
import { expect, test, type Page } from '@playwright/test';
import { answerKey, Person } from './helpers';

test.use({ actionTimeout: 10_000 });
interface Leaf { concept_id: string; title: string; level: 'new' | 'weak' | 'growing' | 'mastered' }
interface Graph { nodes: { id: string; title: string }[]; links: { from_id: string; to_id: string; relation: string }[] }
const LEVEL = { mastered: 'متقن', growing: 'بيتحسّن', weak: 'محتاج شرح', new: 'لسه' } as const;
const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]!);
const list = (page: Page) => page.getByRole('list', { name: 'المفاهيم بالترتيب' });
const view = (page: Page, name: 'رسم' | 'قايمة') => page.getByRole('radio', { name }).check({ force: true });
const nodes = (page: Page) => page.locator('.react-flow__node');

test('there is a list for little room and a drawing that fits where there is more', async ({ browser, baseURL, isMobile }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const graph = await learner.get<Graph>(`/subjects/${subject.id}/graph`);
  const { page } = learner;
  await page.goto(`/library/${subject.id}/map`);
  if (isMobile) {
    // Every idea is there, by the step it belongs to, and none is outside the window.
    for (const n of graph.nodes) await expect(list(page).getByRole('button', { name: new RegExp(`^${n.title.replace(/[()]/g, '.')}`) }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'الأساس' })).toBeVisible();
    await expect(nodes(page)).toHaveCount(0);
    await view(page, 'رسم');
    await expect(nodes(page).first()).toBeVisible();
    // The drawing is moved inside its frame. The page itself never goes sideways.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    return;
  }
  await expect(nodes(page)).toHaveCount(graph.nodes.length);
  await page.waitForTimeout(600);
  const frame = (await page.locator('.react-flow').boundingBox())!;
  for (const box of await nodes(page).evaluateAll((all) => all.map((n) => n.getBoundingClientRect().toJSON() as DOMRect))) {
    expect(box.left).toBeGreaterThanOrEqual(frame.x - 1); expect(box.right).toBeLessThanOrEqual(frame.x + frame.width + 1);
    expect(box.top).toBeGreaterThanOrEqual(frame.y - 1); expect(box.bottom).toBeLessThanOrEqual(frame.y + frame.height + 1);
  }
  // What a line means is written down, and only the kinds that are drawn.
  const legend = page.getByRole('list', { name: 'معنى الخطوط' });
  const kinds = new Set(graph.links.map((l) => l.relation));
  await expect(legend.getByRole('listitem')).toHaveCount(kinds.size);
  if (kinds.has('prerequisite')) await expect(legend).toContainText('لازم الأول');
  await view(page, 'قايمة');
  await expect(list(page).getByRole('button', { expanded: false })).toHaveCount(graph.nodes.length);
});

test('an idea is found in Arabic without its hamza and in English, and is then the one in sight', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const { page } = learner;
  await page.goto(`/library/${subject.id}/map`);
  const box = page.getByRole('textbox', { name: 'دوّر عن مفهوم' });
  for (const [typed, title] of [['الاغراق', 'الإغراق'], ['mac', 'جدول MAC']] as const) {
    await box.fill(typed);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/concept=/);
    await expect(page.getByRole('group', { name: title, exact: true })).toContainText('لسه ما جاوبتش عليه');
    await page.keyboard.press('Escape');
  }
  await box.fill('حاجة مش موجودة');
  await expect(page.getByText('مفيش مفهوم بالاسم ده في المادة')).toBeVisible();
});

test('a filter shows what the answers say, in words and not by colour alone', async ({ browser, baseURL }) => {
  test.setTimeout(80_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const recent: string[] = [];
  for (let n = 0; n < 6; n += 1) {
    const { question } = await learner.post<{ question: { id: string } }>('/practice/next', { subject_id: subject.id, recent });
    recent.push(question.id);
    await learner.post('/practice/answers', { question_id: question.id, client_id: `map-${n}-${question.id}`.slice(0, 60), answer: n % 2 ? (await answerKey(question.id))[question.id] : { text: 'كلام تاني' }, confidence: 2 });
  }
  const { leaves } = await learner.get<{ leaves: Leaf[] }>(`/subjects/${subject.id}/plant`);
  const { page } = learner;
  await page.goto(`/library/${subject.id}/map`);
  await view(page, 'قايمة');
  for (const level of ['weak', 'growing', 'new'] as const) {
    const those = leaves.filter((l) => l.level === level);
    if (those.length === 0) continue;
    await page.getByRole('group', { name: 'ورّيني' }).getByRole('button', { name: `${LEVEL[level]} ${digits(those.length)}` }).click();
    // Two states may hold as many ideas, so the number alone would be true of the list before the press as well.
    await expect.poll(async () => (await list(page).getByRole('button').allInnerTexts()).filter((row) => !row.includes(LEVEL[level]!))).toEqual([]);
    await expect(list(page).getByRole('button', { expanded: false })).toHaveCount(those.length);
  }
  // On the drawing the others step back and stay where they are.
  await view(page, 'رسم');
  await expect.poll(() => nodes(page).evaluateAll((all) => all.filter((n) => Number(getComputedStyle(n).opacity) > 0.9).length)).toBe(leaves.filter((l) => l.level === 'new').length);
});

test('behind an idea are its answers, its lesson, and the page of the file', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات ٢' });
  await learner.upload(subject.id, 'guide.pdf', 'study_guide', 'ملزمة السويتش');
  const graph = await learner.get<Graph>(`/subjects/${subject.id}/graph`);
  const { page } = learner;
  const link = graph.links.find((l) => l.relation === 'prerequisite');
  const one = graph.nodes.find((n) => n.id === (link?.to_id ?? graph.nodes[0]!.id))!;
  await page.goto(`/library/${subject.id}/map?concept=${one.id}`);
  const behind = page.getByRole('group', { name: one.title, exact: true });
  await expect(behind).toContainText('بيتشرح في');
  await expect(behind.getByRole('link', { name: /ملزمة السويتش/ })).toHaveAttribute('href', /\/read\/.+\?page=\d+/);
  if (link) {
    // From one idea to what it stands on, without leaving the map.
    const below = graph.nodes.find((n) => n.id === link.from_id)!;
    await behind.getByRole('button', { name: new RegExp(`^${below.title.replace(/[()]/g, '.')}`) }).click();
    await expect(page).toHaveURL(new RegExp(`concept=${below.id}`));
    await expect(page.getByRole('group', { name: below.title, exact: true })).toBeVisible();
  }
});
