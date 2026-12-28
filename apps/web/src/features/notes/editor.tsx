import { Highlight } from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import type { Node } from '@tiptap/pm/model';
import { Placeholder } from '@tiptap/extensions';
import { EditorContent, useEditor, useEditorState, type Editor as Tiptap } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { StarterKit } from '@tiptap/starter-kit';
import { Bold, Code, Columns2, Heading2, Heading3, Highlighter, Italic, Layers, Link2, List, ListChecks, ListOrdered, MessageCircleQuestionMark, Quote, Redo2, Rows2, Search, SquareCode, Table2, Trash2, Undo2, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useI18n } from '@/i18n';
import { useWords } from '@/i18n/words';
import type { NoteTree } from '@/store/shelf';
import { Button } from '@/ui/button';
import { cx } from '@/ui/cx';
import { Dialog } from '@/ui/dialog';
import { TextField } from '@/ui/field';
import { staysOnTop } from '@/ui/stays';
import { wordsIn } from './report';
import { Sides } from './sides';
import { noteWords } from './words';

export const parts = (placeholder: string, task = (words: string) => words) => [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, defaultProtocol: 'https', protocols: ['http', 'https', 'mailto'], HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' } } }),
  TableKit.configure({ table: { resizable: false } }),
  TaskList,
  TaskItem.configure({ nested: true, a11y: { checkboxLabel: (node) => task(node.firstChild?.textContent ?? '') } }),
  Highlight,
  Sides,
  Placeholder.configure({ placeholder }),
];

export interface Written { doc: NoteTree; body: string }
export interface OnSelection { onCard?: (text: string) => void; onAsk: (text: string) => void; onSearch: (text: string) => void }

const Tool = ({ icon: Icon, label, on, disabled, press }: { icon: LucideIcon; label: string; on?: boolean; disabled?: boolean; press: () => void }) => (
  <button type="button" title={label} aria-label={label} aria-pressed={on} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={press}
    className={cx('grid size-10 shrink-0 place-items-center rounded-[0.7rem] transition-colors duration-(--motion-quick) disabled:opacity-40', on ? 'bg-primary text-on-primary' : 'hover:bg-sunken')}>
    <Icon size={19} strokeWidth={1.9} aria-hidden />
  </button>
);
const Gap = () => <span aria-hidden className="mx-0.5 h-6 w-px shrink-0 self-center bg-line-strong" />;

function LinkDialog({ editor, onClose }: { editor: Tiptap; onClose: () => void }) {
  const { t } = useI18n();
  const say = useWords(noteWords);
  const [href, setHref] = useState((editor.getAttributes('link').href as string | undefined) ?? '');
  const value = href.trim();
  const good = value === '' || /^(https?:\/\/|mailto:)\S+$/i.test(value) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value);
  const save = () => {
    const chain = editor.chain().focus().extendMarkRange('link');
    if (value) chain.setLink({ href: /^(https?:|mailto:)/i.test(value) ? value : `https://${value}` }).run(); else chain.unsetLink().run();
    onClose();
  };
  return (
    <Dialog open onClose={onClose} title={say('link')} footer={<Button disabled={!good} onClick={save}>{t('common.save')}</Button>}>
      <TextField label={say('linkTo')} hint={say('linkHint')} dir="ltr" inputMode="url" placeholder="https://" value={href} onChange={(e) => setHref(e.target.value)} />
    </Dialog>
  );
}

function Tools({ editor }: { editor: Tiptap }) {
  const say = useWords(noteWords);
  const [linking, setLinking] = useState(false);
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), highlight: e.isActive('highlight'), code: e.isActive('code'), link: e.isActive('link'),
      h2: e.isActive('heading', { level: 2 }), h3: e.isActive('heading', { level: 3 }), list: e.isActive('bulletList'), numbers: e.isActive('orderedList'), tasks: e.isActive('taskList'),
      quote: e.isActive('blockquote'), block: e.isActive('codeBlock'), table: e.isActive('table'), undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();
  return (
    <div ref={staysOnTop} role="toolbar" aria-label={say('tools')} data-chrome className="pane ink-room sticky top-3 z-10 -mx-1 flex gap-0.5 overflow-x-auto rounded-tile p-1.5 [scrollbar-width:none]">
      <Tool icon={Heading2} label={say('heading')} on={now.h2} press={() => run().toggleHeading({ level: 2 }).run()} />
      <Tool icon={Heading3} label={say('subheading')} on={now.h3} press={() => run().toggleHeading({ level: 3 }).run()} />
      <Gap />
      <Tool icon={Bold} label={say('bold')} on={now.bold} press={() => run().toggleBold().run()} />
      <Tool icon={Italic} label={say('italic')} on={now.italic} press={() => run().toggleItalic().run()} />
      <Tool icon={Highlighter} label={say('mark')} on={now.highlight} press={() => run().toggleHighlight().run()} />
      <Tool icon={Link2} label={say('link')} on={now.link} press={() => setLinking(true)} />
      <Gap />
      <Tool icon={List} label={say('list')} on={now.list} press={() => run().toggleBulletList().run()} />
      <Tool icon={ListOrdered} label={say('numbers')} on={now.numbers} press={() => run().toggleOrderedList().run()} />
      <Tool icon={ListChecks} label={say('tasks')} on={now.tasks} press={() => run().toggleTaskList().run()} />
      <Tool icon={Quote} label={say('quote')} on={now.quote} press={() => run().toggleBlockquote().run()} />
      <Gap />
      <Tool icon={Code} label={say('code')} on={now.code} press={() => run().toggleCode().run()} />
      <Tool icon={SquareCode} label={say('codeBlock')} on={now.block} press={() => run().toggleCodeBlock().run()} />
      <Tool icon={Table2} label={say('table')} on={now.table} press={() => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} />
      {now.table ? <>
        <Tool icon={Rows2} label={say('addRow')} press={() => run().addRowAfter().run()} />
        <Tool icon={Columns2} label={say('addColumn')} press={() => run().addColumnAfter().run()} />
        <Tool icon={Trash2} label={say('dropTable')} press={() => run().deleteTable().run()} />
      </> : null}
      <Gap />
      <Tool icon={Undo2} label={say('undo')} disabled={!now.undo} press={() => run().undo().run()} />
      <Tool icon={Redo2} label={say('redo')} disabled={!now.redo} press={() => run().redo().run()} />
      {linking ? <LinkDialog editor={editor} onClose={() => setLinking(false)} /> : null}
    </div>
  );
}

const Act = ({ icon: Icon, children, press }: { icon: LucideIcon; children: ReactNode; press: () => void }) => (
  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={press} className="tap inline-flex items-center gap-1.5 rounded-[0.7rem] px-3 text-small whitespace-nowrap hover:bg-sunken"><Icon size={17} aria-hidden />{children}</button>
);

/** Where the words end: empty lines after them do not count. */
const end = (doc: Node) => { let n = doc.childCount; while (n > 0 && doc.child(n - 1).type.name === 'paragraph' && doc.child(n - 1).childCount === 0) n -= 1; return n; };
const alike = (a: Node, b: Node) => end(a) === end(b) && Array.from({ length: end(a) }, (_, i) => a.child(i).eq(b.child(i))).every(Boolean);

/** Where a note is written. What is selected can become a card, a question or a search, without leaving the page. */
export default function NoteEditor({ doc, label, focused, small, onChange, onSelection, children }: { doc: NoteTree; label: string; /** Goes on from the end of the words. */ focused?: boolean; /** Beside something else, where it begins with less room. */ small?: boolean; onChange: (written: Written) => void; onSelection: OnSelection; children?: ReactNode }) {
  const say = useWords(noteWords);
  const editor = useEditor({
    extensions: parts(say('write'), (words) => say('done', { words })),
    content: doc,
    textDirection: 'auto',
    immediatelyRender: true,
    autofocus: focused ? 'end' : false,
    editorProps: { attributes: { class: cx('written outline-none', small ? 'min-h-[30dvh]' : 'min-h-[46dvh]'), role: 'textbox', 'aria-multiline': 'true', 'aria-label': label } },
    // The editor puts an empty line under a table or a listing as soon as the note is touched. That is not a change of the writer's.
    onUpdate: ({ editor: e, transaction }) => { if (alike(transaction.before, e.state.doc)) return; const tree = e.getJSON() as NoteTree; onChange({ doc: tree, body: ((tree.content as NoteTree[] | undefined) ?? []).map(wordsIn).join('\n') }); },
  });
  const chosen = () => editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, ' ').trim();
  return (
    <div className="grid grid-cols-1 content-start gap-4">
      <Tools editor={editor} />
      <BubbleMenu editor={editor} shouldShow={({ editor: e, state }) => !state.selection.empty && !e.isActive('codeBlock') && chosen().length > 1} className="pane ink-room z-20 flex rounded-tile p-1">
        {onSelection.onCard ? <Act icon={Layers} press={() => onSelection.onCard!(chosen())}>{say('toCard')}</Act> : null}
        <Act icon={MessageCircleQuestionMark} press={() => onSelection.onAsk(chosen())}>{say('toAsk')}</Act>
        <Act icon={Search} press={() => onSelection.onSearch(chosen())}>{say('toSearch')}</Act>
      </BubbleMenu>
      {children}
      <EditorContent editor={editor} />
    </div>
  );
}
