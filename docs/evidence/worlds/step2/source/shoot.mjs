/**
 * The pictures of step 2, before any of it was built: every state of one part of a lesson as a page, with the words of the
 * app and of apps/api/ascend/learning/starter/switching.toml. Nothing of the app reads this folder.
 *
 * node docs/evidence/worlds/step2/source/shoot.mjs OUT [state | desk-state | story ...] [--night]
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { desk, page, SCREENS, story } from './screens.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url)), WEB = fileURLToPath(new URL('../../../../../apps/web/', import.meta.url));
const { chromium } = createRequire(WEB)('@playwright/test');
const night = process.argv.includes('--night'), [out, ...ids] = process.argv.slice(2).filter((x) => !x.startsWith('--')), mode = night ? 'dark' : 'light';
const AR = 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF', LA = 'U+0000-00FF,U+2000-206F,U+2026';
const face = (name, file, weight, range) => `@font-face{font-family:'${name}';font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(`${WEB}node_modules/@fontsource/${file}-${weight}-normal.woff2`).toString('base64')});unicode-range:${range}}`;
const fonts = [face('Baloo Bhaijaan 2', 'baloo-bhaijaan-2/files/baloo-bhaijaan-2-arabic', 700, AR), face('Baloo Bhaijaan 2', 'baloo-bhaijaan-2/files/baloo-bhaijaan-2-latin', 700, LA), ...[400, 600].flatMap((w) => [face('Vazirmatn', 'vazirmatn/files/vazirmatn-arabic', w, AR), face('Atkinson Hyperlegible Next', 'atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin', w, LA)])].join('');
const html = (body) => `<!doctype html><html dir="rtl" lang="ar" data-mode="${mode}"><meta charset="utf-8"><style>${fonts}${readFileSync(`${WEB}src/ade/worlds.css`, 'utf8')}${readFileSync(`${HERE}lesson.css`, 'utf8')}</style><body>${body}`;

mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), context = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1440, height: 930 } });
await Promise.all((ids.length ? ids : Object.keys(SCREENS)).map(async (id) => {
  const tab = await context.newPage(), file = `${HERE}.${id}-${mode}.html`;
  writeFileSync(file, html(id === 'story' ? story() : id.startsWith('desk-') ? desk(id.slice(5)) : page(id)));
  await tab.goto(`file://${file}`);
  await tab.evaluate(() => document.fonts.ready.then(() => undefined));
  const lost = await tab.evaluate(() => [...document.images].filter((x) => !x.naturalWidth).map((x) => x.getAttribute('src')));
  if (lost.length) throw new Error(`${id}: not there: ${lost.join(', ')}`);
  await tab.locator('.page').screenshot({ path: `${out}/${id}-${mode}.png` });
  rmSync(file);
  await tab.close();
}));
await browser.close();
