/** The worlds: a night, a village, … Each has its own colours by night and by day, and every word on them is measured where it will stand. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contrast, mix, over } from './color.mjs';
import { source } from './source.mjs';

const { worlds } = JSON.parse(readFileSync(new URL('./tokens.json', import.meta.url), 'utf8'));
const web = new URL('../../apps/web/', import.meta.url);
const css = existsSync(new URL('src/ade/worlds.css', web)) ? readFileSync(new URL('src/ade/worlds.css', web), 'utf8') : '';
const each = (visit) => { for (const world of worlds) for (const mode of ['light', 'dark']) visit(world.modes[mode], `${world.id}, ${mode}`); };
const atLeast = (label, a, b, target) => { const ratio = contrast(a, b); assert.ok(ratio >= target, `${label}: ${ratio.toFixed(2)} < ${target} (${a} on ${b})`); };
/** The colour of the sky at a share of its height. */
const skyAt = (sky, share) => { const i = sky.findIndex(([at]) => at >= share); const [[a, x], [b, y]] = [sky[Math.max(0, i - 1)], sky[i]]; return b === a ? y : mix(x, y, (share - a) / (b - a)); };

test('Switching has a world, by night and by day', () => {
  assert.deepEqual(worlds.map((w) => w.id), ['switching']);
  each((c) => { for (const name of ['sky', 'ground', 'card', 'label', 'here', 'gold', 'on-gold', 'ring', 'cable', 'cable-off', 'bar', 'count']) assert.ok(c.own[name], name); });
});

test('what is read first is clear on every part of the sky that it can reach, and on the hills', () => {
  // The words end above the horizon, at three fifths of the sky, however low the window is.
  each(({ own }, where) => { for (const share of [0, 0.15, 0.3, 0.45, 0.6]) { atLeast(`${where}, title at ${share}`, own['on-sky'], skyAt(own.sky, share), 5.5); atLeast(`${where}, quiet at ${share}`, own['on-sky-muted'], skyAt(own.sky, share), 5.5); }
    for (const hill of own.hills) { atLeast(`${where}, title on a hill`, own['on-sky'], hill, 5.5); atLeast(`${where}, quiet on a hill`, own['on-sky-muted'], hill, 5.5); } });
});

test('a name can be read whatever lies behind its label', () => {
  each(({ own, color }, where) => { for (const behind of ['#000000', '#FFFFFF', own.ground, own.cable, own.ring]) { const ground = over(own.label.colour, own.label.a, behind); atLeast(`${where}, name on ${behind}`, color.text, ground, 5.5); atLeast(`${where}, state on ${behind}`, color['text-muted'], ground, 5.5); }
    atLeast(`${where}, the one to stand at`, own['on-here'], own.here, 7); atLeast(`${where}, you are here`, own['on-here-muted'], own.here, 5.5); });
});

test('the card, the bar, the button and the count are held to the same', () => {
  each(({ own, color }, where) => { for (const ground of [...own.card, own.bar, ...own.card.map((c) => over(own.soft.colour, own.soft.a, c))]) { atLeast(`${where}, words`, color.text, ground, 5.5); atLeast(`${where}, quiet words`, color['text-muted'], ground, 5.5); }
    for (const face of own.gold) atLeast(`${where}, the gold button`, own['on-gold'], face, 7);
    atLeast(`${where}, the count`, own['on-count'], own.count, 5.5); });
});

test('rings, cable and signs are seen against what they lie on', () => {
  each(({ own }, where) => { for (const [name, mark] of [['ring', own.ring], ['the outer ring', own['ring-outer']], ['cable', own.cable], ['cable without light', own['cable-off']]]) atLeast(`${where}, ${name}`, mark, own.ground, 3);
    for (const [state, ground] of Object.entries(own.signs)) atLeast(`${where}, sign: ${state}`, '#FFFFFF', ground, 3); });
});

test('the style sheet says each colour by night and by day', () => {
  for (const mode of ['light', 'dark']) assert.match(css, new RegExp(`\\[data-mode='${mode}'\\] \\[data-world='switching'\\] \\{`));
  for (const name of ['--sky', '--card-fill', '--label-fill', '--gold-fill', '--ring', '--cable', '--text', '--on-gold']) assert.ok(css.includes(`${name}: `), name);
});

test('headings and buttons of a world have letters of their own, brought with its page and not with every page', () => {
  assert.equal([...source.type.world.matchAll(/'([^']+)'/g)][0][1], 'Baloo Bhaijaan 2');
  const road = readFileSync(new URL('src/features/road/letters.ts', web), 'utf8');
  for (const script of ['arabic', 'latin']) assert.ok(road.includes(`'@fontsource/baloo-bhaijaan-2/${script}-700.css'`), script);
  assert.ok(!readFileSync(new URL('src/main.tsx', web), 'utf8').includes('baloo'));
  const licence = new URL('node_modules/@fontsource/baloo-bhaijaan-2/LICENSE', web);
  if (existsSync(new URL('node_modules/@fontsource', web))) assert.match(readFileSync(licence, 'utf8'), /SIL Open Font License/i);
});
