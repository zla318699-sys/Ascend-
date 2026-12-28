/**
 * Words that lie on a photograph, or beside one. axe says nothing about them, because it does not look at the picture. The
 * looks of glass write in light ink for the dark page that they are made for, and these photographs are light by day.
 */
import { expect, test } from '@playwright/test';
import { Person, withDueCards } from './helpers';
import { faint, wrong } from './looked';

const LOOKS = [['botanical', 'light'], ['botanical', 'dark'], ['glass', 'light'], ['spatial', 'light'], ['liquid', 'light']] as const;

test('the lab and the sheet of a card can be read by day and by night, and in the looks that are made of glass', async ({ browser, baseURL }) => {
  test.setTimeout(100_000);
  const learner = await Person.create(browser, baseURL!, { still: true });
  await withDueCards(learner);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const lessons = await learner.get<{ id: string; title: string }[]>(`/subjects/${subject.id}/lessons`);
  const session = await learner.post<{ id: string }>(`/lessons/${lessons.find((l) => l.title.includes('STP'))!.id}/sessions`);
  const { page } = learner;
  const settled = async () => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(500); };
  const found: string[] = [];
  for (const [style, mode] of LOOKS) {
    const look = `${style} ${mode}`;
    // Beside the base look, whose colours are held to the owner's measure, the others are held to the one of WCAG.
    const least = style === 'botanical' ? 5.5 : 4.5;
    await learner.patch('/me/preferences', { style, mode });
    await page.goto(`/study/session/${session.id}`);
    await expect(page.locator('html')).toHaveAttribute('data-style', style);
    await page.getByRole('button', { name: 'شغّل STP' }).click();
    await expect(page.locator('.stp-stop')).toBeVisible();
    await settled();
    found.push(...(await faint(page, '.stp-room', least)).map((what) => `${look}, the lab: ${what}`), ...(await wrong(page)).map((what) => `${look}, the lab: ${what}`));
    await page.goto('/review');
    await expect(page.getByRole('button', { name: 'مش فاكر' })).toBeVisible();
    await settled();
    // The navigation stands on the same table.
    found.push(...(await faint(page, '.desk', least)).map((what) => `${look}, the card: ${what}`), ...(await faint(page, 'nav, aside', 4.5)).map((what) => `${look}, beside the card: ${what}`), ...(await wrong(page)).map((what) => `${look}, the card: ${what}`));
  }
  expect(found).toEqual([]);
});

test('the measure of words on a picture is not blind', async ({ page }) => {
  const half = 'linear-gradient(90deg, #F2EFE4 50%, #22362B 50%)';
  await page.setContent(`<body style="margin:0;background:${half}"><p style="font:16px sans-serif;color:#22362B;margin:20px 30px;width:200px">on the light half</p><p style="font:16px sans-serif;color:#22362B;position:absolute;left:75%;top:80px">on the dark half</p></body>`);
  expect((await faint(page, 'body')).map((what) => /"(.*)"/.exec(what)![1])).toEqual(['on the dark half']);
});
