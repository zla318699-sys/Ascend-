// What a first visit downloads, counted from the build. Fails when it grows past the budget or pulls in a heavy part.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const ASSETS = join(DIST, 'assets');
const files = readdirSync(ASSETS).filter((f) => f.endsWith('.js'));
const size = (path) => { try { return statSync(`${path}.br`).size; } catch { return statSync(path).size; } };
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
// Which file carries the page. Signing in is part of the core, so it adds nothing.
const PAGES = { 'sign-in': { limit: 180, file: null }, today: { limit: 180, file: 'home' }, session: { limit: 200, file: 'session' } };
const HEAVY = /^(scene|inside|charts|graph|pdf|simulations)-/;
let failed = false;
for (const [page, { limit, file }] of Object.entries(PAGES)) {
  const own = file ? find(file) : null;
  if (file && !own) { console.log(`LOST ${page}: no file is called ${file}-*.js. Name the right one in this script.`); failed = true; continue; }
  const all = closure([...entry, own]);
  const total = ([...all, ...css].reduce((sum, f) => sum + size(join(ASSETS, f)), 0) + size(join(DIST, 'index.html'))) / 1024;
  const heavy = [...all].filter((f) => HEAVY.test(f));
  const ok = total <= limit && heavy.length === 0;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'OVER'} ${page.padEnd(8)} ${total.toFixed(0)} KB of ${limit} KB compressed, ${all.size} scripts${heavy.length ? `, and it must not load ${heavy.join(', ')}` : ''}`);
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
