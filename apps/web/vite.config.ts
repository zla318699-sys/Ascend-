import { createHash } from 'node:crypto';
import { createReadStream, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, minify, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { firstScreen } from './src/features/auth/frame';
import { ar } from './src/i18n/ar';
import type { Tree } from './src/i18n/core';
import { saidBy } from './src/i18n/said';

/** Asks early for the title's font. The text font follows by itself, after the code. */
const preloadFonts = (names: string[]): Plugin => ({
  name: 'ascend-preload-fonts',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((file) => file.endsWith('.woff2') && names.some((name) => file.includes(name)))
        .map((file) => ({ tag: 'link', attrs: { rel: 'preload', href: `/${file}`, as: 'font', type: 'font/woff2', crossorigin: '' }, injectTo: 'head' as const })),
  },
});

type Bundle = Record<string, { type: string; isEntry?: boolean; imports?: string[]; moduleIds?: string[]; viteMetadata?: { importedCss?: Set<string> } }>;
/**
 * The files that these parts of the app are made of, without those that every page has. Two files may have one name, so a part is
 * found by its source. A part with a style of its own is not shown before that has come, so it is one of its files.
 */
const filesOf = (bundle: Bundle, parts: string[]): string[] => {
  const all = (from: string[], seen = new Set<string>()): Set<string> => { for (const file of from) if (!seen.has(file)) { seen.add(file); all(bundle[file]?.imports ?? [], seen); } return seen; };
  const find = (is: (chunk: Bundle[string]) => boolean | undefined) => Object.keys(bundle).filter((file) => is(bundle[file]!));
  const entry = all(find((chunk) => chunk.isEntry));
  const own = [...all(parts.flatMap((part) => find((chunk) => chunk.moduleIds?.some((id) => id.endsWith(`/src/${part}`)))))].filter((file) => !entry.has(file));
  return [...own, ...new Set(own.flatMap((file) => [...(bundle[file]?.viteMetadata?.importedCss ?? [])]))];
};

/**
 * Puts src/boot.js inside the page. It paints the saved room and asks for the first answers one round trip
 * earlier than a separate file could. The server allows exactly this script by its hash.
 */
const inlineBoot = (): Plugin => ({
  name: 'ascend-inline-boot',
  transformIndexHtml: {
    order: 'post',
    async handler(html, { bundle }) {
      const file = fileURLToPath(new URL('./src/boot.js', import.meta.url));
      const letters = (which: RegExp) => Object.keys(bundle ?? {}).filter((name) => name.endsWith('.woff2') && which.test(name)).map((name) => `/${name}`).join(' ');
      const files = (...parts: string[]) => filesOf(bundle ?? {}, parts).map((name) => `/${name}`).join(' ');
      const source = readFileSync(file, 'utf8')
        .replace('__HOME__', files('app/shell.tsx', 'features/today/today.tsx')).replace('__TILES__', files('app/shell.tsx', 'features/today/today.tsx', 'features/today/home-view.tsx')).replace('__ROAD__', files('features/road/frame.tsx')).replace('__AUTH__', files('features/auth/sign-in.tsx')).replace('__LESSON__', files('features/study/session.tsx', 'features/studio/scene-for.tsx'))
        .replace('__FONTS__', letters(/\/(vazirmatn-arabic-(400|600)|atkinson-hyperlegible-next-latin-(400|600)|alyamama-latin-700)-normal-/)).replace('__WORLD__', letters(/\/(vazirmatn-arabic-(400|600)|atkinson-hyperlegible-next-latin-(400|600)|baloo-bhaijaan-2-(arabic|latin)-700)-normal-/)).replace('__READING__', letters(/\/alyamama-(arabic|latin)-500-normal-/)).replaceAll('__MARK__', MARK);
      const { code } = await minify(file, source, { mangle: true, compress: true });
      return html.replace('<!-- boot -->', () => `<script>${code.trim()}</script>`)
        .replace('<!-- first -->', () => firstScreen({ title: ar.auth.signInTitle, hint: ar.auth.signInHint, waiting: ar.common.loading }));
    },
  },
});

/**
 * src/i18n/ar.ts is the one list of Arabic words. In a build every file gets the words that it says, and the list itself
 * is left out: it weighed 14 of the 177 kilobytes of every page, and no page says more than a fifth of it.
 */
const ownWords = (): Plugin => ({
  name: 'ascend-own-words',
  apply: 'build',
  enforce: 'pre',
  transform: {
    filter: { id: { include: /[\\/]src[\\/].*\.tsx?$/, exclude: /[\\/]node_modules[\\/]|\.test\.tsx?$/ } },
    handler(code, id) {
      if (/[\\/]i18n[\\/]ar\.ts$/.test(id)) return { code: 'export const ar = {};', map: null };
      if (/[\\/]i18n[\\/]/.test(id)) return null;
      const said = saidBy(code, ar as unknown as Tree);
      return said && { code: `${code}\nimport { learn as learnWords } from '@/i18n/learn';\nlearnWords(${JSON.stringify(said)});\n`, map: null };
    },
  },
});

/** A short mark of what the pictures and models hold. It goes into their addresses, so a browser may keep them for good. */
const markOf = (...folders: string[]): string => {
  const hash = createHash('sha256');
  for (const folder of folders) for (const name of readdirSync(new URL(`./public/${folder}/`, import.meta.url), { recursive: true, encoding: 'utf8' }).sort()) if (/\.\w+$/.test(name)) hash.update(name).update(readFileSync(new URL(`./public/${folder}/${name}`, import.meta.url)));
  return hash.digest('hex').slice(0, 8);
};

const MARK = markOf('objects', 'models', 'worlds');

/** The icons that these files, or the files of these folders, draw. */
const iconsOf = (places: string[], also: string[] = []): RegExp => {
  const names = new Set<string>(also);
  const files = places.flatMap((place) => (place.endsWith('.tsx') ? [place] : readdirSync(new URL(`./src/${place}/`, import.meta.url), { recursive: true, encoding: 'utf8' }).map((file) => `${place}/${file}`)));
  for (const file of files) {
    if (!file.endsWith('.tsx')) continue;
    const from = /import \{([^}]*)\} from 'lucide-react'/.exec(readFileSync(new URL(`./src/${file}`, import.meta.url), 'utf8'));
    for (const name of from?.[1]?.split(',') ?? []) { const own = name.replace('type ', '').split(' as ')[0]!.trim(); if (own) names.add(own.replace(/([a-z])([A-Z0-9])|([0-9])([A-Z])/g, '$1$3-$2$4').toLowerCase()); }
  }
  return new RegExp(`lucide-react[\\\\/].*icons[\\\\/](${[...names].join('|')})\\.m?js$`);
};

/** Writes a small copy beside each text file once, so the server never spends time compressing. */
const precompress = (): Plugin => {
  let out = '';
  return {
    name: 'ascend-precompress',
    apply: 'build',
    configResolved: (config) => { out = join(config.root, config.build.outDir); },
    closeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        for (const name of readdirSync(out, { recursive: true, encoding: 'utf8' })) {
          const file = join(out, name);
          if (!/\.(js|mjs|css|html|svg|json|webmanifest|wasm|glb)$/.test(name) || statSync(file).size < 1024) continue;
          const bytes = readFileSync(file);
          writeFileSync(`${file}.br`, brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: bytes.length > 400_000 ? 9 : 11, [constants.BROTLI_PARAM_SIZE_HINT]: bytes.length } }));
          writeFileSync(`${file}.gz`, gzipSync(bytes, { level: 9 }));
        }
      },
    },
  };
};

/** Image decoders and fonts PDF.js loads by name. Served from our own origin instead of a CDN. */
const pdfAssets = (): Plugin => {
  const root = fileURLToPath(new URL('./node_modules/pdfjs-dist/', import.meta.url));
  return {
    name: 'ascend-pdf-assets',
    configureServer: (server) => {
      server.middlewares.use('/pdfjs/', (req, res, next) => {
        const file = join(root, (req.url ?? '').split('?')[0]!);
        if (!file.startsWith(root) || !statSync(file, { throwIfNoEntry: false })?.isFile()) return next();
        createReadStream(file).pipe(res);
      });
    },
    generateBundle() {
      for (const folder of ['wasm', 'standard_fonts', 'cmaps']) {
        for (const name of readdirSync(join(root, folder))) this.emitFile({ type: 'asset', fileName: `pdfjs/${folder}/${name}`, source: readFileSync(join(root, folder, name)) });
      }
    },
  };
};

export default defineConfig({
  define: { __MEDIA__: JSON.stringify(MARK) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    ownWords(),
    inlineBoot(),
    pdfAssets(),
    preloadFonts(['alyamama-arabic-700']),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      injectManifest: {
        // 3D, PDF and chart code is fetched when first used, then kept.
        globPatterns: ['**/*.{html,css,js,svg,woff2}', 'icons/icon-192.png'],
        globIgnores: ['pdfjs/**', '**/{scene,world,*-scene,pdf,charts,graph,topology}-*.js', '**/*latin-ext*', '**/*vietnamese*', '**/*cyrillic*'],
        maximumFileSizeToCacheInBytes: 700_000,
      },
      manifest: {
        id: '/',
        name: 'ASCEND STUDY',
        short_name: 'ASCEND',
        description: 'مساحة مذاكرة هادية: شرح خطوة بخطوة، استرجاع، ومراجعة في وقتها.',
        lang: 'ar',
        dir: 'rtl',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#EFF0E8',
        background_color: '#EFF0E8',
        categories: ['education', 'productivity'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'راجع دلوقتي', url: '/review', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'خطة النهارده', url: '/', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
    }),
    precompress(),
  ],
  server: {
    port: 5173,
    proxy: { '/api': { target: process.env.ASCEND_API ?? 'http://127.0.0.1:8000', changeOrigin: false } },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        // Three.js is shared by the plant and the computer. Its file gets a name that says so, and stays out of the offline copy.
        chunkFileNames: (chunk) => (chunk.moduleIds.some((id) => /node_modules[\\/]three[\\/]/.test(id)) ? 'assets/scene-three-[hash].js' : 'assets/[name]-[hash].js'),
        codeSplitting: {
          // Only what every screen needs is grouped by hand: over HTTP/1.1 twenty small files wait for each
          // other. Three.js, Recharts, React Flow and PDF.js are left to Rolldown, which gives each page exactly
          // what it uses. Naming them here once put React inside the 3D file, and once made two files import
          // each other, which broke the concept map. `npm run budget` now fails on both.
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|@tanstack|use-sync-external-store)[\\/]/, priority: 10 },
            { name: 'core', test: /src[\\/]((ade|api|app|i18n|ui)[\\/](?!en\.ts|contrast|rooms|motion-features|fold|styles\.css|figures|sketch|working|moves|shell|ways?\.|writing|waiting|search-field|panes|stage|field|choice|tabs|text|progress|direction|use-(?!wide)|focus|problem|missing|update\.|send-file|when-seen)|features[\\/]practice[\\/]links)/, priority: 5 },
            // The fields, which signing in needs as well.
            { name: 'field', test: /src[\\/]ui[\\/](field|choice)\.tsx/, priority: 5 },
            // The navigation around a page, and what only pages inside it show. After the core, or it would take along whatever it is made of.
            { name: 'shell', test: /src[\\/](app[\\/](shell|ways|writing)\.tsx?|features[\\/]search[\\/]host\.tsx|features[\\/]today[\\/]notices\.tsx|ui[\\/](stage|sketch)\.tsx|features[\\/]review[\\/]ladder\.tsx)/, priority: 4 },
            // What a page for one piece of work is made of: a lesson, a sitting, an exam, a card. Today has none of it.
            { name: 'task', test: /src[\\/](app[\\/](focus|problem)\.tsx|ui[\\/](text|progress|direction|moves|use-slide)\.tsx?|features[\\/]study[\\/](question|feedback|source)\.tsx)/, priority: 4 },
            // The way in. Whoever is in already does not need it.
            { name: 'auth', test: /src[\\/]features[\\/]auth[\\/]/, priority: 5 },
            // The icons that Today draws, and those that the navigation shares with a page that has none: inside the file of
            // Today, or of the navigation, they would make a lesson fetch all of it.
            { name: 'core', test: iconsOf(['plant', 'features/today', 'features/advice', 'features/progress'], ['notebook-pen', 'rotate-ccw', 'message-circle-question-mark']), priority: 5 },
            // The small drawings of a day, for the plan, the exams and the library as well.
            { name: 'parts', test: /src[\\/]features[\\/](today[\\/]parts|plan[\\/]blocks)\.tsx?/, priority: 5 },
            // Whatever lies in these folders goes to Today, with all that it imports. What only other pages show lives elsewhere.
            { name: 'home', test: /src[\\/](plant[\\/](?!scene\.tsx)|features[\\/](today[\\/](?!home-view)|advice[\\/]|progress[\\/]))/, priority: 4 },
            // Today in tiles, for the eight other styles. After everything that it shares with the book.
            { name: 'tiles', test: /src[\\/]features[\\/]today[\\/]home-view/, priority: 3 },
            // The icons of a lesson, its lab and the review, and then all the others: two small files instead of one for each.
            { name: 'icons-daily', test: iconsOf(['features/stp', 'features/study/session.tsx', 'ui/panes.tsx', 'features/review/review.tsx']), priority: 2 },
            { name: 'icons', test: /lucide-react/, priority: 1 },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'e2e/guard.test.ts'],
    css: false,
  },
} as Parameters<typeof defineConfig>[0]);
