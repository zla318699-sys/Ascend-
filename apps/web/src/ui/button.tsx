import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Link, type LinkProps } from 'react-router';
import { useI18n } from '@/i18n';
import { cx } from './cx';

type Look = 'primary' | 'quiet' | 'feature' | 'danger' | 'plain';
const base =
  'tap inline-flex items-center justify-center gap-2 rounded-control px-5 py-2.5 text-body font-semibold leading-snug no-underline select-none transition-colors duration-(--motion-quick) disabled:opacity-45 disabled:cursor-not-allowed aria-busy:cursor-progress';
const looks: Record<Look, string> = {
  primary: 'bg-primary text-on-primary enabled:hover:bg-primary-hover active:bg-primary-active',
  quiet: 'bg-surface text-ink border border-line-strong hover:bg-sunken',
  feature: 'bg-feature-action text-on-feature-action hover:brightness-105 focus-visible:outline-(--on-feature)',
  danger: 'bg-error text-on-error hover:brightness-95',
  plain: 'text-primary-text px-3 hover:bg-primary-soft',
};

interface Extra { look?: Look; icon?: ReactNode; wide?: boolean }
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Extra { busy?: boolean; ref?: Ref<HTMLButtonElement> }

export function Button({ look = 'primary', icon, wide, busy, className, children, type = 'button', disabled, ...rest }: ButtonProps) {
  const { t } = useI18n();
  return (
    <button {...rest} type={type} disabled={disabled} aria-busy={busy || undefined} onClick={busy ? undefined : rest.onClick}
      className={cx(base, looks[look], wide && 'w-full', className)}>
      {icon}
      <span className={busy ? 'breathe' : undefined}>{children}</span>
      {busy ? <span className="sr-only" role="status">{t('common.loading')}</span> : null}
    </button>
  );
}

export function LinkButton({ look = 'primary', icon, wide, className, children, ...rest }: LinkProps & Extra) {
  return <Link {...rest} className={cx(base, looks[look], wide && 'w-full', className as string)}>{icon}{children}</Link>;
}

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button type="button" {...rest} aria-label={label} title={label}
      className={cx('tap grid place-items-center rounded-control text-icon transition-colors duration-(--motion-quick) hover:bg-sunken disabled:opacity-40', className)}>
      {children}
    </button>
  );
}
