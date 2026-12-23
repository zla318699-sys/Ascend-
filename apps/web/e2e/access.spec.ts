/** Every page against axe, in the six rooms by day and by night, in both directions. */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { test } from './pages';

const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const LEARNER = ['today', 'study', 'session', 'practice', 'library', 'lessons', 'patterns', 'map', 'bank', 'review', 'palace', 'exams', 'result', 'plan', 'ask', 'talk', 'insights', 'classes', 'settings', 'settings-study', 'settings-account', 'settings-data', 'missing'];
const TEACHER = ['teacher-classes', 'class', 'student', 'institute'];

// React Flow's own attribution link is third-party chrome and must stay as it is.
const axe = (page: Page) => new AxeBuilder({ page: page as never }).exclude('.react-flow__attribution');

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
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
