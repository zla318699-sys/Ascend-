import { ChevronLeft, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cx } from './cx';

/** One of several things someone could do now: what it is, and why it is here. All of the row is the link. */
export function Way({ icon: Icon, title, why, urgent, className, ...rest }: LinkProps & { icon: LucideIcon; title: ReactNode; why: ReactNode; urgent?: boolean }) {
  return (
    <Link {...rest} className={cx('group flex min-h-16 items-center gap-3.5 rounded-control px-3 py-2.5 no-underline transition-colors duration-(--motion-quick) hover:bg-sunken', className as string)}>
      <span aria-hidden className={cx('grid size-10 shrink-0 place-items-center rounded-control tiny:hidden', urgent ? 'bg-accent text-on-accent' : 'bg-primary-soft text-on-primary-soft')}><Icon size={20} strokeWidth={1.9} /></span>
      <span className="min-w-0 flex-1"><strong className="block font-semibold">{title}</strong><span className="block text-small text-muted">{why}</span></span>
      <ChevronLeft size={18} aria-hidden className="shrink-0 text-icon-muted transition-transform tiny:hidden duration-(--motion-quick) group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5" />
    </Link>
  );
}
