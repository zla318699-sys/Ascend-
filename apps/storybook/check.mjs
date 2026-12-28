// Opens every story as built: on a computer and a phone, in both languages, without motion, and the parts in every style
// by day and by night. Reports script errors, sideways scrolling and accessibility problems. Needs `npm run build` first.
// node check.mjs [--pictures <folder>]
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const dist = join(here, 'dist');
const web = createRequire(join(here, '../web/package.json'));
const { chromium } = web('@playwright/test');
const { AxeBuilder } = web('@axe-core/playwright');
const at = process.argv.indexOf('--pictures');
const pictures = at > 0 ? process.argv[at + 1] : null;
if (pictures) mkdirSync(pictures, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const server = createServer((req, res) => {
  const file = join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
}).listen(0);
await new Promise((done) => server.once('listening', done));
const base = `http://localhost:${server.address().port}`;

const stories = Object.values(JSON.parse(readFileSync(join(dist, 'index.json'), 'utf8')).entries).filter((e) => e.type === 'story');
const STYLES = ['botanical', 'glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism'];
const ROOMS = ['snow-white', 'sage-whiskers', 'cream-fur', 'kitten-caramel', 'coffee-brown', 'ocean-granite'];
const jobs = [];
for (const s of stories) {
  jobs.push({ s, size: [1280, 900], look: {}, axe: true, picture: true }, { s, size: [390, 844], look: {}, axe: true, picture: true }, { s, size: [1280, 900], look: { locale: 'en', motion: 'none' }, axe: true });
}
const parts = stories.filter((s) => s.title === 'Parts' && !/dialog/i.test(s.id));
parts.forEach((s, i) => {
  for (const style of STYLES.slice(1)) for (const mode of ['light', 'dark']) jobs.push({ s, size: [1100, 900], look: { style, mode, room: ROOMS[(i + STYLES.indexOf(style)) % 6] }, contrast: true });
});

const browser = await chromium.launch({ ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
const found = [];
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  const context = await browser.newContext({ reducedMotion: 'reduce', locale: 'ar-EG' });
  const page = await context.newPage();
  let now = '';
  page.on('pageerror', (e) => found.push(`${now}: ${e.message.slice(0, 200)}`));
  page.on('response', (r) => { if (r.status() >= 400) found.push(`${now}: ${r.status()} ${r.url().replace(base, '')}`); });
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) found.push(`${now}: ${m.text().slice(0, 200)}`); });
  while (next < jobs.length) {
    const job = jobs[next++];
    const look = Object.entries(job.look).map(([k, v]) => `${k}:${v}`).join(';');
    now = `${job.s.id} ${job.size[0]} ${look || 'base'}`;
    await page.setViewportSize({ width: job.size[0], height: job.size[1] });
    // The laboratory's own axe is told to rest, because two cannot run on one page.
    await page.goto(`${base}/iframe.html?id=${job.s.id}&viewMode=story&globals=${[look, 'a11y.manual:!true'].filter(Boolean).join(';')}`);
    try { await page.locator('[data-ready]').waitFor({ timeout: 10_000 }); } catch { found.push(`${now}: nothing was drawn`); continue; }
    await page.waitForFunction(() => document.querySelectorAll('.breathe').length === 0 || location.search.includes('waiting'), null, { timeout: 6000 }).catch(() => {});
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; animation: none !important; }' });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (wide > 0) found.push(`${now}: scrolls sideways by ${wide}px`);
    // All of the story is in the window, or a bar that stays at its lower edge would lie on what is still to be scrolled to.
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    if (tall > job.size[1]) await page.setViewportSize({ width: job.size[0], height: Math.min(tall, 6000) });
    // A story is a part of a page, so the rules about whole pages do not apply to it.
    const axe = new AxeBuilder({ page }).include('#storybook-root').exclude('.react-flow__attribution').disableRules(['region', 'landmark-one-main', 'page-has-heading-one', 'heading-order']);
    const { violations } = job.contrast ? await axe.withRules(['color-contrast']).analyze() : await axe.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    for (const v of violations) found.push(`${now}: ${v.id}: ${v.nodes.slice(0, 2).map((n) => `${n.target.join(' ')} ${n.any[0]?.message.slice(0, 120) ?? ''}`).join(' | ')}`);
    if (pictures && job.picture) await page.screenshot({ path: join(pictures, `${job.s.id}-${job.size[0]}.png`) });
  }
  await context.close();
}));
await browser.close();
server.close();
console.log(`${stories.length} stories, ${jobs.length} looks`);
for (const f of [...new Set(found)]) console.log('-', f);
if (found.length > 0) process.exit(1);
console.log('ok   no script errors, no sideways scrolling, nothing for axe to report');
