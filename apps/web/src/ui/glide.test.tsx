import { render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LookProvider } from '@/ade/theme';
import { Glide } from './motion';

/** Three places in a row, each 80 wide, and the mark behind the chosen one. */
const Row = ({ at, group = 'row' }: { at: number | null; group?: string }) => <LookProvider>{[0, 1, 2].map((i) => <div key={i} data-x={i * 80}>{i === at ? <Glide group={group} /> : null}</div>)}</LookProvider>;
const animate = vi.fn();

beforeEach(() => {
  Element.prototype.animate = animate;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const x = Number(this.closest<HTMLElement>('[data-x]')?.dataset.x ?? 0);
    return { x, y: 10, left: x, right: x + 80, top: 10, bottom: 50, width: 80, height: 40 } as DOMRect;
  });
});
afterEach(() => { vi.restoreAllMocks(); animate.mockReset(); localStorage.clear(); Reflect.deleteProperty(Element.prototype, 'animate'); });

it('a mark begins where the last one was, and ends behind the thing that was chosen', () => {
  const { rerender } = render(<Row at={0} />);
  expect(animate).not.toHaveBeenCalled();
  rerender(<Row at={2} />);
  // 160 to the left of its place, whichever way the page is read, and by the spring that ADE has for it.
  expect(animate).toHaveBeenCalledExactlyOnceWith([{ inset: '0px 160px 0px -160px' }, { inset: '0px' }], { duration: 181, easing: expect.stringMatching(/^linear\(0, .*1\)$/) });
});

it('nothing glides for whoever asked for stillness', () => {
  localStorage.setItem('ascend.look.v1', JSON.stringify({ motion: 'none' }));
  const { rerender } = render(<Row at={0} />);
  rerender(<Row at={1} />);
  expect(animate).not.toHaveBeenCalled();
});

it('a mark does not come from a place that was left long ago, nor from another set', async () => {
  const { rerender } = render(<Row at={0} />);
  rerender(<Row at={null} />);
  await Promise.resolve();
  rerender(<Row at={2} />);
  rerender(<Row at={1} group="other" />);
  expect(animate).not.toHaveBeenCalled();
});
