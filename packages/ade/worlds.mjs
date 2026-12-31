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
        page: {
          soft: '#2C2870', chosen: '#4A4497', line: '#6A64B4', 'step-off': '#45408E', off: '#3B377F', 'off-lip': '#2C2869', 'on-off': '#C3BDEB', mark: { colour: '#FFC62B', a: 0.3 },
          wrong: '#4A2F3F', 'wrong-line': '#8C5A4A', 'on-wrong': '#FFD9AE', 'on-wrong-quiet': '#FFE9D2', right: '#A5F0D6', 'right-soft': '#24455F', 'right-line': '#3F7F86',
          tray: ['#433E97', '#35307F'], floor: ['#28246A', '#211D5B'], 'floor-in': 'inset 0 2px 6px rgb(6 4 40 / 0.55), inset 0 -1px 0 rgb(255 255 255 / 0.08)',
          wire: '#7D75CC', 'wire-lit': '#9D96E4', 'wire-on': '#35AB8D', 'wire-on-lit': '#74D3BA', 'wire-idle': '#4A4596', 'wire-idle-lit': '#5D57AB', 'wire-shadow': alpha('#281E64', 0.16),
          lift: '0 8px 18px rgb(5 3 33 / 0.4)', low: '0 3px 10px rgb(5 3 33 / 0.35)', thing: 'drop-shadow(0 5px 7px rgb(4 2 30 / 0.55))',
        },
      },
    },
    light: {
      room: { bg: '#F5F3FC', surface: '#FFFFFF', ink: '#292250', primary: '#443FB0', secondary: '#CFC9EA', accent: '#FFC62B', feature: '#26225E', featureInk: '#FBF8FF', featureAction: '#FFC62B', navBg: '#FFFFFF', window: '#4B409E', ...plant },
      quiet: '#5D5688',
      sky: [[0, '#2B2A78'], [0.5, '#4B409E'], [0.8, '#8F64BF'], [1, '#F0AFC0']],
      own: {
        'on-sky': '#FBF8FF', 'on-sky-muted': '#F1EDFF', 'star-strength': 0.5, card: ['#FFFFFF', '#F5F3FC'], 'card-line': '#CFC9EA', bar: '#FFFFFF',
        'picture-light': 'brightness(1.1) saturate(0.96)', 'page-ground': '#2B2A78', 'tile-mark': '#443FB0', label: { colour: '#FFFFFF', a: 0.96 }, 'label-line': '#CFC9EA', soft: { colour: '#443FB0', a: 0.055 }, count: '#B0246F', 'on-count': '#FFFFFF', lift: 0.28,
        page: {
          soft: '#EDEAFB', chosen: '#FFFFFF', line: '#CFC9EA', 'step-off': '#DAD5EF', off: '#E4E0F2', 'off-lip': '#D3CEE6', 'on-off': '#524C76', mark: { colour: '#FFE39A', a: 1 },
          wrong: '#FFF0E0', 'wrong-line': '#F3CFA6', 'on-wrong': '#5E2C0E', 'on-wrong-quiet': '#6E3B1B', right: '#084F3D', 'right-soft': '#E1F3EB', 'right-line': '#A9D9C6',
          tray: ['#FFFFFF', '#F3F0FA'], floor: ['#E2DEF8', '#D8D3F3'], 'floor-in': 'inset 0 2px 5px rgb(58 47 122 / 0.2), inset 0 -1px 0 rgb(255 255 255 / 0.8)',
          wire: '#9A92DD', 'wire-lit': '#B9B2EF', 'wire-on': '#35AB8D', 'wire-on-lit': '#74D3BA', 'wire-idle': '#C8C1E8', 'wire-idle-lit': '#DDD8F3', 'wire-shadow': alpha('#281E64', 0.16),
          lift: '0 6px 16px rgb(58 47 122 / 0.14)', low: '0 3px 10px rgb(58 47 122 / 0.11)', thing: 'drop-shadow(0 5px 6px rgb(52 40 120 / 0.28))',
        },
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

const film = ({ colour, a }) => (a === 1 ? colour : alpha(colour, a));
const down = (stops, angle = 180) => `linear-gradient(${angle}deg, ${stops.join(', ')})`;
/** What the page of a lesson is made of, inside its world: a tray with a drawing on it, a mistake, what was right, a marked line. */
const pageVars = ({ tray, floor, mark, ...plain }) => Object.fromEntries(Object.entries({ ...plain, tray: down(tray), floor: down(floor, 168), mark: film(mark) }).map(([name, value]) => [`page-${name}`, value]));
/** What the style sheet calls each of them. */
export const worldCss = ({ id, modes }, edges, type) => Object.entries(modes).map(([mode, { color, own }]) => {
  const { sky, card, gold, label, soft, signs, glow, hills, lift, page, ...plain } = own;
  const vars = {
    ...color, ...plain, ...pageVars(page),
    'sky-top': sky[0][1], sky: down(sky.map(([at, hex]) => `${hex} ${Math.round(at * 100)}%`)), 'card-fill': down(card), 'gold-fill': down(gold), 'label-fill': film(label), 'soft-fill': film(soft),
    ...Object.fromEntries(Object.entries(signs).map(([state, hex]) => [`sign-${state}`, hex])),
    ...Object.fromEntries(Object.entries(glow).map(([name, rgb]) => [`glow-${name}`, rgb])),
    'card-shadow': `0 8px 20px rgb(5 3 33 / ${lift})`, 'label-shadow': `0 4px 12px rgb(5 3 33 / ${(lift * 0.8).toFixed(2)})`,
  };
  return [`[data-mode='${mode}'] [data-world='${id}'] {`, `  color-scheme: ${mode};`, ...Object.entries(vars).map(([key, value]) => `  --${key}: ${value};`), ...edges(mode, mode === 'dark' ? '#000000' : color.text), `  --font-display: ${type.world};`, '}'].join('\n');
}).join('\n');

