import { Extension } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { dirOf } from '@/ui/direction';

/**
 * Every part of a note stands on the side of its own words. `dir="auto"` cannot do that for a list, a quotation or a
 * table: they hold no words themselves, only parts that have a direction already, so a browser finds nothing and puts
 * their marks on the left. It is only how a note is shown. What is kept does not change.
 */
export function sidesOf(doc: Node): { at: number; to: number; dir: 'rtl' | 'ltr' }[] {
  const found: { at: number; to: number; dir: 'rtl' | 'ltr' }[] = [];
  doc.descendants((node, at) => {
    if (node.isText || node.isLeaf || node.type.name === 'codeBlock') return false;
    // An item takes the side of its list, so the marks of one list stand under each other. Its words keep their own.
    const list = /^(listItem|taskItem|tableRow|tableCell|tableHeader)$/.test(node.type.name) ? null : dirOf(node.textBetween(0, node.content.size, ' '));
    if (list) found.push({ at, to: at + node.nodeSize, dir: list });
    return !node.isTextblock;
  });
  return found;
}

export const Sides = Extension.create({
  name: 'sides',
  addProseMirrorPlugins: () => [new Plugin({ props: { decorations: (state) => DecorationSet.create(state.doc, sidesOf(state.doc).map((s) => Decoration.node(s.at, s.to, { dir: s.dir }))) } })],
});
