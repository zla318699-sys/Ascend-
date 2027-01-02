import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { useLayoutEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { HOME } from '@/features/lab/sample';
import { I18nProvider, loadLocale } from '@/i18n';

/** The file of the tiles, on its way until somebody lets it come. */
const file = vi.hoisted(() => { let come = () => {}; const here = new Promise<void>((done) => { come = done; }); return { here, come: () => come() }; });
vi.mock('./home-view', async () => { await file.here; return { HomeView: () => <p>the tiles</p> }; });

/** Lets the file come when the page has been drawn, and before anything that a page does after drawing. */
function Then({ children }: { children: ReactNode }) {
  useLayoutEffect(() => file.come(), []);
  return children;
}

it('shows the tiles whenever their file comes, also between drawing the page and looking after it', async () => {
  localStorage.setItem('ascend.look.v1', JSON.stringify({ style: 'bento' }));
  document.documentElement.dataset.style = 'bento';
  const { FirstPage } = await import('./first-page');
  const page = document.body.appendChild(document.createElement('div'));
  // As in a browser: what comes after drawing is not hurried by the test.
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
  const root = createRoot(page);
  root.render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LookProvider><I18nProvider><Then><FirstPage home={HOME} name="زين" ladder={[1, 4]} morning /></Then></I18nProvider></LookProvider></MemoryRouter></QueryClientProvider>);
  await vi.waitFor(() => expect(page.querySelector('[role=status]')).not.toBeNull(), { interval: 1 }).catch(() => undefined);
  await vi.waitFor(() => expect(page.textContent).toContain('the tiles'), { timeout: 900 });
  root.unmount();
});

it('greets a learner who came in with a code and has not said their name', async () => {
  localStorage.clear();
  await loadLocale('ar');
  const { FirstPage } = await import('./first-page');
  document.documentElement.dataset.style = 'botanical';
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LookProvider><I18nProvider><FirstPage home={HOME} name="" ladder={[1, 4]} morning /></I18nProvider></LookProvider></MemoryRouter></QueryClientProvider>);
  expect(await screen.findByText('صباح الخير')).toBeInTheDocument();
});
