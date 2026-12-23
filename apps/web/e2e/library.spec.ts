/** Files: what was uploaded is read, searched, cited by page, and removed. */
import { expect, test } from '@playwright/test';
import { fixture, Person } from './helpers';

test('a PDF becomes searchable, cites its page and opens there', async ({ browser, baseURL }) => {
  const { page } = await Person.create(browser, baseURL!);
  await page.goto('/library');
  await page.getByRole('button', { name: 'ضيف مادة' }).click();
  await page.getByLabel('اسم المادة').fill('شبكات');
  await page.getByRole('button', { name: 'ضيف', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'شبكات' })).toBeVisible();

  await page.getByRole('button', { name: 'ارفع ملف' }).click();
  await page.locator('input[type=file]').setInputFiles(fixture('guide.pdf'));
  await expect(page.getByText('جاهز', { exact: true })).toBeVisible({ timeout: 25_000 });

  // The same file again is recognised, not stored twice.
  await page.getByRole('button', { name: 'ارفع ملف' }).click();
  await page.locator('input[type=file]').setInputFiles(fixture('guide.pdf'));
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('جاهز', { exact: true })).toHaveCount(1);

  await page.getByRole('searchbox', { name: 'دوّر جوه ملفاتك' }).fill('جدول MAC');
  const hit = page.getByRole('link', { name: /صفحة/ }).first();
  await expect(hit).toBeVisible();
  const href = await hit.getAttribute('href');
  await hit.click();
  await expect(page).toHaveURL(new RegExp(`${href!.split('?')[1]}$`));
  await expect(page.locator('canvas')).toBeVisible();
  await expect.poll(() => page.locator('canvas').evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, Math.min(400, c.height));
    let dark = 0;
    for (let i = 0; i < data.length; i += 16) if (data[i]! < 120 && data[i + 3]! > 0) dark += 1;
    return dark;
  }), { message: 'the page is drawn, not blank' }).toBeGreaterThan(100);
  await page.getByRole('radio', { name: 'اقراها كنص' }).check({ force: true });
  await expect(page.locator('article')).toContainText('السويتش');
});

test('a file that is not a PDF is refused with a reason', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'تجربة' });
  const { page } = learner;
  await page.goto(`/library/${subject.id}`);
  await page.getByRole('button', { name: 'ارفع ملف' }).first().click();
  await page.locator('input[type=file]').setInputFiles({ name: 'fake.pdf', mimeType: 'application/pdf', buffer: Buffer.from('<html>not a pdf</html>') });
  await expect(page.getByText(/PDF/).last()).toBeVisible();
  expect(await learner.get<unknown[]>(`/subjects/${subject.id}/documents`)).toEqual([]);
});

test('one person cannot open the files of another', async ({ browser, baseURL }) => {
  const [owner, stranger] = await Promise.all([Person.create(browser, baseURL!), Person.create(browser, baseURL!)]);
  const subject = await owner.post<{ id: string }>('/subjects', { title: 'خاص بيا' });
  expect(await stranger.refused(`/subjects/${subject.id}`)).toBe(404);
  await stranger.page.goto(`/library/${subject.id}`);
  await expect(stranger.page.getByRole('alert')).toBeVisible();
  await stranger.page.getByRole('link', { name: 'رجوع' }).click();
  await expect(stranger.page).toHaveURL(/\/library$/);
  await expect(stranger.page.getByText('خاص بيا')).toHaveCount(0);
});

test('the concept map can be read as a list', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/starters/switching');
  const { page } = learner;
  await page.goto(`/library/${subject.id}/map`);
  await page.getByText('المفاهيم كقايمة').click();
  await page.getByRole('button', { name: /جدول MAC/ }).last().click();
  await expect(page.getByRole('heading', { name: 'جدول MAC' })).toBeVisible();
});

test('a teacher writes a question and it joins the bank', async ({ browser, baseURL }) => {
  const teacher = await Person.create(browser, baseURL!, { kind: 'teacher' });
  const subject = await teacher.post<{ id: string }>('/starters/switching');
  const { page } = teacher;
  await page.goto(`/library/${subject.id}/questions`);
  await page.getByRole('button', { name: 'اكتب سؤال' }).click();
  const dialog = page.getByRole('dialog');
  const add = dialog.getByRole('button', { name: 'ضيفه للبنك' });
  await dialog.getByLabel('السؤال', { exact: true }).fill('أنهي جهاز بيوصّل شبكتين مختلفتين؟');
  await dialog.getByLabel('السطر ١', { exact: true }).fill('الراوتر');
  await dialog.getByLabel('السطر ٢', { exact: true }).fill('الهَب');
  await expect(add).toBeDisabled();
  await dialog.getByLabel('الاختيار ١ صح').check();
  await add.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('أنهي جهاز بيوصّل شبكتين مختلفتين؟')).toBeVisible();
  // The same question again is refused with a reason.
  await page.getByRole('button', { name: 'اكتب سؤال' }).click();
  await dialog.getByLabel('السؤال', { exact: true }).fill('أنهي جهاز بيوصّل شبكتين مختلفتين؟');
  await dialog.getByLabel('السطر ١', { exact: true }).fill('الراوتر');
  await dialog.getByLabel('السطر ٢', { exact: true }).fill('الهَب');
  await dialog.getByLabel('الاختيار ١ صح').check();
  await add.click();
  await expect(dialog.getByRole('alert')).toContainText('موجود في البنك');
});

test('a folder is chosen in Google Drive, read, and let go again', async ({ browser, baseURL }) => {
  const learner = await Person.create(browser, baseURL!);
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'تجربة Drive' });
  const { page } = learner;
  // Google is not reachable from a test. The screen meets a stand-in; the server's side is proven in tests/api/test_drive.py.
  const drive = { connected: true, reading: 0, folder: null as { id: string; name: string; added: number | null } | null, taken: '' };
  const inside: Record<string, { id: string; name: string }[]> = { root: [{ id: 'lib', name: 'ASCEND' }], lib: [{ id: 'sw', name: 'Switching' }], sw: [] };
  await page.route('**/api/v1/integrations/google-drive**', async (route) => {
    const address = new URL(route.request().url());
    if (address.pathname.endsWith('/folders')) return route.fulfill({ json: inside[address.searchParams.get('parent') ?? 'root'] });
    if (route.request().method() === 'DELETE') { drive.connected = false; drive.folder = null; return route.fulfill({ status: 204 }); }
    if (drive.reading > 0 && (drive.reading -= 1) === 0 && drive.folder) drive.folder.added = 2;
    return route.fulfill({ json: { configured: true, connected: drive.connected, expired: false, reading: drive.reading > 0, folder: drive.folder } });
  });
  await page.route('**/drive-sync', async (route) => { drive.taken = (route.request().postDataJSON() as { folder_id: string }).folder_id; drive.reading = 2; drive.folder = { id: drive.taken, name: 'Switching', added: null }; return route.fulfill({ status: 202, json: { status: 'queued' } }); });

  // Google sends the person back to the subject, and the folders are already open.
  await page.goto(`/library/${subject.id}?drive=connected`);
  const dialog = page.getByRole('dialog');
  await expect(page).toHaveURL(new RegExp(`/library/${subject.id}$`));
  await dialog.getByRole('button', { name: 'ASCEND' }).click();
  await dialog.getByRole('button', { name: 'Switching' }).click();
  await expect(dialog.getByText('مفيش فولدرات جوه ده.')).toBeVisible();
  await dialog.getByRole('button', { name: 'هات ملفات «Switching»' }).click();
  await expect(dialog.getByText('بنقرا «Switching»')).toBeVisible();
  await expect(dialog.getByText('ضفنا ملفين من «Switching».')).toBeVisible();
  expect(drive.taken).toBe('sw');
  await dialog.getByRole('button', { name: 'افصل Google Drive' }).click();
  await page.getByRole('dialog', { name: 'افصل Google Drive' }).getByRole('button', { name: 'افصل Google Drive' }).click();
  await expect(dialog.getByRole('button', { name: 'وصّل Google Drive' })).toBeVisible();
});
