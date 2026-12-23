/** Draws the app icons from ADE colours. Run after changing the mark: node scripts/icons.mjs */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('@playwright/test');
const tokens = JSON.parse(readFileSync(new URL('../../../packages/ade/tokens.json', import.meta.url)));
const c = tokens.themes.find((t) => t.id === tokens.defaultTheme).modes.light.color;
const out = new URL('../public/icons/', import.meta.url);
mkdirSync(out, { recursive: true });

/** An arched window with a three-leaf sprout. `inset` leaves room for maskable crops. */
const mark = (inset, radius) => {
  const s = (512 - inset * 2) / 512;
  const leaf = 'M0 0C16 -46 92 -62 150 0C92 62 16 46 0 0Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${c.feature}"/><g transform="translate(${inset} ${inset}) scale(${s})"><path d="M126 512V226a130 130 0 0 1 260 0V512Z" fill="${c.window}"/><path d="M256 470C254 400 258 330 256 262" fill="none" stroke="${c['plant-stem']}" stroke-width="13" stroke-linecap="round"/><g transform="translate(256 372) rotate(-32) scale(.72)"><path d="${leaf}" fill="${c['plant-leaf-deep']}"/></g><g transform="translate(256 372) rotate(212) scale(.72)"><path d="${leaf}" fill="${c['plant-leaf']}"/></g><g transform="translate(256 276) rotate(-90) scale(.8)"><path d="${leaf}" fill="${c['plant-bloom']}"/></g></g></svg>`;
};
writeFileSync(new URL('icon.svg', out), mark(0, 112));
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, svg] of [['icon-192', 192, mark(0, 112)], ['icon-512', 512, mark(0, 112)], ['icon-180', 180, mark(0, 0)], ['icon-maskable-512', 512, mark(56, 0)]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  writeFileSync(new URL(`${name}.png`, out), await page.screenshot({ omitBackground: true }));
}
await browser.close();
