import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Link, type LinkProps } from 'react-router';
import { useI18n } from '@/i18n';
import { cx } from './cx';

type Look = 'primary' | 'quiet' | 'feature' | 'danger' | 'plain';
const base =
  'tap inline-flex items-center justify-center gap-2 rounded-control font-semibold leading-snug no-underline select-none disabled:opacity-45 disabled:cursor-not-allowed aria-busy:cursor-progress';
// What a button is made of comes from the style: a rim of light, a shadow, how far it gives when pressed.
const looks: Record<Look, string> = {
  primary: 'control bg-primary text-on-primary hover:not-disabled:bg-primary-hover active:not-disabled:bg-primary-active',
  quiet: 'clay text-ink hover:not-disabled:brightness-[1.02]',
  feature: 'control bg-feature-action text-on-feature-action hover:not-disabled:brightness-105 focus-visible:outline-(--on-feature)',
  danger: 'control bg-error text-on-error hover:not-disabled:brightness-95',
  plain: 'plain text-primary-text transition-colors duration-(--motion-quick) hover:not-disabled:bg-primary-soft',
};
const sizes = { normal: 'px-5 py-2.5 text-body tiny:px-3', large: 'px-8 py-3.5 text-lead tiny:px-4' } as const;
const shape = (look: Look, size: keyof typeof sizes) => cx(base, looks[look], look === 'plain' ? 'px-3 py-2.5 text-body' : sizes[size]);

interface Extra { look?: Look; icon?: ReactNode; wide?: boolean; size?: keyof typeof sizes }
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, Extra { busy?: boolean; ref?: Ref<HTMLButtonElement> }

export function Button({ look = 'primary', size = 'normal', icon, wide, busy, className, children, type = 'button', disabled, ...rest }: ButtonProps) {
  const { t } = useI18n();
  return (
    <button {...rest} type={type} disabled={disabled} aria-busy={busy || undefined} onClick={busy ? undefined : rest.onClick}
      className={cx(shape(look, size), wide && 'w-full', className)}>
      {icon}
      <span className={busy ? 'sheen' : undefined}>{children}</span>
      {busy ? <span className="sr-only" role="status">{t('common.loading')}</span> : null}
    </button>
  );
}

export function LinkButton({ look = 'primary', size = 'normal', icon, wide, className, children, ...rest }: LinkProps & Extra) {
  return <Link {...rest} className={cx(shape(look, size), wide && 'w-full', className as string)}>{icon}{children}</Link>;
}

/** One sign turns into another in the same place, so a press is seen where it was made. */
export const SignSwap = ({ on, children: [off, to] }: { on: boolean; children: [ReactNode, ReactNode] }) => <span aria-hidden className="sign-swap" data-on={on || undefined}><span>{off}</span><span>{to}</span></span>;

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button type="button" {...rest} aria-label={label} title={label}
      className={cx('tap grid place-items-center rounded-control text-icon transition-colors duration-(--motion-quick) hover:bg-sunken disabled:opacity-40', className)}>
      {children}
    </button>
  );
}
