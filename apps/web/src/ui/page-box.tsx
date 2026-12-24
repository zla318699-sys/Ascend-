import type { ReactNode } from 'react';
import { cx } from './cx';

/** Pages follow the width of this box, so the same page can also stand in a frame of another size. */
export const PageBox = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cx('@container/page', className)}>{children}</div>;
