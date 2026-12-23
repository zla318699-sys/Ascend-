import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@fontsource/el-messiri/arabic-600.css';
import '@fontsource/el-messiri/latin-600.css';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-600.css';
import '@fontsource/vazirmatn/latin-400.css';
import '@fontsource/vazirmatn/latin-600.css';
// Downloaded only by a page that shows code.
import '@fontsource/ibm-plex-mono/latin-400.css';
import './styles/app.css';
import './app/install';
import { Providers } from './app/providers';
import { router } from './app/router';
import { savedLocale } from './ade/theme';
import { loadLocale } from './i18n';

const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode><Providers><RouterProvider router={router} /></Providers></StrictMode>,
);
// Arabic is already here. A reader of English waits for the words instead of seeing the other language first.
void loadLocale(savedLocale()).then(start, start);
