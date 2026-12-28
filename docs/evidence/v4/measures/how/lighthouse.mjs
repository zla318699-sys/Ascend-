// Lighthouse, mobile preset (simulated slow 4G, CPU four times slower), three runs per page, median of each number.
import lighthouse, { desktopConfig } from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { writeFileSync, readFileSync } from 'node:fs';
const B = 'http://localhost:8100', S = './';
const seed = JSON.parse(readFileSync(S + 'seed.json'));
const login = await fetch(B + '/api/v1/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: B }, body: JSON.stringify({ email: process.env.ASCEND_EMAIL, password: process.env.ASCEND_PASSWORD }) });
const cookie = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const pages = { signin: '/signin', today: '/', study: '/study', review: '/review', subject: `/library/${seed.mine}`, insights: '/insights', plan: '/plan' };
const form = process.argv[2] ?? 'mobile', runs = Number(process.argv[3] ?? 3), only = process.argv.slice(4);
const chrome = await chromeLauncher.launch({ chromePath: process.env.CHROMIUM, chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'] });
const mid = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const rows = [];
for (const [name, path] of Object.entries(pages)) {
  if (only.length && !only.includes(name)) continue;
  const all = [];
  for (let i = 0; i < runs; i += 1) {
    const { lhr } = await lighthouse(B + path, { port: chrome.port, output: 'json', logLevel: 'error', ...(name === 'signin' ? {} : { extraHeaders: { Cookie: cookie } }) }, form === 'desktop' ? desktopConfig : form === 'applied' ? { extends: 'lighthouse:default', settings: { throttlingMethod: 'devtools' } } : undefined);
    all.push(lhr); if (i === 0) writeFileSync(`${S}lh/${form}-${name}.json`, JSON.stringify(lhr));
  }
  const n = (id) => mid(all.map((l) => l.audits[id].numericValue)), c = (id) => mid(all.map((l) => Math.round((l.categories[id]?.score ?? 0) * 100)));
  const row = { page: name, perf: c('performance'), a11y: c('accessibility'), best: c('best-practices'), seo: c('seo'), LCP: Math.round(n('largest-contentful-paint')), FCP: Math.round(n('first-contentful-paint')), TBT: Math.round(n('total-blocking-time')), CLS: Number(n('cumulative-layout-shift').toFixed(3)), KB: Math.round(n('total-byte-weight') / 1024), final: all[0].finalDisplayedUrl.replace(B, '') };
  rows.push(row); console.log(JSON.stringify(row));
}
writeFileSync(`${S}lh/${form}.json`, JSON.stringify(rows, null, 1));
await chrome.kill();
