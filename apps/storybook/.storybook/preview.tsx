import addonA11y from '@storybook/addon-a11y';
import { definePreview } from '@storybook/react-vite';
import { useEffect, useState, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import '../../web/node_modules/@fontsource/alyamama/arabic-500.css';
import '../../web/node_modules/@fontsource/alyamama/latin-500.css';
import '../../web/node_modules/@fontsource/alyamama/arabic-700.css';
import '../../web/node_modules/@fontsource/alyamama/latin-700.css';
import '../../web/node_modules/@fontsource/alyamama/arabic-900.css';
import '../../web/node_modules/@fontsource/alyamama/latin-900.css';
import '../../web/node_modules/@fontsource/vazirmatn/arabic-400.css';
import '../../web/node_modules/@fontsource/vazirmatn/arabic-600.css';
import '../../web/node_modules/@fontsource/atkinson-hyperlegible-next/latin-400.css';
import '../../web/node_modules/@fontsource/atkinson-hyperlegible-next/latin-600.css';
import '../../web/node_modules/@fontsource/atkinson-hyperlegible-mono/latin-400.css';
import './lab.css';
import { useLook } from '@/ade/theme';
import { STYLES, THEMES } from '@/ade/rooms';
import type { StyleId, ThemeId } from '@/ade/tokens';
import { newClient, Providers } from '@/app/providers';
import { loadLocale } from '@/i18n';

interface Globals { room: ThemeId; style: StyleId; mode: 'light' | 'dark'; locale: 'ar' | 'en'; motion: 'full' | 'none'; quiet: 'off' | 'on' }
const client = newClient();

/** Hands what the toolbar says to the app's own look, so a story is dressed exactly as a page is. */
function Dressed({ look, children }: { look: Globals; children: ReactNode }) {
  const { setLook, style, theme } = useLook();
  const [ready, setReady] = useState(false);
  const { room, mode, locale, motion, quiet } = look;
  useEffect(() => {
    let here = true;
    void loadLocale(locale).then(() => { if (!here) return; setLook({ theme: room, style: look.style, mode, locale, motion, quiet: quiet === 'on', daylight: 'steady', scene: 'flat' }); setReady(true); });
    return () => { here = false; };
  }, [setLook, room, look.style, mode, locale, motion, quiet]);
  return ready && style === look.style && theme === room ? <div data-ready className="bg-page p-6 text-ink">{children}</div> : null;
}

export default definePreview({
  addons: [addonA11y()],
  parameters: { layout: 'fullscreen', a11y: { test: 'error' }, controls: { expanded: true }, options: { storySort: { order: ['Foundations', 'Parts', 'Objects', 'Motion', 'Learning', 'Pages'] } } },
  globalTypes: {
    room: { description: 'Colour room', toolbar: { title: 'Room', icon: 'paintbrush', items: THEMES.map((t) => ({ value: t.id, title: t.id })), dynamicTitle: true } },
    style: { description: 'Visual style', toolbar: { title: 'Style', icon: 'component', items: STYLES.map((s) => ({ value: s.id, title: s.id })), dynamicTitle: true } },
    mode: { description: 'Day or night', toolbar: { title: 'Mode', icon: 'mirror', items: ['light', 'dark'], dynamicTitle: true } },
    locale: { description: 'Language and direction', toolbar: { title: 'Language', icon: 'globe', items: [{ value: 'ar', title: 'العربية' }, { value: 'en', title: 'English' }], dynamicTitle: true } },
    motion: { description: 'Motion', toolbar: { title: 'Motion', icon: 'lightning', items: [{ value: 'full', title: 'Motion' }, { value: 'none', title: 'Reduced motion' }], dynamicTitle: true } },
    quiet: { description: 'Quiet mode', toolbar: { title: 'Quiet', icon: 'eyeclose', items: [{ value: 'off', title: 'Normal' }, { value: 'on', title: 'Quiet' }], dynamicTitle: true } },
  },
  initialGlobals: { room: 'sage-whiskers', style: 'botanical', mode: 'light', locale: 'ar', motion: 'full', quiet: 'off' },
  decorators: [(Story, { globals }) => <Providers client={client}><MemoryRouter><Dressed look={globals as unknown as Globals}><Story /></Dressed></MemoryRouter></Providers>],
});
