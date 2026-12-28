import type { KeptNote, NoteTree } from '@/store/shelf';

interface Part { type: string; text?: string; attrs?: Record<string, unknown>; marks?: { type: string; attrs?: Record<string, unknown> }[]; content?: Part[] }
const inside = (part: Part): Part[] => part.content ?? [];

const plain = (text: string) => text.replace(/[\\`*_[\]<]/g, '\\$&').replace(/([=~])(?=\1)/g, '\\$1');
/** At the start of a line some signs begin a heading, a list or a quotation. */
const opening = (line: string) => line.replace(/^(\s*)([#>+-])(?=\s|#|$)/, '$1\\$2').replace(/^(\s*\d+)([.)])(?=\s|$)/, '$1\\$2');
const WRAP: Record<string, [string, string]> = { bold: ['**', '**'], italic: ['*', '*'], strike: ['~~', '~~'], highlight: ['==', '=='], underline: ['<u>', '</u>'] };

function words(part: Part): string {
  if (part.type === 'hardBreak') return '\\\n';
  const text = part.text ?? '';
  const marks = part.marks ?? [];
  if (marks.some((m) => m.type === 'code')) {
    const fence = '`'.repeat(Math.max(0, ...(text.match(/`+/g) ?? []).map((x) => x.length)) + 1);
    return fence.length > 1 ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
  }
  // A mark holds only where it touches the words, so the spaces around them stay outside.
  const [, before = '', core = '', after = ''] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text) ?? [];
  if (!core) return text;
  let out = plain(core);
  for (const m of marks) { const wrap = WRAP[m.type]; if (wrap) out = `${wrap[0]}${out}${wrap[1]}`; }
  const link = marks.find((m) => m.type === 'link')?.attrs?.href;
  if (typeof link === 'string') out = `[${out}](${link.replace(/[()\s]/g, (c) => (c === '(' || c === ')' ? `\\${c}` : encodeURIComponent(c)))})`;
  return before + out + after;
}
const line = (part: Part) => opening(inside(part).map(words).join(''));
/** Everything after the first line stands under it. */
const hang = (text: string, first: string, rest: string) => text.split('\n').map((l, i) => (i === 0 ? first + l : l ? rest + l : '')).join('\n');
const list = (part: Part, sign: (item: Part, i: number) => string) => inside(part).map((item, i) => { const s = sign(item, i); return hang(inside(item).map(block).join('\n'), s, ' '.repeat(s.startsWith('- ') ? 2 : s.length)); }).join('\n');
const cell = (part: Part) => inside(part).map((x) => block(x).replaceAll('\\\n', '<br>').replaceAll('\n', '<br>')).join('<br>').replaceAll('|', '\\|');

let down = 0;
function block(part: Part): string {
  switch (part.type) {
    case 'heading': return `${'#'.repeat(Math.min(6, Number(part.attrs?.level ?? 1) + down))} ${inside(part).map(words).join('')}`;
    case 'bulletList': return list(part, () => '- ');
    case 'taskList': return list(part, (item) => (item.attrs?.checked ? '- [x] ' : '- [ ] '));
    case 'orderedList': return list(part, (_, i) => `${Number(part.attrs?.start ?? 1) + i}. `);
    case 'blockquote': return inside(part).map(block).join('\n\n').split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n');
    case 'codeBlock': {
      const text = inside(part).map((x) => x.text ?? '').join('');
      const fence = '`'.repeat(Math.max(2, ...(text.match(/`+/g) ?? []).map((x) => x.length)) + 1);
      return `${fence}${typeof part.attrs?.language === 'string' ? part.attrs.language : ''}\n${text}\n${fence}`;
    }
    case 'horizontalRule': return '---';
    case 'table': {
      const [head, ...rows] = inside(part).map((row) => `| ${inside(row).map(cell).join(' | ')} |`);
      return [head, `|${' --- |'.repeat(inside(inside(part)[0]!).length)}`, ...rows].join('\n');
    }
    default: return line(part);
  }
}

/** A note as Markdown, which any editor opens. With a name on top, its own headings go one step down. */
export function toMarkdown(doc: NoteTree, title = ''): string {
  down = title.trim() ? 1 : 0;
  const body = inside(doc as unknown as Part).map(block).filter(Boolean).join('\n\n');
  return `${title.trim() ? `# ${plain(title.trim())}\n\n` : ''}${body}\n`;
}

/** The note as ASCEND holds it, whole: for whoever wants to read it with a program. */
export const toJson = (n: KeptNote) => `${JSON.stringify({ app: 'ASCEND', kind: n.kind, title: n.title, subject_id: n.subject_id, lesson_id: n.lesson_id, about: n.about, updated_at: n.updated_at, doc: n.doc }, null, 2)}\n`;

export const fileName = (title: string, ending: 'md' | 'json') => `${title.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'ascend-note'}.${ending}`;

/** Hands a text to the browser as a file. Nothing leaves the device. */
export function saveText(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
