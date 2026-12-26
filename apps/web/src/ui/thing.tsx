import type { CSSProperties } from 'react';
import { useTheme } from '@/ade/theme';
import { cx } from './cx';
import { media } from './media';
import type { ThingName } from './things';

interface ThingProps { name: ThingName; /** CSS width that it is shown at, for the browser's choice of file. */ sizes?: string; /** Seen at once, so asked for at once. */ first?: boolean; className?: string; style?: CSSProperties }

/** One object, in the colours of the room it stands in. It says nothing that the text beside it does not say. */
export function Thing({ name, sizes = '12rem', first, className, style }: ThingProps) {
  const theme = useTheme();
  const base = `/objects/${theme.assetRoom ?? theme.id}/${name}`;
  const wide = name === 'palace' ? 1080 : 720;
  return (
    <img alt="" src={media(`${base}-s.avif`)} srcSet={`${media(`${base}-s.avif`)} ${wide / 2}w, ${media(`${base}.avif`)} ${wide}w`} sizes={sizes} width={wide} height={name === 'palace' ? 900 : 720}
      loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} decoding={first ? 'sync' : 'async'} draggable={false} className={cx('block h-auto select-none', className)} style={style} />
  );
}
