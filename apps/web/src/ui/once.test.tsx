import { fireEvent, render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useOnce } from './motion';

const Welcome = ({ what }: { what: string }) => { const { first, begun } = useOnce(what); return <i onAnimationStart={begun}>{first ? 'welcome' : 'there'}<b /></i>; };
const says = (what: string) => { const { container, unmount } = render(<Welcome what={what} />); return { text: () => container.textContent, begin: (part = 'i') => fireEvent.animationStart(container.querySelector(part)!), unmount }; };

it('a welcome that was seen is not given again', () => {
  const first = says('light');
  first.begin();
  expect(first.text()).toBe('welcome');
  first.unmount();
  expect(says('light').text()).toBe('there');
});

// Today draws its place first and then itself. On a busy device the place can be there for a while and its movement not have begun.
it('a welcome whose place was taken before it began to move is still to come', () => {
  vi.useFakeTimers();
  const place = says('object');
  expect(place.text()).toBe('welcome');
  vi.advanceTimersByTime(500);
  // Something inside it that moves is not the welcome.
  place.begin('b');
  place.unmount();
  expect(says('object').text()).toBe('welcome');
  vi.useRealTimers();
});
