/** Every page against axe, in the six rooms by day and by night, in both directions. */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { test } from './pages';

const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const LEARNER = ['today', 'study', 'session', 'computer', 'practice', 'library', 'lessons', 'patterns', 'map', 'bank', 'review', 'palace', 'exams', 'result', 'plan', 'ask', 'talk', 'insights', 'classes', 'settings', 'settings-study', 'settings-account', 'settings-data', 'missing', 'mistakes', 'notes', 'note', 'report', 'focus', 'studio', 'simulation', 'code', 'lab', 'readiness'];
const TEACHER = ['teacher-classes', 'class', 'student', 'institute'];

// React Flow's own attribution link is third-party chrome and must stay as it is.
const axe = (page: Page) => new AxeBuilder({ page: page as never }).exclude('.react-flow__attribution');

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  // Charts come when they are about to be seen, so the whole page is walked through before anything is judged.
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 60)); } scrollTo(0, 0); });
  await expect(page.locator('.breathe')).toHaveCount(0);
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
}

/** The full rule set once, because structure is the same in every room, then contrast in each of the twelve looks. */
async function problems(page: Page, path: string, rooms = ROOMS) {
  await open(page, path);
  const found: string[] = [];
  const { violations } = await axe(page).withTags(TAGS).analyze();
  for (const v of violations) found.push(`${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`);
  for (const room of rooms) for (const mode of ['light', 'dark']) {
    // Colours are attributes on <html>, so a new look needs no reload.
    await page.evaluate(([r, m]) => { document.documentElement.dataset.theme = r!; document.documentElement.dataset.mode = m!; }, [room, mode]);
    const contrast = await axe(page).withRules(['color-contrast']).analyze();
    for (const v of contrast.violations) for (const n of v.nodes.slice(0, 4)) found.push(`${room} ${mode}: ${n.target.join(' ')} ${n.any[0]?.message.slice(0, 150) ?? ''}`);
  }
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (extra > 0) found.push(`scrolls sideways by ${extra}px`);
  return found;
}

for (const name of LEARNER) test(`learner: ${name}`, async ({ people }) => { expect(await problems(people.learner.page, people.learnerPages[name]!)).toEqual([]); });
for (const name of TEACHER) test(`teacher: ${name}`, async ({ people }) => { expect(await problems(people.teacher.page, people.teacherPages[name]!)).toEqual([]); });
for (const path of ['/signin', '/register', '/recover']) test(`guest: ${path}`, async ({ page }) => { expect(await problems(page, path)).toEqual([]); });

test('the same pages in English, left to right', async ({ people }) => {
  const { page } = people.pupil;
  await people.pupil.patch('/me/preferences', { locale: 'en' });
  for (const path of ['/', '/study', '/library', '/exams', '/plan', '/insights', '/settings/study']) {
    expect(await problems(page, path, []), path).toEqual([]);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  }
});

const STYLES = ['glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism'];
test('the eight other styles keep every word readable, by day and by night', async ({ people }) => {
  test.setTimeout(120_000);
  const { page } = people.learner;
  const found: string[] = [];
  for (const path of ['/', people.learnerPages.simulation!, people.learnerPages.note!, '/plan']) {
    await open(page, path);
    for (const style of STYLES) for (const mode of ['light', 'dark']) {
      await page.evaluate(([s, m]) => { document.documentElement.dataset.style = s!; document.documentElement.dataset.mode = m!; }, [style, mode]);
      const { violations } = await axe(page).withRules(['color-contrast']).analyze();
      for (const v of violations) for (const n of v.nodes.slice(0, 3)) found.push(`${path} ${style} ${mode}: ${n.target.join(' ')} ${n.any[0]?.message.slice(0, 150) ?? ''}`);
    }
  }
  expect(found).toEqual([]);
});

test('search, open and with results', async ({ people }) => {
  const { page } = people.learner;
  await open(page, '/');
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByRole('combobox')).toBeFocused();
  const inside = async () => { const { violations } = await axe(page).include('dialog[open]').withTags(TAGS).analyze(); return violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`); };
  expect(await inside()).toEqual([]);
  await page.getByRole('combobox').fill('STP');
  await expect(page.getByRole('option').nth(2)).toBeVisible();
  for (const mode of ['light', 'dark']) { await page.evaluate((m) => { document.documentElement.dataset.mode = m; }, mode); expect(await inside(), mode).toEqual([]); }
  await page.keyboard.press('Escape');
});

test('writing a question and choosing a Drive folder, inside their dialogs', async ({ people }) => {
  const { page } = people.learner;
  await page.route('**/api/v1/integrations/google-drive**', (route) => route.fulfill({ json: route.request().url().includes('/folders') ? [{ id: 'a', name: 'ASCEND' }, { id: 'b', name: 'صور' }] : { configured: true, connected: true, expired: false, reading: false, folder: null } }));
  const inDialog = async () => { const { violations } = await axe(page).include('dialog[open]').withTags(TAGS).analyze(); return violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`); };
  await open(page, people.learnerPages.bank!);
  await page.getByRole('button', { name: 'اكتب سؤال' }).click();
  for (const kind of ['choice', 'multi', 'boolean', 'cloze', 'numeric', 'short', 'order']) {
    await page.getByLabel('نوع السؤال').selectOption(kind);
    expect(await inDialog(), kind).toEqual([]);
  }
  await open(page, `${people.learnerPages.bank!.replace('/questions', '')}?drive=connected`);
  await expect(page.getByRole('dialog').getByRole('button', { name: 'ASCEND' })).toBeVisible();
  expect(await inDialog()).toEqual([]);
  await page.unroute('**/api/v1/integrations/google-drive**');
});
