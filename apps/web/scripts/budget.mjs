// What a page needs before it can draw anything, counted from the build. Fails when its script grows past the budget or
// pulls in a heavy part. The budget is for JavaScript in gzip, as the owner's directive writes it. What is really sent is
// smaller, because the server prefers Brotli: that is counted too, with the style and the page itself.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const ASSETS = join(DIST, 'assets');
const files = readdirSync(ASSETS).filter((f) => f.endsWith('.js'));
const size = (path, copy) => { try { return statSync(`${path}.${copy}`).size; } catch { return statSync(path).size; } };
const find = (stem) => files.find((f) => new RegExp(`^${stem}-[\\w-]{8}\\.js$`).test(f));
const imports = (file) => [...readFileSync(join(ASSETS, file), 'utf8').matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)].map((m) => m[1]);

/** A file and everything it imports before it can run. Dynamic imports are not followed. */
function closure(start, seen = new Set()) {
  for (const file of start) {
    if (!file || seen.has(file)) continue;
    seen.add(file);
    closure(imports(file), seen);
  }
  return seen;
}

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const entry = [...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
const css = [...html.matchAll(/href="\/assets\/([^"]+\.css)"/g)].map((m) => m[1]);
// Which files carry the page, and how much it may weigh. 180 is the most
// for any of them. Today and a lesson are opened every day, on a phone: 165. A lesson about spanning tree draws its lab
// before anything else, so what the lab is made of counts with it. Today is a book in the house style, and tiles in the others.
// The road, which is locked, takes its place on a device that has opened it: 165 as well, and so has the calm page of a part.
const PAGES = { 'sign-in': [180, 'auth'], today: [165, 'shell', 'home'], 'in tiles': [165, 'shell', 'home', 'tiles'], 'the road': [165, 'frame'], session: [165, 'session'], lab: [165, 'session', 'room'], part: [165, 'session', 'part-page'], review: [180, 'shell', 'review'] };
const HEAVY = /^(scene|world|charts|graph|pdf|editor|topology|motion-features|fold)-/;
// The navigation, which these pages do not show. One shared icon was once enough to bring all of it into a lesson.
const BARE = new Set(['sign-in', 'session', 'lab', 'part']);
let failed = false;
for (const [page, [limit, ...stems]] of Object.entries(PAGES)) {
  const own = stems.map(find);
  const file = stems.find((_, i) => !own[i]);
  if (file) { console.log(`LOST ${page}: no file is called ${file}-*.js. Name the right one in this script.`); failed = true; continue; }
  const all = closure([...entry, ...own]);
  const script = [...all].reduce((sum, f) => sum + size(join(ASSETS, f), 'gz'), 0) / 1024;
  const sent = ([...all, ...css].reduce((sum, f) => sum + size(join(ASSETS, f), 'br'), 0) + size(join(DIST, 'index.html'), 'br')) / 1024;
  const heavy = [...all].filter((f) => HEAVY.test(f) || (BARE.has(page) && f.startsWith('shell-')));
  const ok = script <= limit && heavy.length === 0;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'OVER'} ${page.padEnd(8)} ${script.toFixed(0)} KB of ${limit} KB script in gzip, ${all.size} files. Sent, with style and page: ${sent.toFixed(0)} KB${heavy.length ? `, and it must not load ${heavy.join(', ')}` : ''}`);
}

// Two files that import each other can run before what they need exists. That page then fails, and only that page.
const circles = new Set();
const walk = (file, path) => {
  const at = path.indexOf(file);
  if (at >= 0) { circles.add([...path.slice(at)].sort().join(' and ')); return; }
  if (path.length < 8) for (const next of imports(file)) walk(next, [...path, file]);
};
for (const file of files) walk(file, []);
for (const circle of circles) console.log(`LOOP ${circle} import each other`);
if (circles.size === 0) console.log(`ok   ${files.length} files, none import each other in a circle`);
process.exit(failed || circles.size > 0 ? 1 : 0);
