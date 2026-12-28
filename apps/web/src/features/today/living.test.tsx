import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { HOME } from '@/features/lab/sample';
import { I18nProvider } from '@/i18n';
import { Alive } from '@/three/gate';
import type { HomeProps } from './day';
import { HomeView } from './home-view';
import { Sunlit } from './sunlit';

const able = vi.hoisted(() => ({ is: true }));
vi.mock('@/plant/can-render', () => ({ canRender3D: () => able.is, readDeviceFor3D: () => ({}) }));

const WAKE = 'حرّك نبتتك بإيدك';
const scene = vi.fn(() => <i>the living plant</i>);
/** As the page gives it: with its own button in the tiles, and at once where somebody has pressed one already. */
const live: NonNullable<HomeProps['live']> = (picture, asked) => <Alive picture={picture} {...(asked ? {} : { ask: WAKE })}>{scene}</Alive>;
const props: HomeProps = { home: HOME, name: 'زين', ladder: [1, 4], morning: true, live };
const show = (page: React.ReactNode) => { render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><LookProvider><I18nProvider>{page}</I18nProvider></LookProvider></MemoryRouter></QueryClientProvider>); act(() => { vi.advanceTimersByTime(4000); }); };

beforeEach(() => {
  able.is = true; scene.mockClear(); vi.useFakeTimers({ shouldAdvanceTime: true });
  // jsdom knows no dialog that lies over a page.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
});

it.each([['the tiles', <HomeView key="t" {...props} />], ['the book', <Sunlit key="b" {...props} />]])('in %s the living plant has one button, and nothing of it is made before that is pressed', async (_, page) => {
  show(page);
  expect(screen.getAllByRole('button', { name: WAKE })).toHaveLength(1);
  expect(scene).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: WAKE }));
  act(() => { vi.advanceTimersByTime(4000); });
  await waitFor(() => expect(scene).toHaveBeenCalled());
  expect(screen.getByText('the living plant')).toBeInTheDocument();
});

it('offers none where the device cannot carry it: the photograph is there either way', () => {
  able.is = false;
  show(<Sunlit {...props} />);
  expect(screen.queryByRole('button', { name: WAKE })).toBeNull();
  expect(document.querySelector('.sun-view img')).not.toBeNull();
});
