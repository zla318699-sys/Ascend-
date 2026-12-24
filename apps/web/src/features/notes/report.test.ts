import { describe, expect, it } from 'vitest';
import type { NoteTree } from '@/store/shelf';
import { PARTS, partsOf, review, SAID, template, wordsIn, type CheckId } from './report';

const h = (title: string) => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: title }] });
const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const many = (n: number) => Array.from({ length: n }, (_, i) => `كلمة${i}`).join(' ');
const doc = (...content: object[]): NoteTree => ({ type: 'doc', content });
const whole = (patch: Partial<Record<(typeof PARTS)[number], object[]>> = {}) => doc(...PARTS.flatMap((x) => [h(SAID.ar[x].title), ...(patch[x] ?? [p(many(40))])]));
const state = (tree: NoteTree, id: CheckId) => review(tree, 'ar').find((c) => c.id === id)?.state;

describe('a technical report', () => {
  it('starts with seven parts in their order, each with its question, in both languages', () => {
    for (const locale of ['ar', 'en'] as const) {
      const found = partsOf(template(locale));
      expect(found.map((x) => x.part)).toEqual([...PARTS]);
      expect(review(template(locale), locale).find((c) => c.id === 'unwritten')).toMatchObject({ state: 'todo' });
    }
  });
  it('is good when it is whole', () => { expect(review(whole(), 'ar').filter((c) => c.state !== 'good')).toEqual([]); });
  it('names the parts that are missing and the ones not written yet', () => {
    const tree = doc(h('المقدمة'), p(many(40)), h('النتائج'), p(SAID.ar.results.ask));
    expect(review(tree, 'ar').find((c) => c.id === 'parts')?.values.list).toBe('الملخص، الطريقة، المناقشة، التوصيات، المراجع');
    expect(review(tree, 'ar').find((c) => c.id === 'unwritten')?.values.list).toBe('النتائج');
  });
  it('sees a changed order, a long abstract, thin parts and a wall of text', () => {
    expect(state(doc(h('النتائج'), p(many(40)), h('المقدمة'), p(many(40))), 'order')).toBe('look');
    expect(state(whole({ abstract: [p(many(260))] }), 'abstract')).toBe('todo');
    expect(state(whole({ method: [p(many(8))] }), 'short')).toBe('look');
    expect(state(whole({ discussion: [p(many(170))] }), 'long')).toBe('look');
  });
  it('points at an opinion among the results, and only there', () => {
    expect(state(whole({ results: [p(`${many(30)} وأعتقد إن السرعة ممتازة`)] }), 'opinion')).toBe('look');
    expect(state(whole({ discussion: [p(`${many(30)} وأعتقد إن السرعة ممتازة`)] }), 'opinion')).toBe('good');
  });
  it('wants a table to be spoken of, and the sources to be listed', () => {
    const table = { type: 'table', content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [p('12')] }] }] };
    expect(state(whole({ results: [table, p(many(30))] }), 'tables')).toBe('todo');
    expect(state(whole({ results: [table, p(`جدول 1 بيوضح ${many(30)}`)] }), 'tables')).toBe('good');
    expect(state(whole({ sources: [p('كتاب')] }), 'sources')).toBe('todo');
  });
  it('reads English headings and words inside a table', () => {
    expect(partsOf(doc(h('Introduction'), p('x'), h('Appendix'))).map((x) => x.part)).toEqual(['intro', null]);
    expect(wordsIn(doc(p('one'), p('two')))).toBe('one two');
  });
});
