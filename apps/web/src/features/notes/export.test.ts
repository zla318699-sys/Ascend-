import { describe, expect, it } from 'vitest';
import type { NoteTree } from '@/store/shelf';
import written from '../../../../api/tests/fixtures/written-note.json';
import { fileName, toMarkdown } from './export';

const p = (...content: unknown[]) => ({ type: 'paragraph', content: content.map((x) => (typeof x === 'string' ? { type: 'text', text: x } : x)) });
const t = (text: string, ...marks: unknown[]) => ({ type: 'text', text, marks: marks.map((m) => (typeof m === 'string' ? { type: m } : m)) });
const doc = (...content: unknown[]): NoteTree => ({ type: 'doc', content });
const cell = (type: string, text: string) => ({ type, content: [p(text)] });

describe('a note as Markdown', () => {
  it('has its name on top, and its headings below that', () => {
    expect(toMarkdown(doc({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'الجذر' }] }, p('أقل Bridge ID')), 'STP')).toBe('# STP\n\n### الجذر\n\nأقل Bridge ID\n');
  });
  it('writes what is marked in a line, with the spaces outside the marks', () => {
    expect(toMarkdown(doc(p(t('مهم ', 'bold'), t('جدًا', 'italic'), ' ', t('x=1', 'code'), ' ', t('علّم', 'highlight'), ' ', t('قديم', 'strike'), ' ', t('هنا', { type: 'link', attrs: { href: 'https://example.org/a_(b)' } }))))).toBe('**مهم** *جدًا* `x=1` ==علّم== ~~قديم~~ [هنا](https://example.org/a_\\(b\\))\n');
  });
  it('writes lists in lists, tasks, quotations and code', () => {
    const li = (...content: unknown[]) => ({ type: 'listItem', content });
    expect(toMarkdown(doc(
      { type: 'bulletList', content: [li(p('أول'), { type: 'bulletList', content: [li(p('جواه'))] }), li(p('تاني'))] },
      { type: 'orderedList', attrs: { start: 3 }, content: [li(p('تلاتة')), li(p('أربعة'))] },
      { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: true }, content: [p('خلصت')] }, { type: 'taskItem', attrs: { checked: false }, content: [p('لسه')] }] },
      { type: 'blockquote', content: [p('قال'), p('وقال')] },
      { type: 'codeBlock', attrs: { language: 'sql' }, content: [{ type: 'text', text: 'SELECT 1\n```' }] },
      { type: 'horizontalRule' },
    ))).toBe('- أول\n  - جواه\n- تاني\n\n3. تلاتة\n4. أربعة\n\n- [x] خلصت\n- [ ] لسه\n\n> قال\n>\n> وقال\n\n````sql\nSELECT 1\n```\n````\n\n---\n');
  });
  it('writes a table, and nothing in a cell ends it', () => {
    expect(toMarkdown(doc({ type: 'table', content: [{ type: 'tableRow', content: [cell('tableHeader', 'المنفذ'), cell('tableHeader', 'MAC')] }, { type: 'tableRow', content: [cell('tableCell', 'a|b'), { type: 'tableCell', content: [p('0A'), p('0B')] }] }] }))).toBe('| المنفذ | MAC |\n| --- | --- |\n| a\\|b | 0A<br>0B |\n');
  });
  it('does not let plain words turn into marks', () => {
    expect(toMarkdown(doc(p('2 * 3 * 4 و a_b_c و <b>'), p('# مش عنوان'), p('- مش قايمة'), p('1. مش رقم')))).toBe('2 \\* 3 \\* 4 و a\\_b\\_c و \\<b>\n\n\\# مش عنوان\n\n\\- مش قايمة\n\n1\\. مش رقم\n');
  });
  it('loses no word of a note that has everything the editor can write', () => {
    const all = written as NoteTree;
    const words: string[] = []; const walk = (n: { text?: string; content?: unknown[] }) => { if (n.text) words.push(...n.text.split(/\s+/).filter(Boolean)); n.content?.forEach((c) => walk(c as never)); }; walk(all as never);
    const text = toMarkdown(all, 'كله').replaceAll('\\', '');
    expect(words.length).toBeGreaterThan(20);
    expect(words.filter((w) => !text.includes(w))).toEqual([]);
  });
  it('has a name that every system takes', () => { expect(fileName('STP: الجذر / 2025?', 'md')).toBe('STP الجذر 2025.md'); expect(fileName('  ', 'json')).toBe('ascend-note.json'); });
});
