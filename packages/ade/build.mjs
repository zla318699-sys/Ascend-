import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { alpha, atLightness, contrast, ensure, hexToOklch, luminance, mix, shift } from './color.mjs';
import { source } from './source.mjs';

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

const colours = (theme, mode) => {
  const s = theme[mode];
  const dark = mode === 'dark';
  const paper = dark ? '#FFFFFF' : s.surface;
  const deep = dark ? s.bg : s.ink;
  const sunken = dark ? shift(s.bg, { l: -0.022 }) : mix(s.bg, s.ink, 0.035);
  const raised = dark ? shift(s.surface, { l: 0.03 }) : mix(s.surface, '#FFFFFF', 0.6);
  const reading = [s.bg, s.surface, raised, sunken];

  // Hover and pressed move away from the label colour, so contrast only improves.
  const fill = (hex, darkInk = deep, lightInk = paper) => {
    const on = inkOn(hex, darkInk, lightInk);
    const away = luminance(on) > luminance(hex) ? -1 : 1;
    const base = ensure(hex, on, 4.5);
    return { base, hover: shift(base, { l: away * 0.035 }), active: shift(base, { l: away * 0.065 }), on };
  };
  const soft = (hex, amount) => {
    const bg = mix(s.surface, hex, amount);
    return { bg, on: ensure(dark ? s.ink : mix(hex, s.ink, 0.45), bg, 4.5) };
  };

  const primary = fill(s.primary);
  const secondary = fill(s.secondary);
  const accent = fill(s.accent);
  const primarySoft = soft(s.primary, dark ? 0.16 : 0.2);
  const secondarySoft = soft(s.secondary, dark ? 0.14 : 0.3);
  const accentSoft = soft(s.accent, dark ? 0.16 : 0.42);
  const featureDeep = shift(s.feature, { l: luminance(s.featureInk) > luminance(s.feature) ? -0.045 : 0.045 });
  const text = ensure(s.ink, reading, 7);
  const navInk = inkOn(s.navBg, s.ink, dark ? s.ink : s.surface);
  const navActive = theme.id === 'coffee-brown' && !dark ? s.secondary : s.surface;

  const status = Object.fromEntries(
    Object.entries(STATUS).flatMap(([name, hue]) => {
      const tone = dark ? atLightness(hue, 0.76) : hue;
      const f = fill(tone, dark ? s.bg : s.ink, '#FFFFFF');
      const bg = mix(s.surface, tone, dark ? 0.16 : 0.2);
      return [
        [name, f.base],
        [`on-${name}`, f.on],
        [`${name}-soft`, bg],
        [`${name}-text`, ensure(tone, [...reading, bg], 4.5)],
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
    text,
    'text-muted': ensure(mix(s.ink, s.bg, dark ? 0.3 : 0.24), reading, 4.5),
    'text-subtle': ensure(mix(s.ink, s.bg, dark ? 0.42 : 0.36), reading, 4.5),
    primary: primary.base,
    'primary-hover': primary.hover,
    'primary-active': primary.active,
    'on-primary': primary.on,
    'primary-soft': primarySoft.bg,
    'on-primary-soft': primarySoft.on,
    'primary-text': ensure(s.primary, reading, 4.5),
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
    'accent-text': ensure(s.accent, reading, 4.5),
    feature: s.feature,
    'feature-deep': featureDeep,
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

export const build = () => ({
  version: source.version,
  generated: 'packages/ade/build.mjs - do not edit by hand',
  authority: source.authority,
  defaultTheme: source.defaultTheme,
  type: source.type,
  space: source.space,
  motion: source.motion,
  themes: source.themes.map(({ light, dark, charts, ...theme }) => {
    const full = { ...theme, light, dark, charts };
    return {
      ...theme,
      modes: {
        light: { color: colours(full, 'light'), shadow: shadows(full, 'light') },
        dark: { color: colours(full, 'dark'), shadow: shadows(full, 'dark') },
      },
    };
  }),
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

const css = (tokens) => {
  const fluid = ({ min, max }) => {
    if (min === max) return `${min}rem`;
    const slope = ((max - min) * 16) / (1280 - 360);
    return `clamp(${min}rem, ${(min - (slope * 360) / 16).toFixed(4)}rem + ${(slope * 100).toFixed(4)}vw, ${max}rem)`;
  };
  const lines = ['/* Generated by packages/ade/build.mjs. Do not edit. */', ':root {'];
  lines.push(`  --font-display: ${tokens.type.display};`, `  --font-body: ${tokens.type.body};`, `  --font-code: ${tokens.type.code};`);
  for (const [name, step] of Object.entries(tokens.type.scale)) {
    lines.push(`  --type-${name}: ${fluid(step)};`, `  --line-${name}: ${step.line};`);
  }
  for (const [name, ms] of Object.entries({ ...tokens.motion.ui, ...tokens.motion.teach })) lines.push(`  --motion-${name}: ${ms}ms;`);
  for (const [name, curve] of Object.entries(tokens.motion.ease)) lines.push(`  --ease-${name}: cubic-bezier(${curve.join(', ')});`);
  lines.push('}');
  for (const theme of tokens.themes) {
    lines.push(`[data-theme='${theme.id}'] {`);
    for (const [name, px] of Object.entries(theme.shape)) lines.push(`  --shape-${name}: ${px}px;`);
    lines.push('}');
    for (const [mode, set] of Object.entries(theme.modes)) {
      lines.push(`[data-theme='${theme.id}'][data-mode='${mode}'] {`, `  color-scheme: ${mode};`);
      for (const [name, value] of Object.entries(set.color)) lines.push(`  --${name}: ${value};`);
      for (const [name, value] of Object.entries(set.shadow)) lines.push(`  --shadow-${name}: ${value};`);
      lines.push(`  --texture: ${texture(theme.texture, set.color.text)};`, '}');
    }
  }
  // A new room arrives as one movement. The browser can only move a colour that it knows is a colour, so each
  // token is registered. Nothing is photographed or covered meanwhile: every tap during the change still lands.
  const first = tokens.themes.find((t) => t.id === tokens.defaultTheme);
  const moving = [
    ...Object.entries(first.modes.light.color).map(([name, value]) => [`--${name}`, '<color>', value]),
    ...Object.entries(first.shape).map(([name, px]) => [`--shape-${name}`, '<length>', `${px}px`]),
  ];
  for (const [name, syntax, value] of moving) lines.push(`@property ${name} { syntax: '${syntax}'; inherits: true; initial-value: ${value}; }`);
  lines.push(
    ':root[data-changing] {',
    `  transition-property: ${moving.map(([name]) => name).join(', ')};`,
    '  transition-duration: var(--motion-calm); transition-timing-function: var(--ease-move);',
    '}',
    // Without this a button would chase the moving colour with its own, slower one.
    ':root[data-changing] *, :root[data-changing] ::before, :root[data-changing] ::after { transition: none !important; }',
  );
  return `${lines.join('\n')}\n`;
};

const ts = (tokens) => {
  const slim = tokens.themes.map((t) => ({
    id: t.id, name: t.name, mood: t.mood, reference: t.reference, plant: t.plant, material: t.material,
    preview: Object.fromEntries(['light', 'dark'].map((m) => {
      const c = t.modes[m].color;
      return [m, { bg: c.bg, surface: c.surface, feature: c.feature, action: c['feature-action'], text: c.text, nav: c['nav-bg'] }];
    })),
  }));
  return `/* Generated by packages/ade/build.mjs. Do not edit. */
export type ThemeId = ${tokens.themes.map((t) => `'${t.id}'`).join(' | ')};
export type PlantKind = ${tokens.themes.map((t) => `'${t.plant.kind}'`).join(' | ')};
export type ColourMode = 'light' | 'dark';
export interface ThemeInfo {
  id: ThemeId;
  name: { ar: string; en: string };
  mood: { ar: string; en: string };
  reference: string[];
  plant: { kind: PlantKind; ar: string; en: string };
  material: { roughness: number; metalness: number; clearcoat: number; sheen: number; key: number; fill: number };
  preview: Record<ColourMode, { bg: string; surface: string; feature: string; action: string; text: string; nav: string }>;
}
export const DEFAULT_THEME: ThemeId = '${tokens.defaultTheme}';
export const THEMES: ThemeInfo[] = ${JSON.stringify(slim, null, 2)};
export const MOTION = ${JSON.stringify(tokens.motion, null, 2)} as const;
`;
};

/** Two-axis variables for Figma: identity (six modes) x appearance (light, dark). */
const figma = (tokens) => ({
  collections: {
    identity: { modes: tokens.themes.map((t) => t.name.en) },
    appearance: { modes: ['Light', 'Dark'] },
  },
  names: Object.keys(tokens.themes[0].modes.light.color).filter((n) => !['glass', 'scrim', 'feature-line'].includes(n)),
  values: Object.fromEntries(tokens.themes.map((t) => [t.name.en, { light: t.modes.light.color, dark: t.modes.dark.color, shape: t.shape }])),
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tokens = build();
  write(resolve(here, 'tokens.json'), `${JSON.stringify(tokens, null, 2)}\n`);
  write(resolve(here, 'figma-variables.json'), `${JSON.stringify(figma(tokens), null, 1)}\n`);
  write(resolve(root, 'apps/web/src/ade/tokens.css'), css(tokens));
  write(resolve(root, 'apps/web/src/ade/tokens.ts'), ts(tokens));
  console.log(`ADE ${tokens.version}: ${tokens.themes.length} identities x 2 modes, ${Object.keys(tokens.themes[0].modes.light.color).length} colours each`);
}
