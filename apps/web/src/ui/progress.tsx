import { cx } from './cx';

export type Piece = 'done' | 'now' | 'left' | 'parked';
const paint: Record<Piece, string> = { done: 'bg-primary', now: 'bg-accent', left: 'bg-line-strong/55', parked: 'bg-warning' };

/** One piece for each part of a lesson or question of an exam. However many there are, they share the room there is. The label says the same in words; without one the words are on what holds it. */
export function Pieces({ pieces, label, className }: { pieces: Piece[]; label?: string; className?: string }) {
  return (
    <div {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} className={cx('flex min-w-0 flex-1', className)} style={{ gap: `min(0.25rem, ${50 / Math.max(1, pieces.length)}%)` }}>
      {pieces.map((p, i) => <span key={i} className={cx('h-1 min-w-0 flex-1 rounded-full transition-colors duration-(--motion-calm)', paint[p])} />)}
    </div>
  );
}
