import { Editor } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { parts } from './editor';

const EVERYTHING = `
  <h1>عنوان</h1><h2>Part</h2><h3>جزء</h3>
  <p>كلام <strong>تقيل</strong> <em>مايل</em> <u>تحته خط</u> <s>مشطوب</s> <code>x = 1</code> <mark>مهم</mark> <a href="https://example.org/a">رابط</a><br>سطر</p>
  <ul><li><p>نقطة</p><ul><li><p>جواها</p></li></ul></li></ul>
  <ol start="3"><li><p>تالت</p></li></ol>
  <ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>خلصت</p></li><li data-type="taskItem" data-checked="false"><p>لسه</p></li></ul>
  <blockquote><p>اقتباس</p></blockquote><hr>
  <pre><code class="language-sql">SELECT 1;</code></pre>
  <table><tbody><tr><th><p>اسم</p></th><th><p>رقم</p></th></tr><tr><td colspan="2"><p>أ</p></td></tr></tbody></table>`;

describe('what the editor writes', () => {
  // The server refuses any part that it does not know. Its own tests read this same file.
  it('is what the server knows', async () => {
    const editor = new Editor({ extensions: parts(''), textDirection: 'auto', content: EVERYTHING });
    const doc = editor.getJSON();
    editor.destroy();
    const kinds = new Set<string>();
    const walk = (n: { type?: string; marks?: { type: string }[]; content?: unknown[] }) => { kinds.add(n.type!); n.marks?.forEach((m) => kinds.add(m.type)); (n.content as (typeof n)[] | undefined)?.forEach(walk); };
    walk(doc);
    for (const kind of ['heading', 'bulletList', 'orderedList', 'taskItem', 'blockquote', 'horizontalRule', 'codeBlock', 'tableHeader', 'tableCell', 'hardBreak', 'bold', 'italic', 'underline', 'strike', 'code', 'highlight', 'link']) expect(kinds, kind).toContain(kind);
    await expect(`${JSON.stringify(doc, null, 1)}\n`).toMatchFileSnapshot('../../../../api/tests/fixtures/written-note.json');
  });
});
