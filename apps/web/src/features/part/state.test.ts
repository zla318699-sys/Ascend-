import { describe, expect, it } from 'vitest';
import { orderOf, partIsOver, phaseOf, sparksOf, stagesOf, wiresOf, type Session } from './state';

const at = (step: Session['step'], more: Partial<Session> = {}) => ({ step, part: 2, drawn: true, outcome: null, feedback: null, scene: null, trial: null, ...more }) as Session;
const scene = (wrong: string[]) => ({ wrong, right: 'SW2' }) as Session['scene'];
const told = (verdict: string, outcome: Session['outcome'], wrong = ['SW1']) => at('feedback', { outcome, scene: scene(wrong), feedback: { verdict } as Session['feedback'] });

describe('which of the three steps the learner is at', () => {
  it('goes from the guess to the explanation and to the question, and back to the explanation after a miss', () => {
    expect((['try', 'explain', 'recall', 'repair', 'link'] as const).map((step) => phaseOf(at(step)))).toEqual([0, 1, 2, 1, 3]);
  });
  it('stays at the question until it is really behind', () => {
    expect([phaseOf(told('partial', 'again')), phaseOf(told('correct', 'confirm')), phaseOf(told('correct', 'passed'))]).toEqual([2, 2, 3]);
  });
});

describe('the spark of a wrong guess', () => {
  it('stands where the mistake was, one for each, until a question of the same idea is answered right', () => {
    expect(sparksOf(at('explain', { scene: scene(['SW1', 'SW3']) }))).toEqual([{ at: 'SW1', is: 'spark' }, { at: 'SW3', is: 'spark' }]);
    expect(sparksOf(told('partial', 'again'))).toEqual([{ at: 'SW1', is: 'spark' }]);
    expect(sparksOf(told('correct', 'passed'))).toEqual([{ at: 'SW1', is: 'light' }]);
    expect(sparksOf(at('link', { scene: scene(['SW1']) }))).toEqual([{ at: 'SW1', is: 'light' }]);
    expect(sparksOf(at('repair', { scene: scene(['SW1']) }))).toEqual([{ at: 'SW1', is: 'spark' }]);
  });
  it('is not there for whoever guessed right, nor while a question is open', () => {
    expect(sparksOf(at('explain', { scene: scene([]) }))).toEqual([]);
    expect(sparksOf(at('recall'))).toEqual([]);
  });
});

describe('the end of a part', () => {
  it('is when another part follows, or the same one was left for tomorrow, and not a step inside it', () => {
    expect(partIsOver(at('link'), at('try', { part: 3 }))).toBe(true);
    expect(partIsOver(at('feedback'), at('explain', { part: 3, drawn: false }))).toBe(true);
    expect(partIsOver(at('explain'), at('recall'))).toBe(false);
  });
  it('is not said of a part without a page of its own, nor of the end of the lesson, which has a page for that', () => {
    expect(partIsOver(at('link', { drawn: false }), at('explain', { part: 3 }))).toBe(false);
    expect(partIsOver(at('link'), at('summary', { part: 2 }))).toBe(false);
  });
});

describe('the network', () => {
  const three = [{ name: 'SW1', number: 32768, mac: '' }, { name: 'SW2', number: 20480, mac: '' }, { name: 'SW3', number: 28672, mac: '' }];
  it('is put in order from the lowest number', () => { expect(orderOf(three).map((d) => d.name)).toEqual(['SW2', 'SW3', 'SW1']); });
  it('has cables that say nothing before it is solved, and afterwards one that rests between the two that are not the root', () => {
    expect(wiresOf(three)).toEqual([[0, 1, 'plain'], [1, 2, 'plain'], [0, 2, 'plain']]);
    expect(wiresOf(three, 'SW2')).toEqual([[0, 1, 'on'], [1, 2, 'on'], [0, 2, 'idle']]);
    expect(wiresOf(three, 'SW1')).toEqual([[0, 1, 'on'], [1, 2, 'idle'], [0, 2, 'on']]);
    expect(wiresOf(three.slice(0, 2), 'SW2')).toEqual([[0, 1, 'on']]);
  });
});

describe('the second explanation', () => {
  it('is a line that opens it and its steps, as it is written', () => {
    expect(stagesOf('المقارنة على مرحلتين:\n- الأولوية الأول: الأقل يكسب.\n- لو اتساوت: عنوان MAC الأقل يكسب.')).toEqual({ lead: 'المقارنة على مرحلتين:', steps: ['الأولوية الأول: الأقل يكسب.', 'لو اتساوت: عنوان MAC الأقل يكسب.'] });
    expect(stagesOf('سطر واحد من غير خطوات.')).toEqual({ lead: 'سطر واحد من غير خطوات.', steps: [] });
  });
});
