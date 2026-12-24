import { fileURLToPath } from 'node:url';
import { defineMain } from '@storybook/react-vite/node';

const web = (path: string) => fileURLToPath(new URL(`../../web/${path}`, import.meta.url));

/** The stories import the app's own components, its own styles and its own copy of React. Nothing is drawn twice. */
export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y'],
  staticDirs: ['../../web/public'],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  typescript: { reactDocgen: false },
  async viteFinal(config) {
    const { mergeConfig } = await import('vite');
    const { default: tailwindcss } = (await import(web('node_modules/@tailwindcss/vite/dist/index.mjs'))) as { default: () => never };
    return mergeConfig(config, {
      define: { __MEDIA__: JSON.stringify('lab') },
      plugins: [tailwindcss()],
      resolve: {
        alias: [
          { find: /^@\//, replacement: `${web('src')}/` },
          { find: /^(react|react-dom)(\/.*)?$/, replacement: `${web('node_modules')}/$1$2` },
          { find: /^react-router(\/.*)?$/, replacement: `${web('node_modules/react-router')}$1` },
        ],
      },
      server: { fs: { allow: [web('..')] } },
      build: { chunkSizeWarningLimit: 2000 },
    });
  },
});
