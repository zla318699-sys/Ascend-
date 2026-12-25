import type { HTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cx } from './cx';

/** What a tile is made of. Colour is for the one that matters, not for decoration. */
export type TileTone = 'plain' | 'primary' | 'accent' | 'secondary' | 'velvet';
interface Made { tone?: TileTone; look?: 'paper' | 'well' | 'pane'; petal?: boolean }

const made = ({ tone = 'plain', look = 'paper', petal }: Made) => ({
  'data-tone': tone === 'plain' ? undefined : tone,
  'data-look': look === 'paper' ? undefined : look,
  'data-petal': petal ? '' : undefined,
});
const ink = (tone: TileTone = 'plain') => (tone === 'plain' ? 'ink-room' : tone === 'velvet' ? 'ink-velvet' : 'ink-tone');

export function Tile({ tone, look, petal, className, children, ...rest }: Made & HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return <section {...rest} {...made({ tone, look, petal })} className={cx('tile min-w-0', ink(tone), className)}>{children}</section>;
}

/** A tile that leads somewhere. All of it is the link. */
export function LinkTile({ tone, look, petal, className, children, ...rest }: Made & LinkProps) {
  return <Link {...rest} {...made({ tone, look, petal })} className={cx('tile tile-press block min-w-0 no-underline', ink(tone), className as string)}>{children}</Link>;
}

/** The name of a tile, small and quiet, and what can be done about it. */
export const TileHead = ({ title, action, level = 2 }: { title: ReactNode; action?: ReactNode; level?: 2 | 3 }) => {
  const Heading = `h${level}` as 'h2';
  return <header className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1"><Heading className="text-lead font-semibold">{title}</Heading>{action}</header>;
};
