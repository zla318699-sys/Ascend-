/**
 * ADE source of truth.
 *
 * Every identity is a room with its own light, material and plant. The three
 * reference colours come from the owner and appear verbatim in the output.
 * Anything not listed here is derived in build.mjs and checked for contrast.
 */
export const source = {
  version: '2.0.0',
  authority: { tokens: 'ADE', layout: 'Figma' },
  defaultTheme: 'sage-whiskers',
  defaultStyle: 'botanical',

  type: {
    // Titles, the great word, and the text of a lesson: Alyamama, one hand for both scripts, cut like the letters of a book.
    display: "'Alyamama', 'Vazirmatn', 'Segoe UI', Tahoma, serif",
    reading: "'Alyamama', 'Vazirmatn', 'Segoe UI', Tahoma, serif",
    // Headings, names and buttons of a world: Baloo Bhaijaan 2, round and friendly in both scripts (the owner, 29 December 2026).
    world: "'Baloo Bhaijaan 2', 'Vazirmatn', 'Segoe UI', Tahoma, sans-serif",
    // The interface: Vazirmatn brings the Arabic only. Everything Latin, digits and addresses with it, is Atkinson
    // Hyperlegible, where 0 and O, 1 and l and I cannot be taken for one another.
    body: "'Vazirmatn', 'Atkinson Hyperlegible Next', 'Segoe UI', Tahoma, 'Noto Sans Arabic', sans-serif",
    code: "'Atkinson Hyperlegible Mono', 'Cascadia Mono', Consolas, monospace",
    // min/max in rem, fluid between a 360px and a 1280px viewport.
    scale: {
      display: { min: 1.75, max: 2.5, line: 1.25 },
      figure: { min: 2.125, max: 3.5, line: 1.05 },
      hero: { min: 1.875, max: 3, line: 1.28 },
      title: { min: 1.5, max: 2.125, line: 1.35 },
      heading: { min: 1.1875, max: 1.4375, line: 1.45 },
      // The letters of Alyamama are smaller in their box than the interface's, so a lesson is set a step larger.
      reading: { min: 1.1875, max: 1.3125, line: 1.9 },
      lead: { min: 1.0625, max: 1.1875, line: 1.8 },
      body: { min: 1, max: 1, line: 1.8 },
      small: { min: 0.875, max: 0.875, line: 1.65 },
      micro: { min: 0.8125, max: 0.8125, line: 1.55 },
    },
    // On a phone no letter is under 15 px (the owner, 28 December 2026). A page that has been drawn anew says so with
    // data-clear. The lesson in its lab and the review are the first; when the last page has come over, this is the scale.
    phone: { under: 40, least: 0.9375 },
    measure: '66ch',
  },

  space: [0, 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96],

  motion: {
    ui: { quick: 110, base: 160, gentle: 200, calm: 240 },
    teach: { reveal: 480, trace: 900, unfurl: 1200 },
    ease: {
      enter: [0.16, 0.84, 0.34, 1],
      exit: [0.5, 0, 0.8, 0.4],
      move: [0.4, 0.05, 0.2, 1],
    },
    // Springs answer a hand. `teaches` marks the one that moves a whole object or a scene, which may take longer.
    spring: {
      press: { stiffness: 900, damping: 50, mass: 1 },
      glide: { stiffness: 760, damping: 48, mass: 1 },
      settle: { stiffness: 640, damping: 46, mass: 1 },
      object: { stiffness: 130, damping: 19, mass: 1, teaches: true },
    },
    stagger: 28,
    reducedMotion: 'required',
  },

  // Pages follow the width they are given, not the width of the window, so a page can also live in a frame.
  layout: {
    columns: { phone: 2, tablet: 6, desktop: 12 },
    from: { tablet: 40, desktop: 60, wide: 80 }, // rem
    page: 84, // rem
    gutter: { min: 1, max: 2.75 }, // rem
  },

  access: { target: 44, focus: 3, focusGap: 3, text: 4.5, body: 7, mark: 3 },

  themes: [
    {
      id: 'snow-white',
      name: { ar: 'أبيض ثلجي', en: 'Snow White' },
      mood: { ar: 'نور صباح هادي على بورسلين أبيض', en: 'Quiet morning light on white porcelain' },
      reference: ['#F7F2E8', '#C9D5DF', '#D9A6B8'],
      plant: { kind: 'jasmine', ar: 'ياسمين', en: 'Jasmine' },
      texture: { kind: 'frost', opacity: 0.8 },
      shape: { control: 14, tile: 24, panel: 36 },
      material: { roughness: 0.32, metalness: 0, clearcoat: 0.7, sheen: 0.2, key: 2.1, fill: 0.9 },
      light: {
        bg: '#F7F2E8', surface: '#FFFCF8', ink: '#2E3944', primary: '#99576D', secondary: '#C9D5DF', accent: '#D9A6B8',
        feature: '#C9D5DF', featureInk: '#26323D', featureAction: '#99576D', navBg: '#E9EDEE', window: '#40566A',
        leaf: '#A6C2B4', leafDeep: '#86AA99', stem: '#95B0A3', bloom: '#FFFFFF', core: '#D9A6B8',
      },
      dark: {
        bg: '#1B232C', surface: '#242E39', ink: '#F7F2E8', primary: '#EBD5DD', secondary: '#C9D5DF', accent: '#D9A6B8',
        feature: '#30404F', featureInk: '#F7F2E8', featureAction: '#EBD5DD', navBg: '#161D25',
        leaf: '#8FB0A1', leafDeep: '#6B8F80', stem: '#7F9C8F', bloom: '#F7F2E8', core: '#D9A6B8',
      },
      charts: ['#99576D', '#5B7C99', '#7A8F6B', '#B9783F', '#7A6BA1', '#4F8C8A'],
    },
    {
      id: 'sage-whiskers',
      name: { ar: 'أخضر المريمية', en: 'Sage Whiskers' },
      mood: { ar: 'صوبة زجاجية بين الأخضر والنحاس', en: 'A conservatory of deep green and brass' },
      reference: ['#344E41', '#6B705C', '#DDA15E'],
      plant: { kind: 'sage', ar: 'مريمية', en: 'Sage' },
      texture: { kind: 'reed', opacity: 0.26 },
      shape: { control: 12, tile: 20, panel: 28 },
      material: { roughness: 0.55, metalness: 0.05, clearcoat: 0.15, sheen: 0.45, key: 2.3, fill: 0.7 },
      light: {
        bg: '#EFF0E8', surface: '#FAFBF5', ink: '#22362B', primary: '#344E41', secondary: '#6B705C', accent: '#DDA15E',
        feature: '#344E41', featureInk: '#F6F4E6', featureAction: '#F6F4E6', navBg: '#E2E6DA', window: '#F6F4E6',
        leaf: '#7E9B80', leafDeep: '#5A7B62', stem: '#6B705C', bloom: '#DDA15E', core: '#B97D3B',
      },
      dark: {
        bg: '#141E19', surface: '#1C2923', ink: '#EFF0E0', primary: '#C3D5C0', secondary: '#A5AB92', accent: '#DDA15E',
        feature: '#2B4237', featureInk: '#F6F4E6', featureAction: '#C3D5C0', navBg: '#101813',
        leaf: '#8FB094', leafDeep: '#648A6E', stem: '#8A8F78', bloom: '#DDA15E', core: '#F0C68F',
      },
      charts: ['#344E41', '#B5762F', '#6B705C', '#4A7F8C', '#A1574A', '#7C6A9C'],
    },
    {
      id: 'cream-fur',
      name: { ar: 'كريمي دافي', en: 'Cream Fur' },
      mood: { ar: 'كتّان وجلد في أتيليه كلاسيكي', en: 'Linen and leather in a classic atelier' },
      reference: ['#E8D2B5', '#795846', '#352A29'],
      plant: { kind: 'cotton', ar: 'قطن', en: 'Cotton' },
      texture: { kind: 'linen', opacity: 0.5 },
      shape: { control: 16, tile: 22, panel: 32 },
      material: { roughness: 0.85, metalness: 0, clearcoat: 0, sheen: 0.8, key: 2, fill: 1 },
      light: {
        bg: '#F6EDE0', surface: '#FFFAF2', ink: '#352A29', primary: '#795846', secondary: '#E8D2B5', accent: '#C79A6B',
        feature: '#E8D2B5', featureInk: '#352A29', featureAction: '#352A29', navBg: '#EFE0CB', window: '#5E473B',
        leaf: '#B5BA8C', leafDeep: '#969C69', stem: '#B8937C', bloom: '#FFFDF8', core: '#E8D2B5',
      },
      dark: {
        bg: '#231B1A', surface: '#2E2422', ink: '#F7EBDB', primary: '#E8D2B5', secondary: '#B98F78', accent: '#D6A97A',
        feature: '#4A3932', featureInk: '#F9EFE1', featureAction: '#E8D2B5', navBg: '#1B1413',
        leaf: '#A2A677', leafDeep: '#7C8156', stem: '#A5806B', bloom: '#FFF7EA', core: '#E8D2B5',
      },
      charts: ['#795846', '#B07A3C', '#6F7A4A', '#4F7580', '#9C4F46', '#81669A'],
    },
    {
      id: 'kitten-caramel',
      name: { ar: 'كراميل', en: 'Kitten Caramel' },
      mood: { ar: 'شمس العصر على قماش مخملي', en: 'Late afternoon sun on soft suede' },
      reference: ['#9A7B5E', '#D9B98C', '#F3E7D3'],
      plant: { kind: 'wheat', ar: 'قمح', en: 'Wheat' },
      texture: { kind: 'suede', opacity: 0.55 },
      shape: { control: 20, tile: 30, panel: 44 },
      material: { roughness: 0.7, metalness: 0.02, clearcoat: 0.05, sheen: 0.65, key: 2.6, fill: 0.8 },
      light: {
        bg: '#F3E7D3', surface: '#FFFAF0', ink: '#43321F', primary: '#80603F', secondary: '#9A7B5E', accent: '#D9B98C',
        feature: '#D9B98C', featureInk: '#38290F', featureAction: '#4A361F', navBg: '#EBDBC0', window: '#5F482C',
        leaf: '#BDB06C', leafDeep: '#A09350', stem: '#C2A27F', bloom: '#EFC672', core: '#D9A046',
      },
      dark: {
        bg: '#241B11', surface: '#30251A', ink: '#F8EDDB', primary: '#F0DFC2', secondary: '#B8977A', accent: '#D9B98C',
        feature: '#5A4329', featureInk: '#FBF1E0', featureAction: '#F0DFC2', navBg: '#1B140C',
        leaf: '#BFB06B', leafDeep: '#94874A', stem: '#B8977A', bloom: '#EFC672', core: '#D9A046',
      },
      charts: ['#80603F', '#B7791F', '#7D7A3A', '#4C7C86', '#A8553F', '#7F6799'],
    },
    {
      id: 'coffee-brown',
      name: { ar: 'بن محمّص', en: 'Coffee Brown' },
      mood: { ar: 'مكتبة خاصة ورائحة قهوة', en: 'A private library that smells of coffee' },
      reference: ['#80513A', '#D8B28F', '#3B211A'],
      plant: { kind: 'coffee', ar: 'بُن', en: 'Coffee' },
      texture: { kind: 'grain', opacity: 0.55 },
      shape: { control: 8, tile: 12, panel: 16 },
      material: { roughness: 0.4, metalness: 0.08, clearcoat: 0.55, sheen: 0.15, key: 2.4, fill: 0.55 },
      light: {
        bg: '#EFE3D5', surface: '#FFF9F2', ink: '#3B211A', primary: '#80513A', secondary: '#D8B28F', accent: '#D8B28F',
        feature: '#80513A', featureInk: '#FFF4E8', featureAction: '#FFF4E8', navBg: '#3B211A', window: '#FFF4E8',
        leaf: '#5F7A4E', leafDeep: '#446038', stem: '#6E5A3C', bloom: '#A63D2B', core: '#7A2618',
      },
      dark: {
        bg: '#1D110D', surface: '#291914', ink: '#F6E8DA', primary: '#EFDAC6', secondary: '#B07D60', accent: '#D8B28F',
        feature: '#5A3526', featureInk: '#FFF1E2', featureAction: '#EFDAC6', navBg: '#140B08',
        leaf: '#7F9C6A', leafDeep: '#5B784B', stem: '#9A8260', bloom: '#C9543E', core: '#8F2F1F',
      },
      charts: ['#80513A', '#B8772C', '#5F7A4E', '#476F80', '#A63D2B', '#775F93'],
    },
    {
      id: 'ocean-granite',
      name: { ar: 'جرانيت المحيط', en: 'Ocean Granite' },
      mood: { ar: 'مرسى هادي بين الحجر والوردي', en: 'A calm harbour of stone and old rose' },
      reference: ['#435B66', '#A76F6F', '#F4C2B2'],
      plant: { kind: 'eucalyptus', ar: 'كافور', en: 'Eucalyptus' },
      texture: { kind: 'granite', opacity: 0.7 },
      shape: { control: 6, tile: 14, panel: 20 },
      material: { roughness: 0.48, metalness: 0.12, clearcoat: 0.3, sheen: 0.25, key: 2.2, fill: 0.85 },
      light: {
        bg: '#EEF1F1', surface: '#FBFCFB', ink: '#263840', primary: '#435B66', secondary: '#A76F6F', accent: '#F4C2B2',
        feature: '#435B66', featureInk: '#F6F3F0', featureAction: '#F6F3F0', navBg: '#DFE6E8', window: '#F6F3F0',
        leaf: '#7E9DA0', leafDeep: '#5A7C82', stem: '#A76F6F', bloom: '#D28C7E', core: '#A76F6F',
      },
      dark: {
        bg: '#151E23', surface: '#1E2A31', ink: '#EEF2F1', primary: '#BFD3DA', secondary: '#C69090', accent: '#F4C2B2',
        feature: '#33474F', featureInk: '#F6F3F0', featureAction: '#BFD3DA', navBg: '#10171B',
        leaf: '#8FB2B4', leafDeep: '#648A90', stem: '#C69090', bloom: '#F4C2B2', core: '#D99A8C',
      },
      charts: ['#435B66', '#A76F6F', '#B37A34', '#5E8462', '#7A6A9E', '#3F8289'],
    },
  ],
};
