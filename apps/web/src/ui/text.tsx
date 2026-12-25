import type { ReactNode } from 'react';
import { cx } from './cx';
import { dirOf } from './direction';

type Block = { list: false; text: string } | { list: true; items: string[] };

/** Plain text from the server: paragraphs, and lines that start with "- " as a list. No markup is ever interpreted. */
export function blocksOf(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const last = blocks.at(-1);
    if (line.startsWith('- ')) {
      if (last?.list) last.items.push(line.slice(2));
      else blocks.push({ list: true, items: [line.slice(2)] });
    } else blocks.push({ list: false, text: line });
  }
  return blocks;
}

/** Words to be read through, not looked at: a lesson, an answer, the back of a card. They are set like a page of a book. */
export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cx('reading measure grid gap-3', className)}>
      {blocksOf(text).map((b, i) => (b.list ? (
        <ul key={i} className="grid gap-2">
          {b.items.map((item, n) => <li key={n} dir={dirOf(item)} className="relative ps-5 before:absolute before:start-0 before:top-[0.85em] before:size-1.5 before:-translate-y-1/2 before:rounded-full before:bg-icon-accent">{item}</li>)}
        </ul>
      ) : <p key={i} dir={dirOf(b.text)}>{b.text}</p>))}
    </div>
  );
}

export const Section = ({ title, hint, action, children, className }: { title: ReactNode; hint?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cx('grid grid-cols-1 content-start gap-4', className)}>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-heading">{title}</h2>{hint ? <p className="measure text-small text-muted">{hint}</p> : null}</div>
      {action}
    </header>
    {children}
  </section>
);
