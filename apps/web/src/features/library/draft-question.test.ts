import { describe, expect, it } from 'vitest';
import { toQuestion, type Draft } from './draft-question';

const draft = (patch: Partial<Draft>): Draft => ({ concept: 'c1', kind: 'choice', stem: 'سؤال؟', rows: [{ text: 'أ', right: true }, { text: 'ب', right: false }], yes: null, text: '', near: '', explanation: '', ...patch });

describe('a question a teacher writes', () => {
  it('keeps the right option as the key', () => {
    expect(toQuestion(draft({}))).toMatchObject({ kind: 'choice', options: [{ id: 'o1', text: 'أ' }, { id: 'o2', text: 'ب' }], answer: { option: 'o1' } });
  });
  it('is not ready without a right option, or with more than one', () => {
    expect(toQuestion(draft({ rows: [{ text: 'أ', right: false }, { text: 'ب', right: false }] }))).toBeNull();
    expect(toQuestion(draft({ rows: [{ text: 'أ', right: true }, { text: 'ب', right: true }] }))).toBeNull();
  });
  it('ignores empty rows and refuses two that say the same', () => {
    expect(toQuestion(draft({ rows: [{ text: 'أ', right: true }, { text: ' ', right: false }] }))).toBeNull();
    expect(toQuestion(draft({ rows: [{ text: 'أ', right: true }, { text: 'أ ', right: false }] }))).toBeNull();
    expect(toQuestion(draft({ rows: [{ text: 'أ', right: true }, { text: '', right: false }, { text: 'ب', right: false }] }))?.options).toHaveLength(2);
  });
  it('writes the key each kind needs', () => {
    expect(toQuestion(draft({ kind: 'multi', rows: [{ text: 'أ', right: true }, { text: 'ب', right: true }, { text: 'ج', right: false }] }))?.answer).toEqual({ options: ['o1', 'o2'] });
    expect(toQuestion(draft({ kind: 'boolean', yes: false }))?.answer).toEqual({ value: false });
    expect(toQuestion(draft({ kind: 'cloze', stem: 'السويتش في الطبقة ____', text: 'التانية، الثانية' }))?.answer).toEqual({ accept: ['التانية', 'الثانية'] });
    expect(toQuestion(draft({ kind: 'numeric', text: '٣٢٧٦٨', near: '' }))?.answer).toEqual({ value: 32768, tolerance: 0 });
    expect(toQuestion(draft({ kind: 'numeric', text: '2.5', near: '0.1' }))?.answer).toEqual({ value: 2.5, tolerance: 0.1 });
    expect(toQuestion(draft({ kind: 'short', rows: [{ text: 'يتعلم العناوين', right: false }] }))?.answer).toEqual({ points: [{ id: 'p1', text: 'يتعلم العناوين' }] });
  });
  it('hides the right order by shuffling what is shown', () => {
    const rows = ['واحد', 'اتنين', 'تلاتة', 'أربعة'].map((text) => ({ text, right: false }));
    const made = toQuestion(draft({ kind: 'order', rows }))!;
    const shown = made.options!.map((o) => o.id);
    expect((made.answer as { order: string[] }).order.map((id) => made.options!.find((o) => o.id === id)!.text)).toEqual(['واحد', 'اتنين', 'تلاتة', 'أربعة']);
    expect(shown).not.toEqual((made.answer as { order: string[] }).order);
  });
  it('needs a blank in a sentence to complete, and a number for a number', () => {
    expect(toQuestion(draft({ kind: 'cloze', stem: 'من غير فراغ', text: 'x' }))).toBeNull();
    expect(toQuestion(draft({ kind: 'numeric', text: 'كتير' }))).toBeNull();
    expect(toQuestion(draft({ kind: 'boolean', yes: null }))).toBeNull();
  });
});
