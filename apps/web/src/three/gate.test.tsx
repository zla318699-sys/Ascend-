import { act, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { Alive } from './gate';

vi.mock('@/plant/can-render', () => ({ canRender3D: () => true, readDeviceFor3D: () => ({}) }));

const scene = vi.fn(({ onReady }: { onReady: () => void }) => <button type="button" onClick={onReady}>scene</button>);
const show = (ask?: string) => render(<LookProvider><Alive picture={<i>picture</i>} {...(ask ? { ask } : {})}>{scene}</Alive></LookProvider>);

it('leaves the scene where it is until someone asks for it, when it has a name to be asked by', () => {
  vi.useFakeTimers();
  scene.mockClear();
  show('حرّك النبتة');
  act(() => { vi.advanceTimersByTime(10_000); });
  expect(scene).not.toHaveBeenCalled();
  act(() => { screen.getByRole('button', { name: 'حرّك النبتة' }).click(); });
  expect(scene).toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'حرّك النبتة' })).toBeNull();
  vi.useRealTimers();
});

it('brings it by itself where the scene is what the page is for', () => {
  vi.useFakeTimers();
  scene.mockClear();
  show();
  act(() => { vi.advanceTimersByTime(4000); });
  expect(scene).toHaveBeenCalled();
  vi.useRealTimers();
});
