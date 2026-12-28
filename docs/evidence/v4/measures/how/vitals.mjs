// Speed as the browser itself reports it, both versions alike: a Pixel 7 screen, a processor four times slower, slow 4G.
// node vitals.mjs <port> <cold|warm|back> [runs] : one line of JSON for each load.
import { createRequire } from 'node:module'; const { chromium, devices } = createRequire(new URL('../../../../../apps/web/', import.meta.url))('@playwright/test');
const [port, part, runs = '7'] = process.argv.slice(2), B = `http://localhost:${port}`; const NET = { latency: 150 * 3.75, downloadThroughput: 1.6e6 / 8 * 0.9, uploadThroughput: 750e3 / 8 * 0.9 };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const watch = () => {
  const v = (window.__v = { lcp: 0, el: '', cls: 0, whole: 0, can: 0 });
  const look = () => {
    const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top < innerHeight && r.bottom > 0; };
    // Whole: the page of the app has its heading, and nothing in the window is still waiting. Can be used: the button or field that the page is for is there and enabled.
    if (!v.whole && [...document.querySelectorAll('#root :is(h1, h2)')].some(shown) && !document.documentElement.hasAttribute('data-first') && ![...document.querySelectorAll('.breathe')].some(shown)) v.whole = Math.round(performance.now());
    if (!v.can && [...document.querySelectorAll('#root main input[type=email], #main :is(button:enabled, a[href], input:not([type=radio]), textarea, select)')].some(shown)) v.can = Math.round(performance.now());
    if (!v.whole || !v.can) requestAnimationFrame(look);
  }; requestAnimationFrame(look);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { v.lcp = Math.round(e.startTime); v.el = `${e.element?.tagName ?? ''} ${(e.url || e.element?.textContent || '').split('/').pop().slice(0, 24)}`; } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
};
const make = async () => { const c = await browser.newContext({ ...devices['Pixel 7'], locale: 'ar-EG', timezoneId: 'Africa/Cairo', baseURL: B }); await c.addInitScript(watch); return c; };
const slow = async (page) => { const cdp = await page.context().newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NET }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); };
const read = async (page, name) => { await page.waitForFunction(() => window.__v?.whole > 0, null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(900); const v = await page.evaluate(() => ({ ...__v, cls: Number(__v.cls.toFixed(4)), fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0) })); console.log(JSON.stringify({ port, part, name, ...v })); };
if (part === 'cold') for (let i = 0; i < Number(runs); i += 1) { const c = await make(); const page = await c.newPage(); await slow(page); await page.goto('/signin'); await read(page, 'sign-in, first visit ever'); await c.close(); }
else {
  const c = await make(); await c.request.post('/api/v1/auth/login', { headers: { Origin: B }, data: { email: process.env.ASCEND_EMAIL, password: process.env.ASCEND_PASSWORD } });
  const page = await c.newPage(); await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000);
  const get = async (p) => (await c.request.get(`/api/v1${p}`)).json(); const sw = (await get('/subjects')).find((s) => /Switching/.test(s.title)); const open = (await get(`/subjects/${sw.id}/lessons`)).find((l) => l.status === 'active' && l.session_id);
  await slow(page);
  const pages = part === 'warm' ? [['today', '/'], ['lesson', `/study/session/${open?.session_id}`]] : [['study', '/study'], ['library', '/library'], ['review', '/review'], ['exams', '/exams'], ['plan', '/plan'], ['ask', '/ask'], ['your level', '/insights'], ['lessons', `/library/${sw.id}/lessons`], ['map', `/library/${sw.id}/map`], ['mistakes', '/mistakes'], ['studio', '/studio'], ['simulation', '/studio/stp'], ['palace', '/review/palace'], ['look studio', '/settings'], ['notes', '/notes']];
  for (let i = 0; i < Number(runs); i += 1) for (const [name, path] of pages) { await page.goto(path); await read(page, name); }
}
await browser.close();
