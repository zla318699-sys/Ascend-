/** ADE names the letters; the app brings them. A family or a weight that is only named would be drawn by whatever the device has. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { source } from './source.mjs';
import { base, styles } from './styles.mjs';

const web = new URL('../../apps/web/', import.meta.url);
const main = readFileSync(new URL('src/main.tsx', web), 'utf8');
const families = (role) => [...source.type[role].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const weights = (name) => [...new Set([base, ...styles.map((s) => s.css)].map((css) => css[`--${name}-weight`]).filter(Boolean))];
const brought = (family, script, weight) => main.includes(`'@fontsource/${family.toLowerCase().replaceAll(' ', '-')}/${script}-${weight}.css'`);

test('titles and lessons are set in one family that has both scripts', () => {
  assert.equal(families('display')[0], 'Alyamama');
  assert.equal(families('reading')[0], 'Alyamama');
});

test('the interface has one family for each script', () => assert.deepEqual(families('body').slice(0, 2), ['Vazirmatn', 'Atkinson Hyperlegible Next']));

test('every weight that a style asks for is there, in both scripts', () => {
  const asked = new Set([...weights('display'), ...weights('title'), ...weights('reading')]);
  assert.deepEqual([...asked].sort(), ['500', '700', '900']);
  for (const weight of asked) for (const script of ['arabic', 'latin']) assert.ok(brought('Alyamama', script, weight), `Alyamama ${script} ${weight}`);
});

test('the interface brings each script from its own family, and nothing that nobody reads', () => {
  for (const weight of ['400', '600']) {
    assert.ok(brought('Vazirmatn', 'arabic', weight));
    assert.ok(brought('Atkinson Hyperlegible Next', 'latin', weight));
    assert.ok(!brought('Vazirmatn', 'latin', weight));
  }
  assert.ok(brought(families('code')[0], 'latin', '400'));
});

test('every family is one that may be shipped with the app', { skip: !existsSync(new URL('node_modules/@fontsource', web)) }, () => {
  for (const file of new Set([...main.matchAll(/'@fontsource\/([\w-]+)\//g)].map((m) => m[1]))) assert.match(readFileSync(new URL(`node_modules/@fontsource/${file}/LICENSE`, web), 'utf8'), /SIL Open Font License, Version 1\.1/i, file);
});

test('on a phone no letter is under 15 px, on every page that was drawn anew', () => {
  const css = readFileSync(new URL('src/ade/tokens.css', web), 'utf8');
  const [, under, set = ''] = css.match(/@media \(width < ([\d.]+)rem\) \{ \[data-letters='clear'\] \{ ([^}]+)\} \}/) ?? [];
  assert.equal(under, '40');
  for (const [name, step] of Object.entries(source.type.scale)) {
    const here = Number(set.match(new RegExp(`--type-${name}: ([\\d.]+)rem`))?.[1] ?? step.min);
    assert.ok(here * 16 >= 15, `${name}: ${here * 16} px`);
  }
});
