import { act, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useOnce } from './motion';

const Welcome = ({ what }: { what: string }) => <i>{useOnce(what) ? 'welcome' : 'there'}</i>;
const says = (what: string) => { const { container, unmount } = render(<Welcome what={what} />); return { text: () => container.textContent, unmount }; };

it('a welcome that was seen is not given again', () => {
  vi.useFakeTimers();
  const first = says('light');
  act(() => { vi.advanceTimersByTime(60); });
  expect(first.text()).toBe('welcome');
  first.unmount();
  expect(says('light').text()).toBe('there');
  vi.useRealTimers();
});

// Today draws its place first and then itself. When the answer is quicker than the first picture, nobody has seen the place.
it('a welcome whose place was taken before the page was drawn is still to come', () => {
  vi.useFakeTimers();
  const place = says('object');
  expect(place.text()).toBe('welcome');
  place.unmount();
  expect(says('object').text()).toBe('welcome');
  vi.useRealTimers();
});
