/**
 * Nine styles. A style is shape, material, edge, shadow and type; a room is colour, light and plant. They meet here
 * and nowhere else, so every style works in every room.
 *
 * `botanical` is the base and travels with the first visit. The other eight come from the owner's references I1 to I8
 * (docs/VISUAL_REFERENCE_MATRIX.md) as principles, and are loaded when someone chooses one.
 *
 * `css` holds the contract that components read. Values may only use the room's colours, so nothing here is a colour
 * of its own. `scheme: 'immersed'` turns the room inside out: its feature colour becomes the page.
 *
 * Every style keeps three layers apart: a quiet canvas, solid paper to read on, and what can be pressed. Glass, light and
 * pattern belong to the first and the last. Nothing that is read lies on them.
 */
const shade = (a) => `rgb(var(--shade) / calc(${a} * var(--shade-k)))`;

export const base = {
  '--edge': '1px',
  '--r-control': 'var(--shape-control)',
  '--r-tile': 'calc(var(--shape-tile) * 1.3)',
  '--r-panel': 'calc(var(--shape-panel) * 1.3)',
  '--r-petal': 'calc(var(--shape-panel) * 3)',
  '--gap': 'clamp(0.75rem, 1.3vw, 1.125rem)',
  '--tilt': '0deg',

  '--page-fill': 'radial-gradient(75rem 42rem at 12% -12%, color-mix(in oklab, var(--surface-raised) 85%, transparent), transparent 70%), radial-gradient(60rem 40rem at 104% 108%, color-mix(in oklab, var(--wall) 90%, transparent), transparent 70%), linear-gradient(var(--bg), var(--bg))',
  '--page-blend': 'normal',
  '--tile-fill': 'linear-gradient(168deg, var(--surface-raised), var(--surface) 62%)',
  '--tile-line': 'color-mix(in oklab, var(--border-strong) 80%, transparent)',
  '--tile-shadow': `inset 0 1px 0 var(--rim), 0 1px 2px ${shade(0.08)}, 0 10px 22px -16px ${shade(0.3)}`,
  '--tile-shadow-up': `inset 0 1px 0 var(--rim), 0 2px 5px ${shade(0.1)}, 0 18px 32px -18px ${shade(0.4)}`,
  '--tile-blur': 'none',

  // Mostly paper: a pane floats over whatever is scrolled under it, dark tiles too, and its small names must stay readable.
  '--pane-fill': 'color-mix(in oklab, var(--surface) 93%, transparent)',
  '--pane-line': 'var(--rim-soft)',
  '--pane-shadow': `inset 0 1px 0 var(--rim), 0 1px 2px ${shade(0.08)}, 0 14px 30px -18px ${shade(0.4)}`,
  '--pane-blur': 'blur(22px) saturate(1.35)',

  '--velvet-fill': 'radial-gradient(120% 130% at 14% -12%, var(--velvet-hi), transparent 56%), linear-gradient(160deg, var(--feature), var(--feature-deep))',
  '--velvet-line': 'transparent',

  '--clay-fill': 'linear-gradient(180deg, var(--surface-raised), color-mix(in oklab, var(--surface), var(--text) 4%))',
  '--clay-shadow': `inset 0 2px 3px var(--rim), inset 0 -5px 10px ${shade(0.05)}, 0 0 0 1px ${shade(0.1)}, 0 6px 14px -10px ${shade(0.4)}`,
  '--clay-pressed': `inset 0 3px 8px ${shade(0.14)}, 0 2px 4px -2px ${shade(0.3)}`,

  '--well-fill': 'var(--bg-sunken)',
  '--well-shadow': `inset 0 1px 3px ${shade(0.1)}`,

  '--control-shadow': `inset 0 1px 0 rgb(255 255 255 / 0.2), 0 1px 2px ${shade(0.2)}, 0 7px 14px -9px ${shade(0.5)}`,
  '--control-line': 'transparent',
  '--press': 'translateY(1px) scale(0.985)',

  // Alyamama comes in three weights: 500 for reading, 700 for titles, 900 for the styles that speak loudly.
  '--display-weight': '700',
  '--title-weight': '700',
  '--reading-weight': '500',
  '--display-k': '1',
  '--figure-k': '1',

  // What a tinted tile is made of. Every pair is one that ADE has already measured.
  '--tone-primary': 'var(--primary-soft)', '--tone-primary-ink': 'var(--on-primary-soft)',
  '--tone-accent': 'var(--accent-soft)', '--tone-accent-ink': 'var(--on-accent-soft)',
  '--tone-secondary': 'var(--secondary-soft)', '--tone-secondary-ink': 'var(--on-secondary-soft)',
};

/** Tones that are filled with the full colour instead of a tint. */
const solid = {
  '--tone-primary': 'var(--primary)', '--tone-primary-ink': 'var(--on-primary)',
  '--tone-accent': 'var(--accent)', '--tone-accent-ink': 'var(--on-accent)',
  '--tone-secondary': 'var(--secondary)', '--tone-secondary-ink': 'var(--on-secondary)',
};

export const styles = [
  {
    id: 'botanical', reference: 'base', scheme: 'room',
    name: { ar: 'بوتانيكال', en: 'Botanical' },
    idea: { ar: 'ورق هادي، وقطيفة، ولوح زجاج واحد، ومجسم حقيقي في نور النهار', en: 'Quiet paper, velvet, one pane of glass, and one real object in daylight' },
    tones: 'soft', css: {},
  },
  {
    id: 'glass', reference: 'I1', scheme: 'immersed',
    name: { ar: 'زجاج', en: 'Glassmorphism' },
    idea: { ar: 'صواني زجاج فوق ضوء ملوّن، والقراءة على ورق معتم', en: 'Glass trays over coloured light, and solid paper to read on' },
    tones: 'solid',
    css: {
      ...solid,
      '--r-tile': 'calc(var(--shape-tile) * 1.4)',
      '--page-fill': 'radial-gradient(38rem 38rem at 84% 2%, var(--glow-1), transparent 72%), radial-gradient(44rem 38rem at 6% 92%, var(--glow-2), transparent 72%), linear-gradient(140deg, var(--bg), var(--deep))',
      '--tile-fill': 'linear-gradient(158deg, color-mix(in oklab, var(--read), white 6%), var(--read) 48%)',
      '--well-fill': 'color-mix(in oklab, var(--read), white 9%)',
      '--tile-line': 'rgb(255 255 255 / 0.2)',
      '--tile-shadow': 'inset 0 1px 0 rgb(255 255 255 / 0.3), 0 14px 28px -20px rgb(0 0 0 / 0.55)',
      '--tile-shadow-up': 'inset 0 1px 0 rgb(255 255 255 / 0.45), 0 22px 36px -20px rgb(0 0 0 / 0.65)',
      '--pane-fill': 'linear-gradient(150deg, rgb(var(--film) / var(--film-a)), rgb(var(--film) / calc(var(--film-a) * 0.6)))',
      '--pane-line': 'rgb(255 255 255 / 0.36)',
      '--pane-shadow': 'inset 0 1px 0 rgb(255 255 255 / 0.55), 0 16px 34px -22px rgb(0 0 0 / 0.6)',
      '--clay-fill': 'linear-gradient(150deg, rgb(var(--film) / var(--film-a)), rgb(var(--film) / calc(var(--film-a) * 0.5)))',
    },
  },
  {
    id: 'spatial', reference: 'I2', scheme: 'immersed', picture: true,
    name: { ar: 'مساحات', en: 'Spatial UI' },
    idea: { ar: 'لوحات على مسافات مختلفة قدام أوضة: اللي بتفتحه بيقرّب، والباقي بيرجع ورا', en: 'Panels at different distances in front of a room: what you open comes close, and the rest steps back' },
    tones: 'solid',
    css: {
      ...solid,
      '--r-tile': 'calc(var(--shape-tile) * 1.05)',
      '--page-fill': 'linear-gradient(var(--tint), var(--tint)), var(--picture) center / cover no-repeat, linear-gradient(var(--deep), var(--deep))',
      '--page-blend': 'var(--blend), normal, normal',
      '--gap': 'clamp(0.875rem, 1.7vw, 1.5rem)',
      '--tile-fill': 'linear-gradient(180deg, color-mix(in oklab, var(--read), white 5%), var(--read) 60%)',
      '--well-fill': 'color-mix(in oklab, var(--read), white 9%)',
      '--tile-line': 'rgb(255 255 255 / 0.12)',
      '--tile-shadow': 'inset 0 1px 0 rgb(255 255 255 / 0.14), 0 2px 4px rgb(0 0 0 / 0.25), 0 20px 34px -24px rgb(0 0 0 / 0.75)',
      '--tile-shadow-up': 'inset 0 1px 0 rgb(255 255 255 / 0.22), 0 4px 8px rgb(0 0 0 / 0.3), 0 36px 54px -28px rgb(0 0 0 / 0.85)',
      '--pane-fill': 'rgb(var(--film) / var(--film-a))',
      '--pane-line': 'rgb(255 255 255 / 0.18)',
      '--pane-shadow': 'inset 0 1px 0 rgb(255 255 255 / 0.22), 0 40px 80px -30px rgb(0 0 0 / 0.8)',
    },
  },
  {
    id: 'liquid', reference: 'I3', scheme: 'immersed', picture: true,
    name: { ar: 'زجاج سائل', en: 'Liquid Glass' },
    idea: { ar: 'الأزرار والشرايط زجاج تخين بيلمع، والقراءة على سطح ثابت', en: 'Buttons and bars are thick, bright glass, and reading lies on a still surface' },
    tones: 'solid',
    css: {
      ...solid,
      '--r-tile': 'calc(var(--shape-tile) * 1.7)', '--r-control': '999px', '--r-petal': 'calc(var(--shape-tile) * 1.7)',
      '--page-fill': 'linear-gradient(var(--tint), var(--tint)), var(--picture) center / cover no-repeat, linear-gradient(var(--deep), var(--deep))',
      '--page-blend': 'var(--blend), normal, normal',
      '--tile-fill': 'linear-gradient(170deg, color-mix(in oklab, var(--read), white 4%), var(--read) 50%)',
      '--well-fill': 'color-mix(in oklab, var(--read), white 9%)',
      '--tile-line': 'rgb(255 255 255 / 0.08)',
      '--tile-shadow': '0 16px 30px -24px rgb(0 0 0 / 0.7)',
      '--tile-shadow-up': '0 24px 40px -24px rgb(0 0 0 / 0.8)',
      '--clay-fill': 'radial-gradient(130% 150% at var(--glint) 0%, rgb(255 255 255 / 0.2), rgb(255 255 255 / 0.06) 48%, rgb(255 255 255 / 0.1))',
      '--clay-shadow': 'inset 1.5px 1.5px 1px rgb(255 255 255 / 0.55), inset -1px -1px 1px rgb(255 255 255 / 0.26), 0 8px 18px -12px rgb(0 0 0 / 0.7)',
      '--control-shadow': 'inset 1.5px 1.5px 1px rgb(255 255 255 / 0.6), inset -1px -1px 1px rgb(255 255 255 / 0.24), 0 8px 18px -10px rgb(0 0 0 / 0.6)',
      '--pane-fill': 'rgb(var(--film) / var(--film-a))',
      '--pane-line': 'rgb(255 255 255 / 0.2)',
      '--pane-shadow': 'inset 1.5px 1.5px 1px rgb(255 255 255 / 0.6), inset -1px -1px 1px rgb(255 255 255 / 0.3), 0 24px 50px -24px rgb(0 0 0 / 0.7)',
      '--pane-blur': 'blur(10px) saturate(1.7)',
    },
  },
  {
    id: 'bento', reference: 'I4', scheme: 'room', page: ['secondary', 0.05],
    name: { ar: 'بنتو', en: 'Bento Grid' },
    idea: { ar: 'مربعات بتلات مستويات: المهم كبير وغامق، والباقي أهدى', en: 'Blocks in three ranks: what matters is large and dark, the rest is quieter' },
    tones: 'solid',
    css: {
      ...solid,
      '--edge': '0px', '--r-tile': '1.5rem', '--r-petal': '1.5rem', '--gap': '0.625rem',
      '--page-fill': 'linear-gradient(var(--page), var(--page))',
      '--tile-fill': 'linear-gradient(var(--surface), var(--surface))',
      '--tile-line': 'transparent', '--tile-shadow': 'none', '--tile-shadow-up': `0 0 0 2px var(--primary)`,
      '--velvet-fill': 'linear-gradient(var(--feature), var(--feature))',
      '--clay-fill': 'linear-gradient(var(--surface), var(--surface))', '--clay-shadow': 'none', '--clay-pressed': `inset 0 0 0 2px var(--primary)`,
      '--control-shadow': 'none', '--display-weight': '900', '--title-weight': '900', '--figure-k': '1.35',
    },
  },
  {
    id: 'clay', reference: 'I5', scheme: 'room', page: ['primary', 0.1],
    name: { ar: 'صلصال', en: 'Claymorphism' },
    idea: { ar: 'حاجات طرية منفوخة، بتتضغط لما تلمسها', en: 'Soft, puffed things that give when they are touched' },
    tones: 'soft',
    css: {
      '--edge': '0px', '--r-tile': 'calc(var(--shape-tile) * 1.7)', '--r-control': 'calc(var(--shape-control) * 1.5)', '--r-petal': 'calc(var(--shape-tile) * 1.7)',
      '--page-fill': 'linear-gradient(170deg, var(--page), var(--bg))',
      '--tile-fill': 'linear-gradient(180deg, var(--surface-raised), var(--surface))',
      '--tile-line': 'transparent',
      '--tile-shadow': `inset 0 3px 5px var(--rim), inset 0 -6px 12px ${shade(0.05)}, 0 0 0 1px ${shade(0.05)}, 0 14px 22px -14px color-mix(in oklab, var(--primary) 36%, transparent)`,
      '--tile-shadow-up': `inset 0 3px 5px var(--rim), inset 0 -6px 12px ${shade(0.05)}, 0 0 0 1px ${shade(0.05)}, 0 20px 30px -16px color-mix(in oklab, var(--primary) 48%, transparent)`,
      '--clay-shadow': `inset 0 3px 5px var(--rim), inset 0 -5px 9px ${shade(0.08)}, 0 0 0 1px ${shade(0.1)}, 0 9px 16px -10px color-mix(in oklab, var(--primary) 45%, transparent)`,
      // Pressed in, and it looks it.
      '--clay-pressed': `inset 0 4px 9px ${shade(0.24)}, 0 0 0 1px ${shade(0.14)}`,
      '--control-shadow': `inset 0 2px 3px rgb(255 255 255 / 0.4), inset 0 -4px 8px rgb(0 0 0 / 0.16), 0 12px 20px -10px color-mix(in oklab, var(--primary) 60%, transparent)`,
      '--press': 'translateY(2px) scale(0.97)',
    },
  },
  {
    id: 'maximal', reference: 'I6', scheme: 'room', page: ['accent', 0.42],
    name: { ar: 'ماكسيماليزم', en: 'Maximalism' },
    idea: { ar: 'طاقة في صفحة اليوم: كروت مايلة ونقوش وخط عالي. الدروس بتفضل هادية', en: 'Energy on Today: turned cards, pattern and loud type. Lessons stay calm' },
    tones: 'solid',
    css: {
      ...solid,
      '--edge': '2px', '--r-tile': 'calc(var(--shape-tile) * 1.1)', '--tilt': '0.7deg',
      '--page-fill': 'linear-gradient(var(--bg), var(--bg))',
      '--tile-fill': 'linear-gradient(var(--surface), var(--surface))', '--tile-line': 'var(--text)',
      '--tile-shadow': '4px 5px 0 -1px var(--surface), 4px 5px 0 1px var(--text)',
      '--tile-shadow-up': '4px 5px 0 -1px var(--accent), 4px 5px 0 1px var(--text), 9px 11px 0 -1px var(--primary), 9px 11px 0 1px var(--text)',
      '--pane-fill': 'var(--surface)', '--pane-line': 'var(--text)', '--pane-shadow': '3px 4px 0 var(--text)', '--pane-blur': 'none',
      '--velvet-fill': 'linear-gradient(var(--feature), var(--feature))', '--velvet-line': 'var(--text)',
      '--control-shadow': '2px 3px 0 var(--text)', '--control-line': 'var(--text)',
      '--clay-shadow': '3px 4px 0 var(--text)', '--clay-pressed': '0 0 0 var(--text)', '--press': 'translate(2px, 3px)',
      '--display-weight': '900', '--title-weight': '900', '--display-k': '1.12', '--figure-k': '1.2',
    },
  },
  {
    id: 'brutal', reference: 'I7', scheme: 'room', page: ['secondary', 0.36],
    name: { ar: 'نيو بروتاليزم', en: 'Neo Brutalism' },
    idea: { ar: 'خط كبير وألوان مسطحة، وحد أسود حوالين اللي يستاهل بس', en: 'Large type and flat colour, with a black edge only around what deserves one' },
    tones: 'solid',
    css: {
      ...solid,
      '--edge': '3px', '--r-tile': '1rem', '--r-control': '0.75rem', '--r-panel': '1.25rem', '--r-petal': '1rem', '--gap': 'clamp(0.875rem, 1.5vw, 1.25rem)',
      '--page-fill': 'linear-gradient(var(--page), var(--page))',
      '--tile-fill': 'linear-gradient(var(--surface), var(--surface))', '--tile-line': 'var(--text)',
      '--tile-shadow': '5px 5px 0 var(--text)', '--tile-shadow-up': '8px 8px 0 var(--text)',
      '--pane-fill': 'var(--surface)', '--pane-line': 'var(--text)', '--pane-shadow': '4px 4px 0 var(--text)', '--pane-blur': 'none',
      '--velvet-fill': 'linear-gradient(var(--feature), var(--feature))', '--velvet-line': 'var(--text)',
      '--clay-fill': 'linear-gradient(var(--surface), var(--surface))', '--clay-shadow': 'inset 0 0 0 2px var(--text)', '--clay-pressed': 'inset 0 0 0 3px var(--text)',
      '--well-shadow': 'none',
      '--control-shadow': '4px 4px 0 var(--text)', '--control-line': 'var(--text)', '--press': 'translate(4px, 4px)',
      '--display-weight': '900', '--title-weight': '900', '--display-k': '1.3', '--figure-k': '1.25',
    },
  },
  {
    id: 'realism', reference: 'I8', scheme: 'room', page: ['grey', 0.6],
    name: { ar: 'واقعية ناعمة', en: '3D Soft Realism' },
    idea: { ar: 'استوديو تصوير: مجسم واحد في ضوء ناعم، ومساحة فاضية حواليه', en: 'A photo studio: one object in soft light, with room around it' },
    tones: 'soft',
    css: {
      '--r-tile': '0.75rem', '--r-panel': '0.875rem', '--r-control': '0.5rem', '--r-petal': '0.75rem', '--gap': 'clamp(0.875rem, 1.5vw, 1.25rem)',
      '--page-fill': 'radial-gradient(70rem 40rem at 26% -8%, color-mix(in oklab, var(--page), white 46%), transparent 72%), linear-gradient(var(--page), var(--page))',
      '--tile-fill': 'linear-gradient(176deg, var(--surface-raised), var(--surface))', '--tile-line': 'color-mix(in oklab, var(--text) 9%, transparent)',
      '--tile-shadow': `0 1px 2px ${shade(0.1)}, 0 16px 26px -20px ${shade(0.42)}`, '--tile-shadow-up': `0 2px 4px ${shade(0.12)}, 0 26px 40px -24px ${shade(0.5)}`,
      '--pane-fill': 'var(--surface)', '--pane-line': 'color-mix(in oklab, var(--text) 14%, transparent)', '--pane-shadow': `0 1px 2px ${shade(0.1)}, 0 16px 28px -20px ${shade(0.4)}`, '--pane-blur': 'none',
      '--velvet-fill': 'linear-gradient(170deg, var(--velvet-hi), var(--feature) 60%)',
      '--display-k': '1.15',
    },
  },
];

/**
 * Light. The day has four hours, the same for the page and for the live scenes: where the sun stands on the wall, how
 * warm and how strong it is, and what a scene's three lamps do.
 */
export const light = {
  dawn: { from: 5, name: { ar: 'الفجر', en: 'Dawn' }, sun: '#FFD3A6', x: 10, y: 34, glow: 0.62, key: 1.9, fill: 0.7, rim: 0.7, angle: [-5, 2.6, 4] },
  day: { from: 8, name: { ar: 'النهار', en: 'Day' }, sun: '#FFF3DC', x: 20, y: -6, glow: 0.85, key: 2.5, fill: 1, rim: 0.55, angle: [-3.2, 6.5, 5] },
  dusk: { from: 16, name: { ar: 'المغرب', en: 'Dusk' }, sun: '#FFB88A', x: 88, y: 30, glow: 0.58, key: 2.1, fill: 0.62, rim: 0.9, angle: [5, 2.8, 4] },
  night: { from: 19, name: { ar: 'الليل', en: 'Night' }, sun: '#FFDCA8', x: 74, y: 8, glow: 0.42, key: 1.6, fill: 0.45, rim: 1.1, angle: [3, 4.6, 4.5] },
};
