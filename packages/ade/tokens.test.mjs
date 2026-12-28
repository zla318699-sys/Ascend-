import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contrast, hexToOklch, over } from './color.mjs';
import { lowest } from './lowest.mjs';
import { base } from './styles.mjs';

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
  'text', 'text-muted', 'text-subtle', 'text-muted-clear', 'text-subtle-clear',
  'primary-clear', 'primary-hover-clear', 'primary-active-clear', 'primary-text-clear', 'accent-text-clear',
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

test('a colour keeps its meaning by night: the accent stays the accent, and the action is never the accent', () => {
  const { themes } = load();
  const far = (a, b) => { const [x, y] = [hexToOklch(a), hexToOklch(b)]; const rad = Math.PI / 180; return Math.hypot(x.l - y.l, x.c * Math.cos(x.h * rad) - y.c * Math.cos(y.h * rad), x.c * Math.sin(x.h * rad) - y.c * Math.sin(y.h * rad)); };
  for (const theme of themes) {
    const [day, night] = [theme.modes.light.color, theme.modes.dark.color];
    const turned = Math.abs(((hexToOklch(day.accent).h - hexToOklch(night.accent).h + 540) % 360) - 180);
    assert.ok(turned < 25, `${theme.id}: the accent turns by ${turned.toFixed(0)} degrees at night`);
    for (const [mode, c] of [['light', day], ['dark', night]]) assert.ok(far(c.primary, c.accent) >= 0.07, `${theme.id}/${mode}: the action ${c.primary} looks like the accent ${c.accent}`);
    // On velvet, and in the styles that turn a room inside out, the action is not the accent either.
    for (const [mode, c] of [['light', day], ['dark', night]]) assert.ok(far(c['feature-action'], c.accent) >= 0.07, `${theme.id}/${mode}: the action on velvet looks like the accent`);
  }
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

test('the numbers that the look studio shows are the lowest of each look, and none is under the limit', () => {
  const told = lowest(load());
  let count = 0;
  looks((style, theme, mode, look) => {
    const c = { ...theme.modes[mode].color, ...look.color };
    const [text, muted, filled] = told[style.id][theme.id][mode];
    const at = `${style.id}/${theme.id}/${mode}`;
    for (const [where, hex] of look.reads) { assert.ok(contrast(c.text, hex) >= text, `${at} text on ${where}`); assert.ok(contrast(c['text-muted'], hex) >= muted, `${at} muted on ${where}`); }
    for (const n of [text, muted, filled]) assert.ok(n >= 4.5 && n <= 21, `${at}: ${n}`);
    count += 1;
  });
  assert.equal(count, 108);
  // What the app shows is what was built.
  const shown = readFileSync(new URL('../../apps/web/src/ade/contrast.ts', import.meta.url), 'utf8');
  assert.ok(shown.includes(JSON.stringify(told)), 'apps/web/src/ade/contrast.ts is out of date');
});

test('what is read lies on something solid, in every style', () => {
  for (const { id, css } of load().styles) {
    const fill = css['--tile-fill'] ?? base['--tile-fill'];
    assert.doesNotMatch(fill, /--film|transparent|rgb\([^)]*\/ *0?\./, `${id}: the paper is see-through`);
    assert.equal(css['--tile-blur'] ?? base['--tile-blur'], 'none', `${id}: a blur behind what is read`);
  }
});

test('the names on a floating pane stay readable whatever passes under it', () => {
  const share = Number(/surface\) (\d+)%/.exec(base['--pane-fill'])?.[1]) / 100;
  assert.ok(share > 0 && share < 1, 'the pane is still glass');
  each((theme, mode, c) => {
    // A blur mixes what is under the pane. The worst that can be there is one wide tile in one full colour.
    for (const under of ['feature', 'feature-deep', 'primary', 'accent', 'accent-soft', 'bg']) for (const ink of ['text', 'text-muted']) atLeast(`${theme.id}/${mode} ${ink} on a pane over ${under}`, c[ink], over(c.surface, share, c[under]), 4.5);
  });
  // In the look studio and the style lab the tiles of any other room pass under it as well, by day and by night.
  const others = [];
  each((theme, mode, c) => { for (const under of ['feature', 'feature-deep', 'bg']) others.push([`${under} of ${theme.id}/${mode}`, c[under]]); });
  const low = [];
  each((theme, mode, c) => { for (const [name, under] of others) { const got = contrast(c['text-muted'], over(c.surface, share, under)); if (got < 4.5) low.push(`${theme.id}/${mode} over ${name}: ${got.toFixed(2)}`); } });
  assert.deepEqual(low, []);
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
  // The name of a page is 24 to 34 px. The one line of Today is a step above it, and only a number is larger than that.
  assert.ok(type.scale.title.min >= 1.5 && type.scale.title.max <= 2.25 && type.scale.display.max > type.scale.title.max && type.scale.display.max <= 2.5);
  assert.ok(type.scale.figure.max > type.scale.display.max && type.scale.hero.max > type.scale.display.max);
});

test('the first visit carries the base style only', () => {
  const base = readFileSync(new URL('../../apps/web/src/ade/tokens.css', import.meta.url), 'utf8');
  const extra = readFileSync(new URL('../../apps/web/src/ade/styles.css', import.meta.url), 'utf8');
  for (const id of STYLE_IDS.slice(1)) {
    assert.ok(!base.includes(`data-style='${id}'`), `${id} is in the first file`);
    assert.ok(extra.includes(`data-style='${id}'`), `${id} is missing from styles.css`);
  }
});

test('on a page that is drawn anew the quiet words are held to 5.5, on every surface that is read in every look', () => {
  const low = [];
  looks((style, theme, mode, look) => {
    const c = { ...theme.modes[mode].color, ...look.color };
    // In a style of glass what is read lies on its paper, and over a photograph its trays are made of the same.
    const read = style.scheme === 'immersed' ? look.reads.filter(([where]) => where === 'paper') : [...look.reads, ...['bg-sunken', 'table'].map((n) => [n, c[n]])];
    assert.ok(read.length >= 1);
    for (const name of ['text-muted', 'text-subtle']) for (const [where, hex] of read) {
      const got = contrast(c[`${name}-clear`], hex);
      // On glass the ordinary ink is nearly white, because it also has to hold on a bright picture. On paper it may be quiet again.
      if (!(got >= 5.5 && (style.scheme === 'immersed' || got >= contrast(c[name], hex) - 0.01))) low.push(`${style.id}/${theme.id}/${mode} ${name} on ${where}: ${got.toFixed(2)}`);
    }
  });
  assert.deepEqual(low, []);
});

test('and so are its coloured words: a link, the time of what comes next, and the words on the one button', () => {
  const low = [];
  looks((style, theme, mode, look) => {
    const c = { ...theme.modes[mode].color, ...look.color };
    const read = style.scheme === 'immersed' ? look.reads.filter(([where]) => where === 'paper') : [...look.reads, ...['bg-sunken', 'table'].map((n) => [n, c[n]])];
    for (const name of ['primary-text', 'accent-text']) for (const [where, hex] of read) if (contrast(c[`${name}-clear`], hex) < 5.5) low.push(`${style.id}/${theme.id}/${mode} ${name} on ${where}: ${contrast(c[`${name}-clear`], hex).toFixed(2)}`);
    // Under a pointer and under a finger the button moves away from its words, never towards them.
    const [rest, hover, active] = ['primary-clear', 'primary-hover-clear', 'primary-active-clear'].map((n) => contrast(c['on-primary'], c[n]));
    if (rest < 5.5 || hover < rest || active < hover) low.push(`${style.id}/${theme.id}/${mode} button: ${[rest, hover, active].map((n) => n.toFixed(2)).join(', ')}`);
  });
  assert.deepEqual(low, []);
});

test('a page that is drawn anew keeps the colours of its room: what could be read before is not touched', () => {
  for (const theme of load().themes) for (const mode of ['light', 'dark']) {
    const c = theme.modes[mode].color;
    if (contrast(c['on-primary'], c.primary) >= 5.5) assert.equal(c['primary-clear'], c.primary, `${theme.id} ${mode}`);
  }
});

test('over a photograph the trays of glass are solid, and a page that is drawn anew takes its own inks', () => {
  const [plain, eight] = ['tokens', 'styles'].map((name) => readFileSync(new URL(`../../apps/web/src/ade/${name}.css`, import.meta.url), 'utf8'));
  assert.match(eight, /\[data-theme\]:has\(\[data-photograph\]\) \{ --pane-fill: var\(--read\); --pane-blur: none;/);
  assert.match(plain, /\[data-clear\], \[data-theme\]\[data-mode\]\[data-clear\] \{ --text-muted: var\(--text-muted-clear\); --room-text-muted: var\(--text-muted-clear\);/);
  for (const name of ['primary', 'primary-hover', 'primary-active', 'primary-text', 'accent-text']) assert.match(plain, new RegExp(`\\[data-clear\\] \\{[^}]* --${name}: var\\(--${name}-clear\\);`), name);
});

test('the list for Figma holds the colours that Figma has, and none that only a page drawn anew uses', () => {
  const list = JSON.parse(readFileSync(new URL('./figma-variables.json', import.meta.url), 'utf8'));
  for (const [room, modes] of Object.entries(list.values)) for (const mode of ['light', 'dark']) {
    assert.deepEqual(list.names.filter((name) => !(name in modes[mode])), [], `${room} ${mode}`);
    assert.deepEqual(Object.keys(modes[mode]).filter((name) => name.endsWith('-clear')), [], `${room} ${mode}`);
  }
});
