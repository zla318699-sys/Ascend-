/**
 * The worlds. A subject has a place that is drawn for it (docs/adr/0023), and this is what the app draws on top of that
 * picture: sky, light, names, the card, the bar. The owner chose the look from pictures on 29 December 2026.
 *
 * A world has a night and a day of its own. Its picture is the same in both. What a page is made of besides comes from the
 * same rule as the colours of a room, so a dialog or a field that opens in a world belongs to it.
 */
import { alpha, ensure, over } from './color.mjs';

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

/**
 * The six places of the second term, which the owner chose from pictures on 2 January 2027. Their ground goes up to the top
 * of the page, so the words there have a veil of its colour behind them. A lesson is a calm page in the colour of its subject.
 * Each says what is its own; everything else follows from that.
 */
const term = ({ id, name, ground, hills, page, pale = page, ink, main, deep, raise, step, veil, sky = {}, edge, calm = 'brightness(0.72) saturate(1.06)' }) => {
  const white = '#FFFFFF', wash = (t, to = main) => over(to, t, white);
  const make = (dark) => {
    const on = dark || veil.white ? '#FFFFFF' : ink, back = dark ? deep : veil.colour;
    const surface = dark ? raise : white, bg = dark ? deep : wash(0.045);
    const text = dark ? '#FFF9F4' : ink;
    const soft = dark ? over(white, 0.035, raise) : wash(0.09), line = dark ? over(white, 0.2, raise) : wash(0.24);
    const floor = dark ? [over(raise, 0.35, deep), over(raise, 0.2, deep)] : [wash(0.13), wash(0.18)];
    const quiet = ensure(dark ? over(main, 0.16, white) : over(white, 0.1, ink), [bg, surface, soft, ...(dark ? [over(white, 0.07, raise)] : [])], 5.8);
    const chosen = dark ? over(white, 0.1, raise) : white;
    const bright = ensure(dark ? over(white, 0.5, main) : main, [bg, surface, soft, chosen, ...floor], 5.8);
    const off = dark ? over(white, 0.09, raise) : wash(0.14, ink);
    return {
      room: { bg, surface, ink: text, primary: bright, secondary: dark ? over(white, 0.3, raise) : line, accent: '#FFC62B', feature: dark ? over(white, 0.05, raise) : deep, featureInk: '#FFFFFF', featureAction: '#FFC62B', navBg: dark ? over(raise, 0.4, deep) : white, window: dark ? deep : main, ...plant },
      quiet,
      sky: [[0, back], [1, back]],
      own: {
        veil: back, 'on-sky': on, 'on-sky-muted': on === white ? over(back, 0.04, white) : ensure(over(white, 0.04, ink), [back], 6), 'star-strength': 0, 'picture-light': dark ? calm : 'brightness(1)',
        'sky-soft': alpha(on, 0.12), 'track-off': alpha(on, 0.3),
        card: dark ? [over(white, 0.05, raise), raise] : [white, wash(0.04)], 'card-line': dark ? alpha(over(white, 0.5, main), 0.36) : line, bar: dark ? over(raise, 0.4, deep) : white,
        'page-ground': dark ? deep : pale, 'tile-mark': dark ? '#FFC62B' : main, label: dark ? { colour: over(raise, 0.3, deep), a: 0.92 } : { colour: white, a: 0.97 }, 'label-line': dark ? alpha(over(white, 0.5, main), 0.25) : line,
        soft: dark ? { colour: white, a: 0.05 } : { colour: main, a: 0.055 }, count: dark ? '#FF9DB4' : '#B0246F', 'on-count': dark ? '#33101F' : white, lift: dark ? 0.5 : 0.24, 'ring-edge': edge,
        page: {
          soft, chosen, line, 'step-off': dark ? over(white, 0.12, raise) : wash(0.17), off, 'off-lip': dark ? over(deep, 0.3, raise) : wash(0.22, ink), 'on-off': ensure(dark ? over(main, 0.2, white) : over(white, 0.06, ink), [off], 5.8), mark: dark ? { colour: '#FFC62B', a: 0.24 } : { colour: '#FFE39A', a: 1 },
          wrong: dark ? '#4A2F2A' : '#FFF0E0', 'wrong-line': dark ? '#8C5A4A' : '#F3CFA6', 'on-wrong': dark ? '#FFD9AE' : '#5E2C0E', 'on-wrong-quiet': dark ? '#FFE9D2' : '#6E3B1B', right: dark ? '#A5F0D6' : '#084F3D', 'right-soft': dark ? '#1E4A42' : '#E1F3EB', 'right-line': dark ? '#3F7F72' : '#A9D9C6',
          tray: dark ? [over(white, 0.07, raise), raise] : [white, wash(0.05)], floor, 'floor-in': dark ? 'inset 0 2px 6px rgb(0 0 0 / 0.45), inset 0 -1px 0 rgb(255 255 255 / 0.08)' : `inset 0 2px 5px ${alpha(ink, 0.18)}, inset 0 -1px 0 rgb(255 255 255 / 0.8)`,
          wire: dark ? over(white, 0.3, raise) : wash(0.5), 'wire-lit': dark ? over(white, 0.45, raise) : wash(0.34), 'wire-on': '#35AB8D', 'wire-on-lit': '#74D3BA', 'wire-idle': dark ? over(white, 0.14, raise) : wash(0.26), 'wire-idle-lit': dark ? over(white, 0.22, raise) : wash(0.15), 'wire-shadow': alpha(ink, 0.16),
          lift: `0 ${dark ? '8px 18px' : '6px 16px'} ${dark ? 'rgb(0 0 0 / 0.38)' : alpha(ink, 0.13)}`, low: `0 3px 10px ${dark ? 'rgb(0 0 0 / 0.32)' : alpha(ink, 0.1)}`, thing: `drop-shadow(0 5px 6px ${dark ? 'rgb(0 0 0 / 0.5)' : alpha(ink, 0.26)})`,
        },
        ...sky,
      },
    };
  };
  // The line between the two ideas that a lesson ties together is the same gold as the light round a stand.
  const cable = { cable: '#FFD873', 'cable-edge': '#F0A51C', 'cable-lit': '#FFF3CE', 'cable-glow': '#FFC53A', 'cable-off': step.off[1], 'cable-off-lit': step.off[0], 'cable-off-shadow': alpha(ink, 0.3), step: step.off[0], 'step-side': step.off[1], 'step-mark': step.off[2], 'step-on': step.on[0], 'step-on-side': step.on[1], 'step-on-mark': step.on[2] };
  return { id, name, picture: { ground, hills }, cable, dark: make(true), light: make(false) };
};
sources.push(
  term({ id: 'market', name: { ar: 'سوق المشاريع', en: 'The market' }, ground: '#F0B3BE', hills: ['#F8C6CD', '#E9A2B0'], page: '#F6CBD2', ink: '#3F1428', main: '#94204C', deep: '#2E0F1E', raise: '#4B1D33', veil: { colour: '#F8CBD2' }, edge: '#9A5200',
    step: { off: ['#FFF4EC', '#DDB4B4', '#FFF4EC'], on: ['#FFD45E', '#DE9A1E', '#FFD45E'] } }),
  term({ id: 'canopy', name: { ar: 'الشجرة الكبيرة', en: 'The big tree' }, ground: '#1F8A55', hills: ['#35AD70', '#187A4A'], page: '#14603D', ink: '#11301F', main: '#1B6B45', deep: '#0C2619', raise: '#1A4230', veil: { colour: '#0B4D2E', white: true }, edge: '#7A4A06', calm: 'brightness(0.7) saturate(1.05)',
    step: { off: ['#B5794A', '#8A5330', '#5FC561'], on: ['#FFE07A', '#C98A1E', '#B2E35E'] } }),
  term({ id: 'harbour', name: { ar: 'المينا', en: 'The harbour' }, ground: '#35BBC7', hills: ['#5CCBD2', '#22A9B8'], page: '#9EDFE4', ink: '#0A2B3A', main: '#0B6178', deep: '#07222D', raise: '#123F50', veil: { colour: '#6FD0D8' }, edge: '#9A5A00',
    step: { off: ['#E3F2F4', '#9CC3CD', '#E3F2F4'], on: ['#FFD763', '#D08D1B', '#FFD763'] } }),
  term({ id: 'space', name: { ar: 'الفضا', en: 'Space' }, ground: '#22105E', hills: ['#3E1379', '#120742'], page: '#1B0F4C', ink: '#231650', main: '#5A35BF', deep: '#150C3A', raise: '#2B1D63', veil: { colour: '#170B45', white: true }, edge: 'none', calm: 'brightness(0.9)',
    step: { off: ['#B9B5F2', '#8D88CF', '#B9B5F2'], on: ['#FFD45E', '#FFC53A', '#FFF0A8'] } }),
  term({ id: 'robots', name: { ar: 'بيت الروبوتات', en: 'The robots’ house' }, ground: '#C3B5F3', hills: ['#D0C4F7', '#B3A3EC'], page: '#DCD3FA', ink: '#291F50', main: '#5D3DC4', deep: '#1B1536', raise: '#33295E', veil: { colour: '#D3C9F8' }, edge: '#9A5A00',
    step: { off: ['#E6E0F8', '#CFC6EE', '#E6E0F8'], on: ['#FFD45E', '#DE9A1E', '#FFD45E'] } }),
  term({ id: 'hive', name: { ar: 'خلية النحل', en: 'The beehive' }, ground: '#F5B745', hills: ['#F7C767', '#EFA02C'], page: '#FBD98E', ink: '#3E2006', main: '#8A4700', deep: '#2A1706', raise: '#47290E', veil: { colour: '#FACB6B' }, edge: '#8A4700',
    step: { off: ['#F4EAD3', '#CDB689', '#DDD0B2'], on: ['#FFFFFF', '#E3C27C', '#FF9A3C'] } }),
);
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

/** How much of its colour a veil has on the way down. The last words end at seven tenths of it. */
export const VEIL = [[0, 0.94], [60, 0.86], [76, 0.62], [100, 0]];
const film = ({ colour, a }) => (a === 1 ? colour : alpha(colour, a));
const down = (stops, angle = 180) => `linear-gradient(${angle}deg, ${stops.join(', ')})`;
/** What the page of a lesson is made of, inside its world: a tray with a drawing on it, a mistake, what was right, a marked line. */
const pageVars = ({ tray, floor, mark, ...plain }) => Object.fromEntries(Object.entries({ ...plain, tray: down(tray), floor: down(floor, 168), mark: film(mark) }).map(([name, value]) => [`page-${name}`, value]));
/** What the style sheet calls each of them. */
export const worldCss = ({ id, modes }, edges, type) => Object.entries(modes).map(([mode, { color, own }]) => {
  const { sky, veil, card, gold, label, soft, signs, glow, hills, lift, page, ...plain } = own;
  const vars = {
    ...color, ...plain, ...pageVars(page),
    'sky-top': sky[0][1], sky: down(veil ? VEIL.map(([at, a]) => `${alpha(veil, a)} ${at}%`) : sky.map(([at, hex]) => `${hex} ${Math.round(at * 100)}%`)), 'card-fill': down(card), 'gold-fill': down(gold), 'label-fill': film(label), 'soft-fill': film(soft),
    ...Object.fromEntries(Object.entries(signs).map(([state, hex]) => [`sign-${state}`, hex])),
    ...Object.fromEntries(Object.entries(glow).map(([name, rgb]) => [`glow-${name}`, rgb])),
    'card-shadow': `0 8px 20px rgb(5 3 33 / ${lift})`, 'label-shadow': `0 4px 12px rgb(5 3 33 / ${(lift * 0.8).toFixed(2)})`,
  };
  return [`[data-mode='${mode}'] [data-world='${id}'] {`, `  color-scheme: ${mode};`, ...Object.entries(vars).map(([key, value]) => `  --${key}: ${value};`), ...edges(mode, mode === 'dark' ? '#000000' : color.text), `  --font-display: ${type.world};`, '}'].join('\n');
}).join('\n');

