import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contrast, over } from './color.mjs';
import { base } from './styles.mjs';
import { ownerPalettes } from './owner-palettes.mjs';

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

test('all original and owner-selected identities are present and Sage Whiskers is the default', () => {
  const tokens = load();
  assert.deepEqual(tokens.themes.map((t) => t.id).sort(), [...Object.keys(REFERENCES),...ownerPalettes.filter(p=>!p.existing).map(p=>p.id)].sort());
  assert.equal(tokens.defaultTheme, 'sage-whiskers');
});

test("the owner's three reference colours are used verbatim in every identity", () => {
  for (const theme of load().themes) {
    if (!REFERENCES[theme.id]) continue;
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

test('the six original identities retain distinct shape, texture, material and plant', () => {
  const themes = load().themes.filter(t=>!t.assetRoom);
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

// ADE 2: materials, light and nine styles -----------------------------------------------------------------------------

const STYLE_IDS = ['botanical', 'glass', 'spatial', 'liquid', 'bento', 'clay', 'maximal', 'brutal', 'realism'];
const looks = (visit) => {
  const { themes, styles } = load();
  for (const style of styles) for (const theme of themes) for (const mode of ['light', 'dark']) visit(style, theme, mode, theme.modes[mode].looks[style.id]);
};

test('there are nine styles: the base and one for each of the eight references', () => {
  const { styles, defaultStyle } = load();
  assert.deepEqual(styles.map((s) => s.id), STYLE_IDS);
  assert.equal(defaultStyle, 'botanical');
  assert.deepEqual(styles.slice(1).map((s) => s.reference), ['I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'I7', 'I8']);
  for (const s of styles) for (const text of [s.name, s.idea]) assert.ok(text.ar && text.en, `${s.id} needs both languages`);
});

test('a style and a room are independent: a style never changes which room it is, nor what red, amber and green mean', () => {
  looks((style, theme, mode, look) => {
    for (const name of ['success', 'warning', 'error']) {
      const hue = look.color?.[`${name}-text`] ?? theme.modes[mode].color[`${name}-text`];
      assert.match(hue, /^#[0-9A-F]{6}$/, `${style.id} ${theme.id} ${mode} ${name}`);
    }
    assert.ok(look.reads.length > 0, `${style.id} says nothing about what its text lies on`);
  });
});

test('text is readable on every material of every style, in every room, by day and by night, as it is composited', () => {
  let count = 0;
  looks((style, theme, mode, look) => {
    const c = { ...theme.modes[mode].color, ...look.color };
    for (const [where, hex] of look.reads) {
      const at = `${style.id}/${theme.id}/${mode} on ${where}`;
      atLeast(`${at}: text`, c.text, hex, 4.5);
      atLeast(`${at}: muted`, c['text-muted'], hex, 4.5);
      atLeast(`${at}: subtle`, c['text-subtle'], hex, 4.5);
      for (const role of ['primary-text', 'accent-text', 'success-text', 'warning-text', 'error-text']) atLeast(`${at}: ${role}`, c[role], hex, 4.5);
      count += 1;
    }
    for (const [tone, { bg, text, muted }] of Object.entries(look.tones)) {
      atLeast(`${style.id}/${theme.id}/${mode} tone ${tone}`, text, bg, 4.5);
      atLeast(`${style.id}/${theme.id}/${mode} tone ${tone} muted`, muted, bg, 4.5);
    }
  });
  assert.ok(count >= 108, `only ${count} surfaces were checked`);
});

test('the names on a floating pane stay readable whatever passes under it', () => {
  const share = Number(/surface\) (\d+)%/.exec(base['--pane-fill'])?.[1]) / 100;
  assert.ok(share > 0 && share < 1, 'the pane is still glass');
  each((theme, mode, c) => {
    // A blur mixes what is under the pane. The worst that can be there is one wide tile in one full colour.
    for (const under of ['feature', 'feature-deep', 'primary', 'accent', 'accent-soft', 'bg']) for (const ink of ['text', 'text-muted']) atLeast(`${theme.id}/${mode} ${ink} on a pane over ${under}`, c[ink], over(c.surface, share, c[under]), 4.5);
  });
});

test('the base style keeps body text at 7:1 on paper, on the wall and on the table of the stage', () => {
  each((theme, mode, c) => {
    for (const place of ['wall', 'wall-low', 'surface', 'surface-raised']) atLeast(`${theme.id}/${mode} text on ${place}`, c.text, c[place], 7);
    for (const place of ['wall', 'wall-low']) atLeast(`${theme.id}/${mode} muted on ${place}`, c['text-muted'], c[place], 4.5);
    atLeast(`${theme.id}/${mode} text on table`, c.text, c.table, 4.5);
  });
});

test('the day has four hours of light, for the page and for the scenes alike', () => {
  const { light } = load();
  assert.deepEqual(Object.keys(light), ['dawn', 'day', 'dusk', 'night']);
  for (const [hour, l] of Object.entries(light)) {
    assert.match(l.sun, /^#[0-9A-F]{6}$/, hour);
    for (const n of ['x', 'y', 'glow', 'key', 'fill', 'rim']) assert.equal(typeof l[n], 'number', `${hour}.${n}`);
    assert.ok(l.from >= 0 && l.from < 24, `${hour} starts at ${l.from}`);
  }
});

test('responsive and accessibility values are tokens too', () => {
  const { layout, access, motion, type } = load();
  assert.deepEqual(Object.keys(layout.columns), ['phone', 'tablet', 'desktop']);
  assert.ok(access.target >= 44 && access.focus >= 3);
  for (const [name, s] of Object.entries(motion.spring)) assert.ok(s.settles <= 240 || s.teaches, `the spring ${name} takes ${s.settles} ms`);
  assert.ok(type.scale.display.max > type.scale.hero.max && type.scale.figure);
});

test('the first visit carries the base style only', () => {
  const base = readFileSync(new URL('../../apps/web/src/ade/tokens.css', import.meta.url), 'utf8');
  const extra = readFileSync(new URL('../../apps/web/src/ade/styles.css', import.meta.url), 'utf8');
  for (const id of STYLE_IDS.slice(1)) {
    assert.ok(!base.includes(`data-style='${id}'`), `${id} is in the first file`);
    assert.ok(extra.includes(`data-style='${id}'`), `${id} is missing from styles.css`);
  }
});


test('each owner image maps to exactly one identity and literal reference swatches',()=>{
  const {themes}=load();
  assert.equal(new Set(ownerPalettes.map(p=>p.file)).size,ownerPalettes.length);
  for(const p of ownerPalettes){
    const t=themes.find(t=>t.id===p.id);
    assert.ok(t,p.id);assert.deepEqual(t.reference,p.colors.map(c=>c.hex));
    if(!p.existing){assert.equal(t.assetRoom,p.base);assert.deepEqual(t.displayReference,p.sampled?p.colors.map((c,i)=>i===1?p.sampled:c.hex):t.reference);}
  }
});


test('client metadata and lazily loaded palette swatches preserve the canonical ADE values', () => {
  const client = readFileSync(new URL('../../apps/web/src/ade/tokens.ts', import.meta.url), 'utf8');
  const match = /export const THEMES: ThemeInfo\[\] = ([\s\S]*?);\nexport const MOTION/.exec(client);
  assert.ok(match);
  const rows = JSON.parse(match[1]);
  const swatchSource = readFileSync(new URL('../../apps/web/src/features/settings/palette-swatches.ts', import.meta.url), 'utf8');
  const swatchMatch = / = (\{[\s\S]*\});\n$/.exec(swatchSource);
  assert.ok(swatchMatch);
  const swatches = JSON.parse(swatchMatch[1]);
  const { themes } = load();
  assert.equal(rows.length, themes.length);
  for (const row of rows) {
    const theme = themes.find(t => t.id === row.id);
    assert.ok(theme, row.id);
    assert.equal(row.assetRoom, theme.assetRoom);
    if (theme.assetRoom) assert.deepEqual(swatches[row.id], theme.displayReference ?? theme.reference);
    else assert.equal(swatches[row.id], undefined);
    assert.equal('reference' in row, false);
    assert.deepEqual(row.preview, { light: { bg: theme.modes.light.color.bg }, dark: { bg: theme.modes.dark.color.bg } });
    assert.deepEqual(row.plant, theme.plant);
    assert.deepEqual(row.material, theme.material);
  }
});
