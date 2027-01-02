import { act, render, screen } from '@testing-library/react';
import { keepSubject, lastSubject, useLastWorld } from './last';

const Shown = () => <p>{useLastWorld()}</p>;

describe('the subject that was studied last', () => {
  it('gives its place to what stands around every page, at once and the next time', () => {
    render(<Shown />);
    expect(screen.getByText('switching')).toBeInTheDocument();
    act(() => keepSubject('k', 'kab'));
    expect(screen.getByText('market')).toBeInTheDocument();
    // What boot.js reads before the code is here.
    expect([lastSubject(), localStorage.getItem('ascend.road.in')]).toEqual(['k', 'market']);
    act(() => keepSubject('t', null));
    expect(screen.getByText('switching')).toBeInTheDocument();
    expect(localStorage.getItem('ascend.road.in')).toBe('switching');
  });
});
