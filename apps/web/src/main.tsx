import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
// Which letters do what is decided in packages/ade/source.mjs. A browser fetches a file here only when a page uses it:
// 500 with the first lesson, 900 with a style that asks for it, the last one with code.
import '@fontsource/alyamama/arabic-500.css';
import '@fontsource/alyamama/latin-500.css';
import '@fontsource/alyamama/arabic-700.css';
import '@fontsource/alyamama/latin-700.css';
import '@fontsource/alyamama/arabic-900.css';
import '@fontsource/alyamama/latin-900.css';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-600.css';
import '@fontsource/atkinson-hyperlegible-next/latin-400.css';
import '@fontsource/atkinson-hyperlegible-next/latin-600.css';
import '@fontsource/atkinson-hyperlegible-mono/latin-400.css';
import './styles/app.css';
import './app/install';
import { newClient, Providers } from './app/providers';
import { router } from './app/router';
import { loadStyle, savedLocale } from './ade/theme';
import { homeQuery } from './api/queries';
import { meQuery, rememberOwner } from './api/session';
import { loadLocale } from './i18n';

const client = newClient();
rememberOwner(client);
/** Once the app has drawn itself, the page's own welcome has done its work: src/boot.js, src/features/auth/frame.ts. */
function Taken() {
  useEffect(() => { delete document.documentElement.dataset.first; }, []);
  return null;
}
const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode><Providers client={client}><RouterProvider router={router} /></Providers><Taken /></StrictMode>,
);

/** The page's own code. */
const routed = new Promise<void>((done) => {
  if (router.state.initialized) { done(); return; }
  const stop = router.subscribe((state) => { if (state.initialized) { stop(); done(); } });
});
// boot.js asked who is here before this file arrived, so the answer is usually waiting. The page is then drawn once,
// complete, instead of a waiting screen first and the page after it. When the answer is slow the waiting screen shows.
const known = Promise.all([routed, client.prefetchQuery(meQuery).then(() => (window.location.pathname === '/' && client.getQueryData(meQuery.queryKey) ? client.prefetchQuery(homeQuery) : undefined))]);
const soon = new Promise<void>((done) => setTimeout(done, 200));
// Whoever was here before has the letters on the device. Waiting the few milliseconds they take keeps the first words from
// changing their width right after they are drawn.
const letters = document.documentElement.dataset.first === undefined ? Promise.allSettled(['400 1em Vazirmatn', '600 1em Vazirmatn', '400 1em "Atkinson Hyperlegible Next"', '600 1em "Atkinson Hyperlegible Next"', '700 1em Alyamama'].map((font) => document.fonts.load(font, 'اa1'))) : null;
// The great word behind a page comes in once its letters are here, and not in other letters first.
void document.fonts.load('700 1em Alyamama', 'A').catch(() => undefined).then(() => { delete document.documentElement.dataset.bare; });
// Arabic and the base style are already here. Whoever chose English or another style waits for that file instead of
// seeing the wrong one first.
void Promise.all([loadLocale(savedLocale()), loadStyle().catch(() => undefined)]).then(() => Promise.race([Promise.all([known, letters]), soon])).then(start, start);
