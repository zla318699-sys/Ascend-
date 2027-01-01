import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { I18nProvider, loadLocale } from '@/i18n';
import Surface from './surfaces';

const shown = (id: 'lab' | 'read') => render(<QueryClientProvider client={new QueryClient()}><LookProvider><I18nProvider><Surface id={id} /></I18nProvider></LookProvider></QueryClientProvider>);

beforeEach(async () => { await loadLocale('ar'); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
afterEach(() => vi.unstubAllGlobals());

/** What somebody sees while choosing a look is of this term as well. */
it('previews a lab of this term', () => {
  shown('lab');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('لوحة الـ 8 ليدات');
  expect(screen.getByText('معامل تطبيقية')).toBeInTheDocument();
});

it('shows how a lesson reads with words of this term', () => {
  const { container } = shown('read');
  expect(container).toHaveTextContent(/Router/);
  expect(container).not.toHaveTextContent(/Switch|MAC Table/);
});
