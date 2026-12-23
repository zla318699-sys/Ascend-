import { createReadStream, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Preload the two fonts the first screen needs, using their hashed names. */
const preloadFonts = (names: string[]): Plugin => ({
  name: 'ascend-preload-fonts',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((file) => file.endsWith('.woff2') && names.some((name) => file.includes(name)))
        .map((file) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${file}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head' as const,
        })),
  },
});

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
    pdfAssets(),
    preloadFonts(['el-messiri-arabic-600', 'vazirmatn-arabic-400']),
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
          groups: [
            { name: 'scene', test: /node_modules[\\/](three|@react-three)/ },
            { name: 'charts', test: /node_modules[\\/](recharts|d3-|victory-vendor|@reduxjs|react-redux|immer|reselect)/ },
            { name: 'graph', test: /node_modules[\\/]@xyflow/ },
            { name: 'pdf', test: /node_modules[\\/]pdfjs-dist/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|@tanstack)[\\/]/ },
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
