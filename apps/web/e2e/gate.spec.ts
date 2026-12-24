/** The gate before any learning module: account and installed app work on a phone. */
import { chromium, devices, expect, test, type Page } from '@playwright/test';
import { finishWelcome, register, serviceWorkerReady, signIn, signInHere } from './helpers';

test('a new learner registers, chooses a room, signs out and comes back to it', async ({ page }) => {
  const email = await register(page);
  await page.getByRole('radio', { name: /بن محمّص/ }).check({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'coffee-brown');
  await finishWelcome(page);

  await page.goto('/settings/account');
  await page.getByRole('button', { name: 'اخرج', exact: true }).click();
  await expect(page).toHaveURL(/signin/);

  await page.evaluate(() => localStorage.clear());
  await signIn(page, email);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'coffee-brown');
});

test('an expired session returns to the page it interrupted', async ({ page, context }) => {
  const email = await register(page);
  await finishWelcome(page);
  await context.clearCookies();
  await page.goto('/settings');
  await expect(page).toHaveURL(/signin/);
  await signInHere(page, email);
  await expect(page).toHaveURL(/settings/);
});

test('a page opened by its address begins at its top, and is found again where it was left', async ({ page }) => {
  await register(page);
  await finishWelcome(page, ['Switching']);
  const place = () => page.evaluate(() => Math.round(window.scrollY));
  await page.goto('/settings');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(place).toBe(600);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(400);
  expect(await place()).toBe(0);
  await page.goBack();
  await expect.poll(place).toBe(600);
  await page.reload();
  await expect.poll(place).toBe(600);
});

test('a wrong password explains itself and keeps the email', async ({ page }) => {
  await signIn(page, 'nobody@example.com');
  await expect(page.getByRole('alert')).toContainText('البريد أو كلمة السر مش مظبوطين');
  await expect(page.getByLabel('البريد الإلكتروني')).toHaveValue('nobody@example.com');
});

test('Chromium accepts the app as installable', async ({ baseURL }, info) => {
  // Test contexts are private windows, where Chromium never offers to install. Use a normal profile.
  const profile = await chromium.launchPersistentContext(info.outputPath('profile'), { ...devices['Pixel 7'], ...(info.project.use.launchOptions ?? {}) });
  try {
    const page = await profile.newPage();
    await page.goto(`${baseURL}/signin`);
    await serviceWorkerReady(page);
    const devtools = await profile.newCDPSession(page);
    const { errors } = await devtools.send('Page.getAppManifest');
    expect(errors).toEqual([]);
    const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors');
    expect(installabilityErrors).toEqual([]);
    const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
    expect(manifest).toMatchObject({ lang: 'ar', dir: 'rtl', display: 'standalone', start_url: '/' });
  } finally {
    await profile.close();
  }
});

test('the app opens offline for its owner and caches nothing personal', async ({ page, context }) => {
  await register(page);
  await finishWelcome(page);
  await serviceWorkerReady(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');

  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) for (const request of await (await caches.open(name)).keys()) urls.push(new URL(request.url).pathname);
    return urls;
  });
  expect(cached.length).toBeGreaterThan(10);
  expect(cached.filter((path) => path.startsWith('/api/'))).toEqual([]);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين');
  await expect(page.getByText('مفيش نت دلوقتي')).toBeVisible();
});

test('a server that has to wake up keeps nobody waiting', async ({ page, browser, baseURL }) => {
  await register(page);
  await finishWelcome(page, ['Switching']);
  const plan = page.getByRole('heading', { name: /^ابدأ/ });
  await expect(plan).toBeVisible();
  const me = (await (await page.request.get('/api/v1/auth/me')).json()) as { csrf_token: string };
  await page.request.patch('/api/v1/me', { headers: { Origin: baseURL!, 'X-CSRF-Token': me.csrf_token }, data: { display_name: 'سارة تجربة' } });

  // Every answer now takes six seconds, as it does on the internet after a pause. The network itself is fine.
  const sleepy = async (on: Page) => { await on.route('**/api/v1/**', async (route) => { await new Promise((done) => setTimeout(done, 6000)); await route.continue(); }); };
  await sleepy(page);
  await page.reload({ waitUntil: 'commit' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا زين', { timeout: 3000 });
  await expect(plan).toBeVisible({ timeout: 1000 });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('الخير يا سارة', { timeout: 15_000 });

  const stranger = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: baseURL!.startsWith('https://localhost') })).newPage();
  await sleepy(stranger);
  await stranger.goto('/', { waitUntil: 'commit' });
  await expect(stranger.getByRole('button', { name: 'ادخل' })).toBeVisible({ timeout: 3000 });
});

test('signing out removes what the device remembered', async ({ page, context }) => {
  await register(page);
  await finishWelcome(page);
  await serviceWorkerReady(page);
  await page.goto('/settings/account');
  await page.getByRole('button', { name: 'اخرج', exact: true }).click();
  await expect(page).toHaveURL(/signin/);
  await context.setOffline(true);
  await page.goto('/');
  await expect(page.getByText('الخير يا زين')).toHaveCount(0);
});
