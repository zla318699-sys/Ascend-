import { describe, expect, it } from 'vitest';
import { LAST, act, begin, pictureOf, question, viewOf, type Deed, type Lab } from './state';
import { firstOf } from './topic';

const after = (lab: Lab, ...deeds: Deed[]) => deeds.reduce(act, lab);

describe('a change waits for the guess', () => {
  it('shows the old tree until the learner has said who the root will be', () => {
    const lab = after(begin('root'), { do: 'choose', id: 'SW2' }, { do: 'priority', by: -1 });
    expect(question(lab)).toEqual({ kind: 'root', right: 'SW2' });
    expect(viewOf(lab).root).toBe('SW1');
    const told = act(lab, { do: 'guess', is: 'SW2' });
    expect(viewOf(told).root).toBe('SW2');
    expect(told.said?.right).toBe(true);
    expect(told.stage).toBe(LAST);
    expect(question(told)).toBeNull();
    expect(act(lab, { do: 'guess', is: 'SW1' }).said?.right).toBe(false);
  });
  it('several presses are one question, and going back leaves none', () => {
    const lab = after(begin('root'), { do: 'priority', by: -1 }, { do: 'priority', by: -1 });
    expect(lab.next?.priority.SW3).toBe(24576);
    expect(after(lab, { do: 'priority', by: 1 }, { do: 'priority', by: 1 }).next).toBeNull();
  });
  it('a cable is cut and joined again by the same press, and the answer can be shown without a guess', () => {
    const cut = act(begin('tree'), { do: 'cut', link: 'SW1-SW3' });
    expect(question(cut)).toEqual({ kind: 'blocked', right: false });
    const shown = act(cut, { do: 'show' });
    expect([viewOf(shown).blocked, shown.said, pictureOf(shown)]).toEqual([null, null, 'SW1-SW1-SW3']);
    expect(viewOf(after(shown, { do: 'cut', link: 'SW1-SW3' }, { do: 'show' })).blocked?.at).toBe('SW3');
  });
  it('a guess without a question changes nothing', () => {
    const lab = begin('tree');
    expect(act(lab, { do: 'guess', is: true })).toBe(lab);
  });
});

describe('where each part begins', () => {
  it('the storm has no protocol, and turning it on makes the tree', () => {
    const storm = begin('storm');
    expect([viewOf(storm).root, pictureOf(storm)]).toEqual([null, 'none-whole']);
    expect(act(storm, { do: 'cut', link: 'SW1-SW2' })).toBe(storm);
    const on = act(act(storm, { do: 'send' }), { do: 'power' });
    expect([viewOf(on).root, pictureOf(on), on.sent]).toEqual(['SW1', 'SW1-whole', null]);
  });
  it('no cable looks stopped before the last stage', () => {
    const lab = begin('tree');
    expect(pictureOf(lab)).toBe('SW1-open');
    expect(pictureOf(act(lab, { do: 'stage', to: LAST }))).toBe('SW1-whole');
    expect(act(lab, { do: 'stage', to: 9 }).stage).toBe(LAST);
  });
  it('the same part goes on where it was, and another one begins', () => {
    const lab = act(begin('tree'), { do: 'stage', to: 1 });
    expect(act(lab, { do: 'topic', is: 'tree' })).toBe(lab);
    expect(act(lab, { do: 'topic', is: 'ports' }).stage).toBe(LAST);
  });
  it('nothing is sent while a question is open, and every broadcast is a new one', () => {
    const lab = begin('tree');
    expect(after(lab, { do: 'send' }, { do: 'send' }).sent).toEqual({ from: 'SW1', n: 2 });
    const asked = act(lab, { do: 'cut', link: 'SW1-SW2' });
    expect(act(asked, { do: 'send' })).toBe(asked);
  });
});

it('the photograph that is asked for before the lab has come is the one that the lab begins with', () => {
  for (const topic of ['storm', 'tree', 'root', 'ports'] as const) expect(firstOf(topic), topic).toBe(pictureOf(begin(topic)));
});
