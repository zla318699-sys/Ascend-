/**
 * How a working page begins. The great scene belongs to Today and to the door of the app. Everywhere else the head is one
 * low row, and what the page is for comes right after it.
 */
import { expect } from '@playwright/test';
import { test } from './pages';

const WORK = ['library', 'lessons', 'review', 'palace', 'exams', 'plan', 'ask', 'insights', 'classes', 'mistakes', 'notes', 'studio', 'simulation', 'settings', 'study'];
/** Where the head may end, from the top of the window. The window of a phone here is 839 high, and that of a desktop 860. */
const LOWEST = { phone: 190, desktop: 132 } as Record<string, number>;

for (const name of [...WORK, 'class', 'student', 'institute']) test(`${name}: the head is low, and its name is as large as a name has to be`, async ({ people }) => {
  const teacher = people.teacherPages[name];
  const { page } = teacher ? people.teacher : people.learner;
  await page.goto(teacher ?? people.learnerPages[name]!);
  await page.waitForLoadState('networkidle');
  const head = page.locator('main header.page-head');
  await expect(head).toHaveCount(1);
  const box = (await head.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(LOWEST[test.info().project.name]!);
  const size = await head.getByRole('heading', { level: 1 }).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(size).toBeGreaterThanOrEqual(24);
  expect(size).toBeLessThanOrEqual(36);
});
