import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contrast } from './color.mjs';

const file = new URL('./tokens.json', import.meta.url);
const load = () => {
  assert.ok(existsSync(file), 'tokens.json has not been generated');
  return JSON.parse(readFileSync(file, 'utf8'));
};

/** The owner's reference colours, copied from the directive (section 6). */
const REFERENCES = {
  'snow-white': ['#F7F2E8', '#C9D5DF', '#D9A6B8'],
  'sage-whiskers': ['#344E41', '#6B705C', '#DDA15E'],
  'cream-fur': ['#E8D2B5', '#795846', '#352A29'],
  'kitten-caramel': ['#9A7B5E', '#D9B98C', '#F3E7D3'],
  'coffee-brown': ['#80513A', '#D8B28F', '#3B211A'],
  'ocean-granite': ['#435B66', '#A76F6F', '#F4C2B2'],
};

const REQUIRED = [
  'bg', 'bg-sunken', 'surface', 'surface-raised', 'overlay', 'glass', 'scrim',
  'text', 'text-muted', 'text-subtle',
  'primary', 'primary-hover', 'primary-active', 'on-primary', 'primary-soft', 'on-primary-soft', 'primary-text',
  'secondary', 'secondary-hover', 'on-secondary', 'secondary-soft', 'on-secondary-soft',
  'accent', 'accent-hover', 'on-accent', 'accent-soft', 'on-accent-soft', 'accent-text',
  'feature', 'feature-deep', 'on-feature', 'on-feature-muted', 'feature-line', 'feature-action', 'on-feature-action',
  'border', 'border-strong', 'focus', 'field', 'field-border',
  'success', 'on-success', 'success-soft', 'success-text',
  'warning', 'on-warning', 'warning-soft', 'warning-text',
  'error', 'on-error', 'error-soft', 'error-text',
  'icon', 'icon-muted', 'icon-accent',
  'nav-bg', 'nav-text', 'nav-active-bg', 'nav-active-text', 'nav-border',
  'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6', 'chart-grid', 'chart-axis',
  'window', 'plant-stem', 'plant-leaf', 'plant-leaf-deep', 'plant-bloom', 'plant-core', 'plant-dry', 'plant-ground',
];

const each = (visit) => {
  const { themes } = load();
  for (const theme of themes) {
    for (const mode of ['light', 'dark']) visit(theme, mode, theme.modes[mode].color);
  }
};
const atLeast = (label, a, b, target) => {
  const ratio = contrast(a, b);
  assert.ok(ratio >= target, `${label}: ${ratio.toFixed(2)} < ${target} (${a} on ${b})`);
};

test('there are exactly six identities and Sage Whiskers is the default', () => {
  const tokens = load();
  assert.deepEqual(tokens.themes.map((t) => t.id).sort(), Object.keys(REFERENCES).sort());
  assert.equal(tokens.defaultTheme, 'sage-whiskers');
});

test("the owner's three reference colours are used verbatim in every identity", () => {
  for (const theme of load().themes) {
    const used = new Set(Object.values(theme.modes).flatMap((m) => Object.values(m.color)));
    for (const hex of REFERENCES[theme.id]) {
      assert.ok(theme.reference.includes(hex), `${theme.id} lost ${hex} from its reference`);
      assert.ok(used.has(hex), `${theme.id} never uses ${hex}`);
    }
  }
});

test('every identity defines every semantic colour in both modes', () => {
  each((theme, mode, color) => {
    const missing = REQUIRED.filter((name) => !color[name]);
    assert.deepEqual(missing, [], `${theme.id}/${mode}`);
  });
});

test('body text reaches 7:1 and secondary text 4.5:1 on every reading surface', () => {
  each((theme, mode, c) => {
    for (const surface of ['bg', 'surface', 'surface-raised', 'bg-sunken']) {
      atLeast(`${theme.id}/${mode} text on ${surface}`, c.text, c[surface], 7);
      atLeast(`${theme.id}/${mode} text-muted on ${surface}`, c['text-muted'], c[surface], 4.5);
      atLeast(`${theme.id}/${mode} text-subtle on ${surface}`, c['text-subtle'], c[surface], 4.5);
      for (const role of ['primary-text', 'accent-text', 'success-text', 'warning-text', 'error-text']) {
        atLeast(`${theme.id}/${mode} ${role} on ${surface}`, c[role], c[surface], 4.5);
      }
    }
  });
});

test('text on every filled colour reaches 4.5:1, including hover and pressed', () => {
  each((theme, mode, c) => {
    const pairs = [
      ['on-primary', 'primary'], ['on-primary', 'primary-hover'], ['on-primary', 'primary-active'],
      ['on-primary-soft', 'primary-soft'], ['on-secondary', 'secondary'], ['on-secondary', 'secondary-hover'],
      ['on-secondary-soft', 'secondary-soft'], ['on-accent', 'accent'], ['on-accent', 'accent-hover'],
      ['on-accent-soft', 'accent-soft'], ['on-feature', 'feature'], ['on-feature', 'feature-deep'],
      ['on-feature-muted', 'feature'], ['on-feature-muted', 'feature-deep'], ['on-feature-action', 'feature-action'],
      ['on-success', 'success'], ['success-text', 'success-soft'], ['on-warning', 'warning'],
      ['warning-text', 'warning-soft'], ['on-error', 'error'], ['error-text', 'error-soft'],
      ['nav-text', 'nav-bg'], ['nav-active-text', 'nav-active-bg'], ['text', 'field'],
    ];
    for (const [fg, bg] of pairs) atLeast(`${theme.id}/${mode} ${fg} on ${bg}`, c[fg], c[bg], 4.5);
  });
});

test('focus rings, field borders, icons and chart marks reach 3:1', () => {
  each((theme, mode, c) => {
    for (const surface of ['bg', 'surface']) {
      for (const name of ['focus', 'field-border', 'icon', 'icon-muted', 'icon-accent', 'chart-axis']) {
        atLeast(`${theme.id}/${mode} ${name} on ${surface}`, c[name], c[surface], 3);
      }
      for (let i = 1; i <= 6; i += 1) atLeast(`${theme.id}/${mode} chart-${i} on ${surface}`, c[`chart-${i}`], c[surface], 3);
    }
  });
});

test('the plant is visible against its window', () => {
  each((theme, mode, c) => {
    for (const part of ['plant-leaf-deep', 'plant-bloom', 'plant-stem']) {
      atLeast(`${theme.id}/${mode} ${part} on window`, c[part], c.window, 1.8);
    }
  });
});

test('an identity changes shape, texture, material and plant, not only colour', () => {
  const { themes } = load();
  for (const key of ['plant', 'texture']) {
    assert.equal(new Set(themes.map((t) => t[key].kind)).size, 6, `${key} must differ in all six`);
  }
  assert.ok(new Set(themes.map((t) => t.shape.panel)).size >= 5, 'panel radius');
  assert.ok(new Set(themes.map((t) => JSON.stringify(t.material))).size === 6, '3D material');
});

test('interface motion stays within 110-240 ms and teaching motion is named separately', () => {
  const { motion } = load();
  for (const [name, ms] of Object.entries(motion.ui)) assert.ok(ms >= 110 && ms <= 240, `${name}=${ms}`);
  for (const [name, ms] of Object.entries(motion.teach)) assert.ok(ms > 240, `${name}=${ms}`);
});
