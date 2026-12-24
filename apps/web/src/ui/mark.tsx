import { cx } from './cx';

/** The mark of ASCEND: the first two leaves. The same pair stands on every object. */
export const Mark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 48 40" aria-hidden className={cx('block', className)}>
    <path d="M23 38C22 24 14 13 3 9C4 24 11 33 23 38Z" fill="var(--plant-leaf-deep)" />
    <path d="M24 38C23 20 31 7 45 2C47 20 40 32 24 38Z" fill="var(--plant-leaf)" />
    <path d="M22 35C19 26 13 17 7 13M25 35C28 23 34 13 41 7" fill="none" stroke="var(--window)" strokeOpacity={0.55} strokeWidth={1.4} strokeLinecap="round" />
  </svg>
);
