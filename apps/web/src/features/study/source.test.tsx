import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { LookProvider } from '@/ade/theme';
import type { Schemas } from '@/api/types';
import { I18nProvider, loadLocale } from '@/i18n';
import { SourceLine } from './source';

const file = { document_id: '0197f0c0-0000-7000-8000-000000000001', title: 'Switching', origin: 'file' } as unknown as Schemas['SourceRef'];
const show = (page: number | null) =>
  render(<MemoryRouter><LookProvider><I18nProvider><SourceLine source={{ ...file, page }} /></I18nProvider></LookProvider></MemoryRouter>);

afterEach(() => localStorage.clear());

describe('where the words come from', () => {
  it('opens the file at the page that is named', () => {
    show(12);
    const link = screen.getByRole('link', { name: 'من صفحة ١٢، Switching' });
    expect(link).toHaveAttribute('href', `/read/${file.document_id}?page=12`);
  });
  it('says that the page is not known instead of naming page 1', () => {
    show(null);
    const link = screen.getByRole('link', { name: 'من Switching، الصفحة مش معروفة' });
    expect(link).toHaveAttribute('href', `/read/${file.document_id}`);
  });
  it('names the page of a lecture that nobody can open from here', () => {
    render(<MemoryRouter><LookProvider><I18nProvider><SourceLine source={{ document_id: null, title: 'المحاضرة التانية', origin: 'lecture', page: 7, quote: '' }} /></I18nProvider></LookProvider></MemoryRouter>);
    expect(screen.getByText('من صفحة ٧، المحاضرة التانية')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('says so in English too', async () => {
    await loadLocale('en');
    localStorage.setItem('ascend.look.v1', JSON.stringify({ locale: 'en' }));
    show(null);
    expect(screen.getByRole('link', { name: 'From Switching, page not known' })).toBeInTheDocument();
  });
});
