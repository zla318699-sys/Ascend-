import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { alpha, atLightness, contrast, ensure, hexToOklch, luminance, mix, over, parseHex, shift } from './color.mjs';
import { lowest } from './lowest.mjs';
import { source } from './source.mjs';
import { base, light, styles } from './styles.mjs';
import { makeWorlds, worldCss } from './worlds.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');

/** The better of two inks on a fill, pushed until it is readable. */
const inkOn = (fill, dark, light, target = 4.5) => {
  const fills = [].concat(fill);
  const worst = (ink) => Math.min(...fills.map((f) => contrast(ink, f)));
  return ensure(worst(dark) >= worst(light) ? dark : light, fills, target);
};

/** Status hues are shared so that meaning never changes with the identity. */
const STATUS = { success: '#4E7F52', warning: '#B7791F', error: '#B0483C' };

const triple = (hex) => parseHex(hex).map((v) => Math.round(v * 255)).join(' ');

/** A colour with as much light on it as its ink can bear. */
const lit = (hex, inks) => {
  let best = hex;
  for (let t = 0; t <= 0.16; t += 0.01) { const next = mix(hex, '#FFFFFF', t); if (inks.every((ink) => contrast(ink, next) >= 4.7)) best = next; }
  return best;
};

/** A quiet ink as the owner measures it, on whatever it may lie. */
const clear = (hex, under, text) => ensure(mix(ensure(hex, under, 4.5), text, 0.25), under, 5.5);

/** Every colour of a room by day or by night. `more` are further surfaces that its text must be readable on, and `written` is what a page that is drawn anew writes on. */
const colours = (theme, mode, more = [], written) => {
  const s = theme[mode];
  const dark = mode === 'dark';
  const paper = dark ? '#FFFFFF' : s.surface;
  const deep = dark ? s.bg : s.ink;
  const sunken = dark ? shift(s.bg, { l: -0.022 }) : mix(s.bg, s.ink, 0.035);
  const raised = dark ? shift(s.surface, { l: 0.03 }) : mix(s.surface, '#FFFFFF', 0.6);
  // The set on which Home's object stands: a wall, lighter towards the table, and the table.
  const wall = dark ? mix(s.bg, s.feature, 0.55) : mix(s.bg, s.secondary, 0.11);
  const wallLow = dark ? mix(s.bg, s.feature, 0.95) : mix(s.bg, s.surface, 0.55);
  const table = dark ? mix(s.bg, s.feature, 0.5) : mix(s.surface, s.secondary, 0.075);
  const reading = [s.bg, s.surface, raised, sunken, ...more];

  // Hover and pressed move away from the label colour, so contrast only improves.
  const fill = (hex, darkInk = deep, lightInk = paper, least = 4.5) => {
    const on = inkOn(hex, darkInk, lightInk);
    const away = luminance(on) > luminance(hex) ? -1 : 1;
    const base = ensure(hex, on, least);
    return { base, hover: shift(base, { l: away * 0.035 }), active: shift(base, { l: away * 0.065 }), on };
  };
  const soft = (hex, amount) => {
    const bg = mix(s.surface, hex, amount);
    return { bg, on: ensure(dark ? s.ink : mix(hex, s.ink, 0.45), bg, 4.5) };
  };

  const primary = fill(s.primary);
  const firm = fill(s.primary, deep, paper, 5.5);
  const secondary = fill(s.secondary);
  const accent = fill(s.accent);
  const primarySoft = soft(s.primary, dark ? 0.16 : 0.2);
  const secondarySoft = soft(s.secondary, dark ? 0.14 : 0.3);
  const accentSoft = soft(s.accent, dark ? 0.16 : 0.42);
  const featureDeep = shift(s.feature, { l: luminance(s.featureInk) > luminance(s.feature) ? -0.045 : 0.045 });
  const text = ensure(s.ink, [s.bg, s.surface, raised, sunken, wall, wallLow], more.length ? 4.5 : 7);
  const quiet = [...reading, wall, wallLow, table];
  const navInk = inkOn(s.navBg, s.ink, dark ? s.ink : s.surface);
  const navActive = theme.id === 'coffee-brown' && !dark ? s.secondary : s.surface;

  const status = Object.fromEntries(
    Object.entries(STATUS).flatMap(([name, hue]) => {
      const tone = dark ? atLightness(hue, 0.76) : hue;
      const f = fill(tone, dark ? s.bg : s.ink, '#FFFFFF');
      // As much of the hue as still leaves a readable ink for it, here and on every other surface.
      const bears = (hex) => ['#FFFFFF', '#000000'].some((far) => [...quiet, hex].every((b) => contrast(far, b) >= 4.8));
      let amount = dark ? 0.16 : 0.2;
      while (amount > 0 && !bears(mix(s.surface, tone, amount))) amount -= 0.02;
      const bg = mix(s.surface, tone, Math.max(0, amount));
      return [
        [name, f.base],
        [`on-${name}`, f.on],
        [`${name}-soft`, bg],
        [`${name}-text`, ensure(tone, [...quiet, bg], 4.5)],
      ];
    }),
  );

  const charts = Object.fromEntries(
    theme.charts.map((hex, i) => {
      const tone = dark ? atLightness(hex, Math.max(0.7, hexToOklch(hex).l + 0.22)) : hex;
      return [`chart-${i + 1}`, ensure(tone, [s.bg, s.surface], 3)];
    }),
  );

  return {
    bg: s.bg,
    'bg-sunken': sunken,
    surface: s.surface,
    'surface-raised': raised,
    overlay: raised,
    glass: alpha(s.surface, dark ? 0.72 : 0.74),
    scrim: alpha(dark ? '#000000' : s.ink, dark ? 0.6 : 0.42),
    wall,
    'wall-low': wallLow,
    table,
    'table-low': dark ? mix(s.bg, s.feature, 0.25) : mix(s.bg, s.secondary, 0.09),
    text: more.length ? ensure(text, reading, 4.5) : text,
    'text-muted': ensure(mix(s.ink, s.bg, dark ? 0.3 : 0.24), quiet, 4.5),
    'text-subtle': ensure(mix(s.ink, s.bg, dark ? 0.42 : 0.36), quiet, 4.5),
    // The same two on a page that is drawn anew: a quarter nearer to the ink, and held to the owner's 5.5.
    'text-muted-clear': clear(mix(s.ink, s.bg, dark ? 0.3 : 0.24), written ?? quiet, text),
    'text-subtle-clear': clear(mix(s.ink, s.bg, dark ? 0.42 : 0.36), written ?? quiet, text),
    primary: primary.base,
    // The words on it, and words in the colours of the room, are held to the same 5.5 there. A colour that has it already stays.
    'primary-clear': firm.base,
    'primary-hover-clear': firm.hover,
    'primary-active-clear': firm.active,
    'primary-text-clear': ensure(ensure(s.primary, quiet, 4.5), written ?? quiet, 5.5),
    'accent-text-clear': ensure(ensure(s.accent, quiet, 4.5), written ?? quiet, 5.5),
    'primary-hover': primary.hover,
    'primary-active': primary.active,
    'on-primary': primary.on,
    'primary-soft': primarySoft.bg,
    'on-primary-soft': primarySoft.on,
    'primary-text': ensure(s.primary, quiet, 4.5),
    secondary: secondary.base,
    'secondary-hover': secondary.hover,
    'on-secondary': secondary.on,
    'secondary-soft': secondarySoft.bg,
    'on-secondary-soft': secondarySoft.on,
    accent: accent.base,
    'accent-hover': accent.hover,
    'on-accent': accent.on,
    'accent-soft': accentSoft.bg,
    'on-accent-soft': accentSoft.on,
    'accent-text': ensure(s.accent, quiet, 4.5),
    feature: s.feature,
    'feature-deep': featureDeep,
    'velvet-hi': lit(s.feature, [s.featureInk, mix(s.featureInk, s.feature, 0.18)]),
    'on-feature': ensure(s.featureInk, [s.feature, featureDeep], 4.5),
    'on-feature-muted': ensure(mix(s.featureInk, s.feature, 0.18), [s.feature, featureDeep], 4.5),
    'feature-line': alpha(s.featureInk, 0.22),
    'feature-action': s.featureAction,
    'on-feature-action': inkOn(s.featureAction, dark ? s.bg : s.ink, '#FFFFFF'),
    border: mix(s.surface, s.ink, dark ? 0.09 : 0.13),
    'border-strong': mix(s.surface, s.ink, dark ? 0.2 : 0.28),
    focus: ensure(dark ? s.primary : mix(s.primary, s.ink, 0.15), reading, 3.2),
    field: dark ? shift(s.surface, { l: -0.018 }) : mix(s.surface, '#FFFFFF', 0.7),
    'field-border': ensure(mix(s.surface, s.ink, 0.45), reading, 3.1),
    ...status,
    icon: ensure(mix(s.ink, s.bg, 0.15), reading, 4.5),
    'icon-muted': ensure(mix(s.ink, s.bg, 0.4), reading, 3.1),
    'icon-accent': ensure(s.accent, reading, 3.1),
    'nav-bg': s.navBg,
    'nav-text': ensure(mix(navInk, s.navBg, 0.12), s.navBg, 4.5),
    'nav-active-bg': navActive,
    'nav-active-text': inkOn(navActive, dark ? s.primary : s.ink, s.ink),
    'nav-border': mix(s.navBg, navInk, 0.12),
    ...charts,
    'chart-grid': mix(s.surface, s.ink, 0.1),
    'chart-axis': ensure(mix(s.ink, s.surface, 0.4), [s.bg, s.surface], 3.1),
    // The arch behind the plant: daylight for green plants, deeper for white and gold
    // ones, and night outside in every dark room.
    window: s.window ?? shift(s.feature, { l: -0.075 }),
    'plant-stem': s.stem,
    'plant-leaf': s.leaf,
    'plant-leaf-deep': s.leafDeep,
    'plant-bloom': s.bloom,
    'plant-core': s.core,
    'plant-dry': mix(s.leaf, dark ? '#8C7A5E' : '#C9B48F', 0.62),
    'plant-ground': mix(s.feature, s.featureInk, 0.12),
  };
};

const shadows = (theme, mode) => {
  const ink = mode === 'dark' ? '#000000' : theme.light.ink;
  const k = mode === 'dark' ? 2.6 : 1;
  const a = (v) => alpha(ink, Math.min(0.7, v * k));
  return {
    rest: `0 1px 1px ${a(0.05)}`,
    raised: `0 1px 2px ${a(0.05)}, 0 10px 24px -14px ${a(0.2)}`,
    float: `0 2px 6px ${a(0.07)}, 0 24px 48px -20px ${a(0.28)}`,
  };
};

/** The most of something that still leaves the text readable. */
const most = (from, ok, step = 0.02) => { let t = from; while (t > 0 && !ok(t)) t -= step; return Math.max(0, Math.round(t * 100) / 100); };

/**
 * The room turned inside out: its feature colour is the page and glass lies on it. Behind the glass there may be a
 * photograph, so the reckoning is done against the brightest and the darkest point that it can have on the page.
 */
const immersed = (theme, mode) => {
  const s = theme[mode];
  const own = colours(theme, mode);
  const [feature, deep, ink] = [own.feature, own['feature-deep'], own['on-feature']];
  const pale = luminance(ink) < luminance(feature);
  const calm = (hex) => (pale ? luminance(hex) >= 0.34 : luminance(hex) <= 0.16);
  const far = pale ? '#000000' : '#FFFFFF';
  // What is read lies on something solid: a little below the page in a deep room, and paper in a pale one.
  const read = pale ? over('#FFFFFF', 0.74, feature) : shift(deep, { l: -0.025 });
  const per = {};
  for (const style of styles.filter((x) => x.scheme === 'immersed')) {
    // Smoke for bright pictures, a white film for plain colour.
    const film = pale || !style.picture ? '#FFFFFF' : deep;
    if (style.picture) {
      // The photograph is multiplied by a tint (or screened, in pale rooms), so none of it can be brighter (or darker)
      // than that tint, whatever it shows. The text is measured against the tint and against the far end.
      const a = style.id === 'spatial' ? 0.46 : 0.3;
      const t = most(0.5, (x) => { const c = mix(feature, far, x); return calm(c) && calm(over(film, a, c)); });
      const [tint, end] = [mix(feature, far, t), pale ? '#FFFFFF' : '#000000'];
      per[style.id] = { vars: { read, film: triple(film), 'film-a': a, tint, blend: pale ? 'screen' : 'multiply' }, reads: [['page', tint], ['page, far end', end], ['pane', over(film, a, tint)], ['pane, far end', over(film, a, end)]] };
    } else {
      // Thin film, so that what the ink can bear is left for the light behind it.
      const a = pale ? 0.5 : most(0.11, (x) => calm(over(film, x, feature)));
      const glow = (hue) => { const t = most(0.72, (x) => calm(over(film, a, mix(feature, hue, x))) && calm(mix(feature, hue, x))); return mix(feature, hue, t); };
      const glows = [glow(s.featureAction), glow(theme.charts[3])];
      per[style.id] = { vars: { read, film: triple(film), 'film-a': a, 'glow-1': glows[0], 'glow-2': glows[1] }, reads: [feature, deep, ...glows].flatMap((hex, i) => [[`page ${i + 1}`, hex], [`pane ${i + 1}`, over(film, a, hex)]]) };
    }
  }
  // The film that a control or a tray is made of also lies on that paper.
  for (const x of Object.values(per)) x.reads.push(['paper', read], ['paper, lit', mix(read, '#FFFFFF', 0.09)]);
  const all = Object.values(per).flatMap((x) => x.reads.map(([, hex]) => hex));
  const turned = { ...s, bg: feature, surface: over('#FFFFFF', pale ? 0.45 : 0.08, feature), ink, primary: s.featureAction, secondary: mix(feature, ink, pale ? 0.3 : 0.42), feature: deep, featureInk: ink, navBg: deep };
  const as = pale ? 'light' : 'dark';
  // The far end of a photograph leaves no ink but white. A page that is drawn anew writes on the paper, and its quiet words stay quiet.
  return { as, color: { ...colours({ ...theme, [as]: turned }, as, all, [read]), deep }, per };
};

const GREY = { light: '#DADBDC', dark: '#1D1F21' };
/** What each style makes of one room by day or by night, with every surface that text will lie on. */
const looksOf = (theme, mode, color) => {
  const inside = immersed(theme, mode);
  return Object.fromEntries(styles.map((style) => {
    const deepRoom = style.scheme === 'immersed';
    const c = deepRoom ? inside.color : color;
    const tones = Object.fromEntries(['primary', 'accent', 'secondary'].map((tone) => {
      const [bg, on] = style.tones === 'solid' ? [c[tone], c[`on-${tone}`]] : [c[`${tone}-soft`], c[`on-${tone}-soft`]];
      return [tone, { bg, text: on, muted: on }];
    }));
    tones.feature = { bg: c['velvet-hi'], text: c['on-feature'], muted: c['on-feature-muted'] };
    if (deepRoom) return [style.id, { color: c, as: inside.as, vars: inside.per[style.id].vars, reads: inside.per[style.id].reads, tones }];
    if (!style.page) return [style.id, { reads: ['bg', 'surface', 'surface-raised', 'wall', 'wall-low'].map((n) => [n, c[n]]), tones }];
    const [name, amount] = style.page;
    const hue = name === 'grey' ? GREY[mode] : theme[mode][name];
    // As much of the hue as leaves room for a clear ink; then the room's inks are measured again on that page.
    const page = mix(theme[mode].bg, hue, most(amount, (t) => ['#FFFFFF', '#000000'].some((ink) => contrast(ink, mix(theme[mode].bg, hue, t)) >= 7.4)));
    const own = colours(theme, mode, [page]);
    const changed = Object.fromEntries(Object.entries(own).filter(([key, value]) => value !== color[key]));
    return [style.id, { color: own, vars: { page, ...changed }, reads: [['page', page], ['tile', own.surface], ['tile, raised', own['surface-raised']]], tones }];
  }));
};

/** How a spring moves from 0 to 1, and when it has come to rest within half a per cent. */
const swing = ({ stiffness, damping, mass }) => {
  const path = [];
  let [x, v, rest] = [0, 0, 0];
  for (let ms = 0; ms <= 2000; ms += 1) {
    path.push(x);
    if (Math.abs(1 - x) > 0.005) rest = ms + 1;
    for (let i = 0; i < 4; i += 1) { v += ((stiffness * (1 - x) - damping * v) / mass) * 0.00025; x += v * 0.00025; }
  }
  const points = Array.from({ length: 21 }, (_, i) => Math.round(path[Math.round((i / 20) * rest)] * 1000) / 1000);
  points[20] = 1;
  return { settles: rest, points };
};

export const build = () => ({
  version: source.version,
  generated: 'packages/ade/build.mjs - do not edit by hand',
  authority: source.authority,
  defaultTheme: source.defaultTheme,
  defaultStyle: source.defaultStyle,
  type: source.type,
  space: source.space,
  layout: source.layout,
  access: source.access,
  motion: { ...source.motion, spring: Object.fromEntries(Object.entries(source.motion.spring).map(([name, s]) => [name, { ...s, ...swing(s) }])) },
  light,
  styles: styles.map(({ css, page, ...style }) => ({ ...style, css })),
  themes: source.themes.map(({ light: day, dark, charts, ...theme }) => {
    const full = { ...theme, light: day, dark, charts };
    return {
      ...theme,
      modes: Object.fromEntries(['light', 'dark'].map((mode) => {
        const color = colours(full, mode);
        return [mode, { color, shadow: shadows(full, mode), looks: looksOf(full, mode, color) }];
      })),
    };
  }),
  worlds: makeWorlds(colours),
});

const write = (path, body) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
};

/** Owner-visible textures, drawn as tiny tiling SVGs instead of image downloads. */
const texture = ({ kind, opacity: k }, hex) => {
  const c = encodeURIComponent(hex);
  const svg = (w, h, inner) =>
    `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'%3E${inner}%3C/svg%3E")`;
  const path = (d, o, w = 1) => `%3Cpath d='${d}' fill='none' stroke='${c}' stroke-opacity='${(o * k).toFixed(3)}' stroke-width='${w}'/%3E`;
  const dot = (x, y, r, o) => `%3Ccircle cx='${x}' cy='${y}' r='${r}' fill='${c}' fill-opacity='${(o * k).toFixed(3)}'/%3E`;
  return {
    frost: svg(96, 96, dot(12, 18, 0.9, 0.2) + dot(52, 8, 0.6, 0.16) + dot(80, 40, 1, 0.14) + dot(30, 62, 0.7, 0.18) + dot(66, 82, 0.8, 0.16)),
    reed: svg(14, 14, path('M3 0v14', 0.1) + path('M10 0v14', 0.05)),
    linen: svg(8, 8, path('M0 2h8', 0.1) + path('M2 0v8', 0.08) + path('M0 6h8', 0.05) + path('M6 0v8', 0.05)),
    suede: svg(24, 24, path('M2 4l3 1M12 2l2 2M20 8l-3 1M6 14l2 2M15 16l3-1M9 22l3-2M21 20l-2 2', 0.13)),
    grain: svg(120, 40, path('M0 8c30-5 60 5 120 0M0 20c40 6 70-4 120 0M0 33c26-4 80 5 120 0', 0.1)),
    granite: svg(64, 64, dot(8, 10, 1.1, 0.14) + dot(26, 30, 0.7, 0.2) + dot(44, 12, 1.3, 0.1) + dot(56, 44, 0.8, 0.18) + dot(16, 50, 1.2, 0.12) + dot(38, 56, 0.6, 0.2)),
  }[kind];
};

/** Names that a part of a page may turn over for what lies on it, and that paper on top of it takes back. */
const ROOM_INKS = ['text', 'text-muted', 'text-subtle', 'primary', 'primary-hover', 'primary-active', 'on-primary', 'primary-text', 'primary-soft', 'on-primary-soft', 'surface', 'surface-raised', 'border', 'border-strong', 'icon', 'icon-muted', 'focus', 'bg-sunken'];
const edges = (mode, shade) => [
  `  --shade: ${triple(shade)};`, `  --shade-k: ${mode === 'dark' ? 1.9 : 1};`,
  `  --rim: rgb(255 255 255 / ${mode === 'dark' ? 0.09 : 0.85});`, `  --rim-soft: rgb(255 255 255 / ${mode === 'dark' ? 0.1 : 0.6});`,
];

/** Loose marks for the loud style: leaves, dots and strokes, in the room's own ink. */
const doodle = (ink, accent) => {
  const [a, b] = [ink, accent].map(encodeURIComponent);
  const leaf = (x, y, r, c) => `%3Cg transform='translate(${x} ${y}) rotate(${r})'%3E%3Cpath d='M0 0c10-14 28-14 38 0c-10 14-28 14-38 0z' fill='none' stroke='${c}' stroke-width='2'/%3E%3Cpath d='M4 0h26' stroke='${c}' stroke-width='1.5'/%3E%3C/g%3E`;
  const star = (x, y, c) => `%3Cpath d='M${x} ${y - 9}l2.6 6.4 6.4 2.6-6.4 2.6-2.6 6.4-2.6-6.4-6.4-2.6 6.4-2.6z' fill='${c}'/%3E`;
  const wave = (x, y, c) => `%3Cpath d='M${x} ${y}c5-8 10 8 15 0s10 8 15 0 10 8 15 0' fill='none' stroke='${c}' stroke-width='2.5' stroke-linecap='round'/%3E`;
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260' opacity='.5'%3E${leaf(20, 40, -24, a)}${star(150, 34, b)}${wave(186, 110, a)}${leaf(120, 190, 38, b)}${star(46, 150, a)}${wave(18, 226, b)}%3Ccircle cx='220' cy='206' r='6' fill='${a}'/%3E%3Ccircle cx='96' cy='96' r='4' fill='${b}'/%3E%3C/svg%3E")`;
};

/** The other eight styles, loaded when one of them is chosen. */
const css8 = (tokens) => {
  const lines = ['/* Generated by packages/ade/build.mjs. Do not edit. */'];
  const deep = tokens.styles.filter((s) => s.scheme === 'immersed');
  const any = `:is(${deep.map((s) => `[data-style='${s.id}']`).join(', ')})`;
  for (const theme of tokens.themes) for (const [mode, set] of Object.entries(theme.modes)) {
    const look = set.looks[deep[0].id];
    lines.push(`${any}[data-theme='${theme.id}'][data-mode='${mode}'] {`, `  color-scheme: ${look.as};`, ...Object.entries(look.color).map(([name, value]) => `  --${name}: ${value};`), ...edges('dark', '#000000'), '}');
  }
  for (const style of tokens.styles.slice(1)) {
    lines.push(`[data-style='${style.id}'][data-theme] {`, ...Object.entries(style.css).map(([name, value]) => `  ${name}: ${value};`), '}');
    for (const theme of tokens.themes) {
      if (style.picture) lines.push(`[data-style='${style.id}'][data-theme='${theme.id}'] { --picture: url('/objects/${theme.id}/${style.id}.avif'); }`);
      for (const [mode, set] of Object.entries(theme.modes)) {
        const vars = Object.entries(set.looks[style.id].vars ?? {}).map(([name, value]) => `--${name}: ${value};`);
        if (style.id === 'maximal') vars.push(`--doodle: ${doodle(set.color.text, set.color.primary)};`);
        if (vars.length) lines.push(`[data-style='${style.id}'][data-theme='${theme.id}'][data-mode='${mode}'] { ${vars.join(' ')} }`);
      }
    }
  }
  // Where a browser cannot blur what is behind glass, somebody asked for less of it, or a page lies on a photograph of its own, a tray is solid.
  const solid = (when = '') => `${any}[data-theme]${when} { --pane-fill: var(--read); --pane-blur: none; --clay-fill: linear-gradient(var(--surface), var(--surface)); }`;
  lines.push(solid(':has([data-photograph])'), `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { ${solid()} }`, `@media (prefers-reduced-transparency: reduce) { ${solid()} }`);
  return `${lines.join('\n')}\n`;
};

const css = (tokens) => {
  const fluid = ({ min, max }) => {
    if (min === max) return `${min}rem`;
    const slope = ((max - min) * 16) / (1280 - 360);
    // cqi is a hundredth of the page's own width, or of the window where there is no page around it.
    return `clamp(${min}rem, ${(min - (slope * 360) / 16).toFixed(4)}rem + ${(slope * 100).toFixed(4)}cqi, ${max}rem)`;
  };
  const lines = ['/* Generated by packages/ade/build.mjs. Do not edit. */', ':root {'];
  lines.push(`  --font-display: ${tokens.type.display};`, `  --font-reading: ${tokens.type.reading};`, `  --font-body: ${tokens.type.body};`, `  --font-code: ${tokens.type.code};`);
  for (const [name, step] of Object.entries(tokens.type.scale)) {
    lines.push(`  --type-${name}: ${fluid(step)};`, `  --line-${name}: ${step.line};`);
  }
  for (const [name, ms] of Object.entries({ ...tokens.motion.ui, ...tokens.motion.teach })) lines.push(`  --motion-${name}: ${ms}ms;`);
  for (const [name, curve] of Object.entries(tokens.motion.ease)) lines.push(`  --ease-${name}: cubic-bezier(${curve.join(', ')});`);
  for (const [name, s] of Object.entries(tokens.motion.spring)) lines.push(`  --spring-${name}: linear(${s.points.join(', ')});`, `  --time-${name}: ${s.settles}ms;`);
  lines.push(`  --gutter: ${fluid(tokens.layout.gutter)};`, `  --page-max: ${tokens.layout.page}rem;`, `  --target: ${tokens.access.target}px;`, `  --focus-width: ${tokens.access.focus}px;`, `  --focus-gap: ${tokens.access.focusGap}px;`);
  lines.push('}');
  const { under, least } = tokens.type.phone;
  const small = Object.entries(tokens.type.scale).filter(([, step]) => step.min < least).map(([name]) => `--type-${name}: ${least}rem;`);
  const quiet = ['text-muted', 'text-subtle', 'primary', 'primary-hover', 'primary-active', 'primary-text', 'accent-text'].map((name) => `--${name}: var(--${name}-clear);${ROOM_INKS.includes(name) ? ` --room-${name}: var(--${name}-clear);` : ''}`);
  lines.push('/* A page that has been drawn anew: its quiet and its coloured words are held to 5.5, and on a phone no letter is under 15 px. */',
    `[data-clear], [data-theme][data-mode][data-clear] { ${quiet.join(' ')} }`, `@media (width < ${under}rem) { [data-clear] { ${small.join(' ')} } }`);
  // Where the sun stands on the wall, and how warm it is, at four hours of the day.
  for (const [hour, l] of Object.entries(tokens.light)) lines.push(`${hour === 'day' ? ':root, ' : ''}[data-hour='${hour}'] { --sun: ${l.sun}; --sun-x: ${l.x}%; --sun-y: ${l.y}%; --sun-glow: ${l.glow}; }`);
  for (const theme of tokens.themes) {
    lines.push(`[data-theme='${theme.id}'] {`);
    for (const [name, px] of Object.entries(theme.shape)) lines.push(`  --shape-${name}: ${px}px;`);
    lines.push('}');
    for (const [mode, set] of Object.entries(theme.modes)) {
      lines.push(`[data-theme='${theme.id}'][data-mode='${mode}'] {`, `  color-scheme: ${mode};`);
      for (const [name, value] of Object.entries(set.color)) lines.push(`  --${name}: ${value};`);
      for (const [name, value] of Object.entries(set.shadow)) lines.push(`  --shadow-${name}: ${value};`);
      lines.push(...edges(mode, mode === 'dark' ? '#000000' : set.color.text), `  --texture: ${texture(theme.texture, set.color.text)};`, '}');
    }
  }
  // The base style: what the parts of a page are made of. A tinted part changes its own ink, and what lies on it
  // takes the room's ink back from the names that begin with room.
  // A world inside the page is a room of its own, so it says all of this again for itself.
  lines.push('[data-theme], [data-world] {', ...ROOM_INKS.map((name) => `  --room-${name}: var(--${name});`), ...Object.entries(base).map(([name, value]) => `  ${name}: ${value};`), '}');
  // Someone who asked the device for more contrast or less glass gets solid paper and a clear edge.
  const plain = "--tile-blur: none; --pane-blur: none; --tile-fill: linear-gradient(var(--surface), var(--surface)); --pane-fill: var(--surface);";
  lines.push(`@media (prefers-reduced-transparency: reduce) { [data-theme][data-mode] { ${plain} } }`, `@media (prefers-contrast: more) { [data-theme][data-mode] { ${plain} --tile-line: var(--text-muted); --pane-line: var(--text-muted); --border: var(--text-muted); --border-strong: var(--text); } }`);
  // A new room arrives as one movement. The browser can only move a colour that it knows is a colour, so each
  // token is registered. Nothing is photographed or covered meanwhile: every tap during the change still lands.
  const first = tokens.themes.find((t) => t.id === tokens.defaultTheme);
  const moving = [
    ...Object.entries(first.modes.light.color).map(([name, value]) => [`--${name}`, '<color>', value]),
    ...Object.entries(first.shape).map(([name, px]) => [`--shape-${name}`, '<length>', `${px}px`]),
  ];
  for (const [name, syntax, value] of moving) lines.push(`@property ${name} { syntax: '${syntax}'; inherits: true; initial-value: ${value}; }`);
  lines.push(
    // "still": the colours arrive at once, for somebody who asked for that and for a change that nobody made by hand.
    ":root[data-changing=''] {",
    `  transition-property: ${moving.map(([name]) => name).join(', ')};`,
    '  transition-duration: var(--motion-calm); transition-timing-function: var(--ease-move);',
    '}',
    // Without this a button would chase the moving colour with its own, slower one.
    ':root[data-changing] *, :root[data-changing] ::before, :root[data-changing] ::after { transition: none !important; }',
  );
  return `${lines.join('\n')}\n`;
};

/** Only the look studio reads these, so they are a file of their own. */
const contrastTs = (tokens) => `/** GENERATED by packages/ade/build.mjs. Do not edit. */
import type { ColourMode, StyleId, ThemeId } from './tokens';

/** The lowest contrast in each look, as it is composited: plain text, secondary text, words on a filled button or tile. */
export const CONTRAST: Record<StyleId, Record<ThemeId, Record<ColourMode, readonly [text: number, muted: number, filled: number]>>> = ${JSON.stringify(lowest(tokens))};
`;
const ts = (tokens) => {
  return `/* Generated by packages/ade/build.mjs. Do not edit. */
export type ThemeId = ${tokens.themes.map((t) => `'${t.id}'`).join(' | ')};
export type PlantKind = ${tokens.themes.map((t) => `'${t.plant.kind}'`).join(' | ')};
export type ColourMode = 'light' | 'dark';
/** What a page needs of a room before it is drawn: its wall, its plant and its material. What only a list of rooms shows is in rooms.ts. */
export interface Room {
  id: ThemeId;
  plant: { kind: PlantKind; ar: string; en: string };
  material: { roughness: number; metalness: number; clearcoat: number; sheen: number; key: number; fill: number };
  bg: Record<ColourMode, string>;
}
export const DEFAULT_THEME: ThemeId = '${tokens.defaultTheme}';
export const ROOMS: Room[] = ${JSON.stringify(tokens.themes.map((t) => ({ id: t.id, plant: t.plant, material: t.material, bg: { light: t.modes.light.color.bg, dark: t.modes.dark.color.bg } })), null, 2)};
export const MOTION = ${JSON.stringify({ ...tokens.motion, spring: undefined }, null, 2)} as const;
/** Springs for Motion. The same ones are in the style sheet as --spring-*. */
export const SPRING = ${JSON.stringify(Object.fromEntries(Object.entries(tokens.motion.spring).map(([name, { stiffness, damping, mass }]) => [name, { type: 'spring', stiffness, damping, mass }])))} as const;
/** The one of a mark that glides to the next choice, for the browser to follow by itself. */
export const GLIDE = { duration: ${tokens.motion.spring.glide.settles}, easing: 'linear(${tokens.motion.spring.glide.points.join(', ')})' } as const;

export type StyleId = ${tokens.styles.map((s) => `'${s.id}'`).join(' | ')};
export const DEFAULT_STYLE: StyleId = '${tokens.defaultStyle}';
export const STYLE_IDS: StyleId[] = ${JSON.stringify(tokens.styles.map((s) => s.id))};

export type Hour = ${Object.keys(tokens.light).map((h) => `'${h}'`).join(' | ')};
/** The hour at which each light of the day begins. */
export const LIGHT_FROM: Record<Hour, number> = ${JSON.stringify(Object.fromEntries(Object.entries(tokens.light).map(([hour, l]) => [hour, l.from])))};
export const LAYOUT = ${JSON.stringify(tokens.layout)} as const;
`;
};

/** Names, moods, sources and small previews: for the pages where a look is chosen, and for no other. */
const roomsTs = (tokens) => {
  const slim = tokens.themes.map((t) => ({
    id: t.id, name: t.name, mood: t.mood, reference: t.reference, plant: t.plant,
    preview: Object.fromEntries(['light', 'dark'].map((m) => {
      const c = t.modes[m].color;
      return [m, { bg: c.bg, surface: c.surface, feature: c.feature, action: c['feature-action'], text: c.text, nav: c['nav-bg'] }];
    })),
  }));
  return `/* Generated by packages/ade/build.mjs. Do not edit. */
import type { ColourMode, Hour, Room, StyleId, ThemeId } from './tokens';

export interface ThemeInfo {
  id: ThemeId;
  name: { ar: string; en: string };
  mood: { ar: string; en: string };
  reference: string[];
  plant: Room['plant'];
  preview: Record<ColourMode, { bg: string; surface: string; feature: string; action: string; text: string; nav: string }>;
}
export const THEMES: ThemeInfo[] = ${JSON.stringify(slim, null, 2)};
export interface StyleInfo { id: StyleId; name: { ar: string; en: string }; idea: { ar: string; en: string }; reference: string }
export const STYLES: StyleInfo[] = ${JSON.stringify(tokens.styles.map(({ id, name, idea, reference }) => ({ id, name, idea, reference })), null, 2)};
/** The light of the day. \`from\` is the hour at which it begins; key, fill and rim are lamps of the live scenes. */
export const LIGHT: Record<Hour, { from: number; name: { ar: string; en: string }; sun: string; x: number; y: number; glow: number; key: number; fill: number; rim: number; angle: [number, number, number] }> = ${JSON.stringify(tokens.light)};
`;
};

/** The inks of a page that is drawn anew are not in the Figma file yet. */
const inFigma = (colours) => Object.fromEntries(Object.entries(colours).filter(([name]) => !name.endsWith('-clear')));
/** Two-axis variables for Figma: identity (six modes) x appearance (light, dark). */
const figma = (tokens) => ({
  collections: {
    identity: { modes: tokens.themes.map((t) => t.name.en) },
    appearance: { modes: ['Light', 'Dark'] },
  },
  names: Object.keys(inFigma(tokens.themes[0].modes.light.color)).filter((n) => !['glass', 'scrim', 'feature-line'].includes(n)),
  values: Object.fromEntries(tokens.themes.map((t) => [t.name.en, { light: inFigma(t.modes.light.color), dark: inFigma(t.modes.dark.color), shape: t.shape }])),
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tokens = build();
  write(resolve(here, 'tokens.json'), `${JSON.stringify(tokens, null, 1)}\n`);
  write(resolve(here, 'figma-variables.json'), `${JSON.stringify(figma(tokens), null, 1)}\n`);
  write(resolve(root, 'apps/web/src/ade/tokens.css'), css(tokens));
  write(resolve(root, 'apps/web/src/ade/styles.css'), css8(tokens));
  // Fetched with the first page that is a world, and by nobody else.
  write(resolve(root, 'apps/web/src/ade/worlds.css'), `/* Generated by packages/ade/build.mjs. Do not edit. */\n${tokens.worlds.map((w) => worldCss(w, edges, tokens.type)).join('\n')}\n`);
  write(resolve(root, 'apps/web/src/ade/tokens.ts'), ts(tokens));
  write(resolve(root, 'apps/web/src/ade/rooms.ts'), roomsTs(tokens));
  write(resolve(root, 'apps/web/src/ade/contrast.ts'), contrastTs(tokens));
  console.log(`ADE ${tokens.version}: ${tokens.themes.length} identities x 2 modes, ${Object.keys(tokens.themes[0].modes.light.color).length} colours each, ${tokens.styles.length} styles`);
}
