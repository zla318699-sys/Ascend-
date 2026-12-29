/**
 * The worlds. A subject has a place that is drawn for it (docs/adr/0023), and this is what the app draws on top of that
 * picture: sky, light, names, the card, the bar. The owner chose the look from pictures on 29 December 2026.
 *
 * A world has a night and a day of its own. Its picture is the same in both. What a page is made of besides comes from the
 * same rule as the colours of a room, so a dialog or a field that opens in a world belongs to it.
 */
import { alpha } from './color.mjs';

/** Every world has the same button, the same light on its track and the same signs. Only the place changes. */
const everywhere = {
  gold: ['#FFD24F', '#FFC01C'], 'gold-flat': '#FFC62B', 'gold-lip': '#DE9100', 'on-gold': '#3B2300',
  here: '#FFF7E2', 'on-here': '#2B2150', 'on-here-muted': '#7A4B00', 'here-mark': '#DE9100',
  ring: '#FFC45E', 'ring-outer': '#FFEFD0',
  // Each sign has a shape of its own, so none of them is told by its colour.
  signs: { understood: '#0B7D60', fading: '#B85200', 'not-yet': '#6F6A8A' },
  star: '#FFF6DA', 'moon-face': '#FFF1C2', 'moon-spot': '#EBCB7D', 'moon-edge': '#C99B3F',
  'gold-shadow': '0 3px 0 #DE9100, 0 6px 12px rgb(191 120 0 / 0.3)', 'gold-shadow-down': '0 1px 0 #DE9100, 0 3px 8px rgb(191 120 0 / 0.3)',
  // While a sheet is open the road rests behind it.
  rest: 'rgb(8 6 40 / 0.6)',
  // What is lighter than the sky without covering it: a round button on it, and the parts that are not done yet.
  'sky-soft': alpha('#FFFFFF', 0.1), 'track-off': alpha('#FFFFFF', 0.28),
  // Light that falls on the ground, as three numbers, because each place has its own strength.
  glow: { pink: '255 111 176', gold: '255 178 30', cyan: '53 211 220', mint: '79 217 139', here: '142 102 255', dim: '201 138 102', moon: '255 217 138', ground: '255 227 160' },
};
const plant = { leaf: '#8FB094', leafDeep: '#648A6E', stem: '#8A8F78', bloom: '#FFC62B', core: '#FFC62B' };

const sources = [
  {
    id: 'switching',
    name: { ar: 'الليل المنوّر', en: 'The lit night' },
    // What the picture has where it is plain, and its hills: art/worlds/switching.py.
    picture: { ground: '#201D85', hills: ['#110767', '#1D1688'] },
    cable: { cable: '#A4F9F6', 'cable-edge': '#7CE3F2', 'cable-lit': '#D3FFFC', 'cable-glow': '#3F9BFF', 'cable-off': '#7B73C4', 'cable-off-lit': '#968FD2', 'cable-off-shadow': alpha('#1A1463', 0.55) },
    dark: {
      room: { bg: '#1E1A5E', surface: '#322D78', ink: '#FBF8FF', primary: '#D9D3FF', secondary: '#8E87D6', accent: '#FFC62B', feature: '#3A358A', featureInk: '#FBF8FF', featureAction: '#FFC62B', navBg: '#211D58', window: '#241C63', ...plant },
      quiet: '#CFC9F0',
      sky: [[0, '#120F38'], [0.45, '#241C63'], [0.8, '#4D3A97'], [1, '#8A5FB4']],
      own: {
        'on-sky': '#FBF8FF', 'on-sky-muted': '#DAD4F8', 'star-strength': 1, card: ['#3A358A', '#2A2668'], 'card-line': alpha('#B0A8F5', 0.36), bar: '#211D58',
        'picture-light': 'none', 'page-ground': '#1E1A5E', 'tile-mark': '#FFC62B', label: { colour: '#1C1850', a: 0.91 }, 'label-line': alpha('#A79FF0', 0.25), soft: { colour: '#FFFFFF', a: 0.05 }, count: '#FF8FC8', 'on-count': '#2B1D52', lift: 0.5,
      },
    },
    light: {
      room: { bg: '#F5F3FC', surface: '#FFFFFF', ink: '#292250', primary: '#443FB0', secondary: '#CFC9EA', accent: '#FFC62B', feature: '#26225E', featureInk: '#FBF8FF', featureAction: '#FFC62B', navBg: '#FFFFFF', window: '#4B409E', ...plant },
      quiet: '#5D5688',
      sky: [[0, '#2B2A78'], [0.5, '#4B409E'], [0.8, '#8F64BF'], [1, '#F0AFC0']],
      own: {
        'on-sky': '#FBF8FF', 'on-sky-muted': '#F1EDFF', 'star-strength': 0.5, card: ['#FFFFFF', '#F5F3FC'], 'card-line': '#CFC9EA', bar: '#FFFFFF',
        'picture-light': 'brightness(1.1) saturate(0.96)', 'page-ground': '#2B2A78', 'tile-mark': '#443FB0', label: { colour: '#FFFFFF', a: 0.96 }, 'label-line': '#CFC9EA', soft: { colour: '#443FB0', a: 0.055 }, count: '#B0246F', 'on-count': '#FFFFFF', lift: 0.28,
      },
    },
  },
];
const CHARTS = ['#7CE3F2', '#FFC62B', '#FF8FC8', '#8FB094', '#D9D3FF', '#C98A66'];

/** `colours` is the rule that makes a room out of its few colours: build.mjs. */
export const makeWorlds = (colours) => sources.map(({ id, name, picture, cable, ...by }) => ({
  id,
  name,
  modes: Object.fromEntries(['light', 'dark'].map((mode) => {
    const { room, quiet, sky, own } = by[mode];
    const made = colours({ id, charts: CHARTS, [mode]: room }, mode);
    // A page of a world is drawn anew, so its quiet words are the clear ones from the beginning.
    const clear = Object.fromEntries(Object.entries(made).filter(([key]) => key.endsWith('-clear')).flatMap(([key, value]) => [[key.replace('-clear', ''), value], [key, value]]));
    const color = { ...made, ...clear, text: room.ink, 'text-muted': quiet, 'text-muted-clear': quiet, 'text-subtle': quiet, 'text-subtle-clear': quiet };
    return [mode, { color, own: { ...everywhere, ...picture, ...cable, sky, ...own } }];
  })),
}));

const film = ({ colour, a }) => alpha(colour, a);
const down = (stops) => `linear-gradient(180deg, ${stops.join(', ')})`;
/** What the style sheet calls each of them. */
export const worldCss = ({ id, modes }, edges, type) => Object.entries(modes).map(([mode, { color, own }]) => {
  const { sky, card, gold, label, soft, signs, glow, hills, lift, ...plain } = own;
  const vars = {
    ...color, ...plain,
    'sky-top': sky[0][1], sky: down(sky.map(([at, hex]) => `${hex} ${Math.round(at * 100)}%`)), 'card-fill': down(card), 'gold-fill': down(gold), 'label-fill': film(label), 'soft-fill': film(soft),
    ...Object.fromEntries(Object.entries(signs).map(([state, hex]) => [`sign-${state}`, hex])),
    ...Object.fromEntries(Object.entries(glow).map(([name, rgb]) => [`glow-${name}`, rgb])),
    'card-shadow': `0 8px 20px rgb(5 3 33 / ${lift})`, 'label-shadow': `0 4px 12px rgb(5 3 33 / ${(lift * 0.8).toFixed(2)})`,
  };
  return [`[data-mode='${mode}'] [data-world='${id}'] {`, `  color-scheme: ${mode};`, ...Object.entries(vars).map(([key, value]) => `  --${key}: ${value};`), ...edges(mode, mode === 'dark' ? '#000000' : color.text), `  --font-display: ${type.world};`, '}'].join('\n');
}).join('\n');

