import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { useSlide } from './use-slide';

function List({ order }: { order: string[] }) {
  const list = useSlide<HTMLOListElement>(order.join());
  return <ol ref={list}>{order.map((id) => <li key={id} data-row={id}>{id}</li>)}</ol>;
}
const moved = vi.fn();
const show = (order: string[]) => <LookProvider><List order={order} /></LookProvider>;

afterEach(() => { localStorage.clear(); moved.mockClear(); });

describe('rows that change places', () => {
  // jsdom has no layout, so each row stands fifty pixels under the one before it.
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', { configurable: true, get(this: HTMLElement) { return this.parentElement ? [...this.parentElement.children].indexOf(this) * 50 : 0; } });
  HTMLElement.prototype.animate = function (this: HTMLElement, frames: unknown) { moved(this.dataset.row, (frames as { transform: string }[])[0]!.transform); return {} as Animation; };

  it('slides the two that changed and leaves the third alone', () => {
    const { rerender } = render(show(['a', 'b', 'c']));
    expect(moved).not.toHaveBeenCalled();
    rerender(show(['b', 'a', 'c']));
    expect(moved.mock.calls).toEqual([['b', 'translateY(50px)'], ['a', 'translateY(-50px)']]);
  });
  it('does nothing when movement is off', () => {
    localStorage.setItem('ascend.look.v1', JSON.stringify({ motion: 'none' }));
    const { rerender } = render(show(['a', 'b']));
    rerender(show(['b', 'a']));
    expect(moved).not.toHaveBeenCalled();
  });
});
