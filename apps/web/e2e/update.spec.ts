/** Another version is published while the app is open, and the page that is asked for next has lost its code. */
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test as base } from '@playwright/test';
import { fixture, Person, serviceWorkerReady } from './helpers';

interface Door { url: string; publish: (gone: RegExp) => void }
/**
 * The server behind a door of its own. After `publish` the worker's file has other bytes, and the code whose name fits
 * is gone, until the new worker is in charge and says so. A route of Playwright would not do: the browser looks for a
 * newer worker by itself, where no route is asked.
 */
const test = base.extend<{ door: Door }>({
  door: async ({ baseURL }, lend) => {
    let gone: RegExp | null = null, published = false;
    const real = new URL(baseURL!);
    const server: Server = createServer((ask, answer) => {
      const path = ask.url!;
      if (path === '/in-charge') { gone = null; answer.end(); return; }
      if (gone?.test(path)) { answer.writeHead(404).end(); return; }
      if (published && path === '/sw.js') {
        void fetch(new URL(path, real)).then((r) => r.text()).then((worker) => answer
          .writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-cache' })
          .end(`${worker}\nself.addEventListener('activate', (e) => e.waitUntil(fetch('/in-charge')));`));
        return;
      }
      const headers = { ...ask.headers, host: real.host, ...(ask.headers.origin ? { origin: real.origin } : {}) };
      const onward = request(new URL(path, real), { method: ask.method, headers }, (found) => { answer.writeHead(found.statusCode!, found.headers); found.pipe(answer); });
      onward.on('error', () => answer.destroy());
      ask.pipe(onward);
    });
    await new Promise<void>((done) => server.listen(0, done));
    await lend({ url: `http://localhost:${(server.address() as AddressInfo).port}`, publish: (what) => { gone = what; published = true; } });
    server.closeAllConnections();
    server.close();
  },
});

const FELL = 'الصفحة دي وقعت';

test('a page whose code is gone opens at the next try, with the new version', async ({ browser, door }) => {
  const learner = await Person.create(browser, door.url);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/subjects', { title: 'شبكات' });
  await page.goto(`/library/${subject.id}`);
  await page.getByRole('button', { name: 'ارفع ملف' }).first().click();
  await page.locator('input[type=file]').setInputFiles(fixture('guide.pdf'));
  await expect(page.getByText(/^جاهز/)).toBeVisible({ timeout: 25_000 });
  await serviceWorkerReady(page);
  door.publish(/^\/assets\/pdf-page-.*\.js$/);
  // A file opens beside the list, and its printed page is drawn by code of its own.
  await page.getByRole('main').getByRole('button', { name: /guide/ }).or(page.getByRole('main').getByRole('link', { name: /guide/ })).first().click();
  await expect(page.getByRole('heading', { name: FELL })).toBeVisible();
  await expect(page.getByRole('link', { name: 'روح لليوم' })).toBeVisible();
  await page.getByRole('button', { name: 'جرّب تاني' }).click();
  await expect(page.locator('canvas')).toBeVisible({ timeout: 20_000 });
});

test('a page that falls leaves the bars and the notice of the new version in their places', async ({ browser, door }) => {
  const learner = await Person.create(browser, door.url);
  const { page } = learner;
  const subject = await learner.post<{ id: string }>('/starters/switching');
  await page.goto(`/library/${subject.id}`);
  await serviceWorkerReady(page);
  door.publish(/^\/assets\/graph-.*\.js$/);
  const map = page.getByRole('main').getByRole('link', { name: 'الخريطة' });
  await map.click();
  // A phone begins with the list, and draws when it is asked to.
  if (test.info().project.name === 'phone') await page.getByRole('radio', { name: 'رسم' }).check({ force: true });
  await expect(page.getByRole('heading', { name: FELL })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'التنقل الأساسي' }).filter({ visible: true })).toBeVisible();
  // The browser looks by itself after a page was opened, and every hour. Not to wait for it here.
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
  await page.getByRole('button', { name: 'حدّث دلوقتي' }).click();
  await expect(map).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.react-flow')).toBeVisible({ timeout: 20_000 });
});
