import { createReadStream, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, minify, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Asks early for what the first screen needs and would otherwise find late: the title's font, and the home
 * page's own script. The text font follows by itself, after the code.
 */
const preload = (fonts: string[], scripts: string[]): Plugin => ({
  name: 'ascend-preload',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, { bundle }) => {
      const files = Object.keys(bundle ?? {});
      const link = (file: string, attrs: Record<string, string>) => ({ tag: 'link', attrs: { ...attrs, href: `/${file}`, crossorigin: '' }, injectTo: 'head' as const });
      return [
        ...files.filter((f) => f.endsWith('.woff2') && fonts.some((name) => f.includes(name))).map((f) => link(f, { rel: 'preload', as: 'font', type: 'font/woff2' })),
        ...files.filter((f) => scripts.some((name) => new RegExp(`/${name}-[\\w-]{8}\\.js$`).test(f))).map((f) => link(f, { rel: 'modulepreload' })),
      ];
    },
  },
});

/**
 * Puts src/boot.js inside the page. It paints the saved room and asks for the first answers one round trip
 * earlier than a separate file could. The server allows exactly this script by its hash.
 */
const inlineBoot = (): Plugin => ({
  name: 'ascend-inline-boot',
  transformIndexHtml: {
    order: 'pre',
    async handler(html) {
      const file = fileURLToPath(new URL('./src/boot.js', import.meta.url));
      const { code } = await minify(file, readFileSync(file, 'utf8'), { mangle: true, compress: true });
      return html.replace('<!-- boot -->', () => `<script>${code.trim()}</script>`);
    },
  },
});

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
          if (!/\.(js|mjs|css|html|svg|json|webmanifest|wasm)$/.test(name) || statSync(file).size < 1024) continue;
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
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    inlineBoot(),
    pdfAssets(),
    preload(['el-messiri-arabic-600'], ['home']),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: false,
      injectManifest: {
        // 3D, PDF and chart code is fetched when first used, then kept.
        globPatterns: ['**/*.{html,css,js,svg,woff2}', 'icons/icon-192.png'],
        globIgnores: ['pdfjs/**', '**/{scene,pdf,charts,graph}-*.js', '**/*latin-ext*', '**/*vietnamese*', '**/*cyrillic*'],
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
        codeSplitting: {
          // Only what every screen needs is grouped by hand: over HTTP/1.1 twenty small files wait for each
          // other. Three.js, Recharts, React Flow and PDF.js are left to Rolldown, which gives each page exactly
          // what it uses. Naming them here once put React inside the 3D file, and once made two files import
          // each other, which broke the concept map. `npm run budget` now fails on both.
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|@tanstack|use-sync-external-store)[\\/]/, priority: 10 },
            { name: 'core', test: /(src[\\/](ade|api|app|i18n|ui|features[\\/]auth)[\\/](?!en\.ts)|lucide-react)/, priority: 5 },
            { name: 'home', test: /src[\\/](plant[\\/](?!scene\.tsx)|features[\\/](today|advice|progress)[\\/])/, priority: 4 },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
} as Parameters<typeof defineConfig>[0]);
