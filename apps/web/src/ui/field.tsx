import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { useI18n } from '@/i18n';
import { SignSwap } from './button';
import { cx } from './cx';

const control =
  'field w-full rounded-control px-4 py-2.5 text-body text-ink placeholder:text-subtle min-h-12 aria-invalid:border-error aria-invalid:border-2 disabled:opacity-60';

interface Shell { label: string; hint?: ReactNode; error?: string | null; optional?: boolean }

function Frame({ id, label, hint, error, optional, children }: Shell & { id: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-small font-semibold text-ink">
        {label}{optional ? <span className="font-normal text-muted"> ({t('common.optional')})</span> : null}
      </label>
      {children}
      {error ? <p id={`${id}-error`} className="text-small text-error-text">{error}</p> : hint ? <p id={`${id}-hint`} className="text-small text-muted">{hint}</p> : null}
    </div>
  );
}
const describedBy = (id: string, { error, hint }: Shell) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

/** `dir="auto"` reads the first letter. An empty field has none, so it follows the page and the caret starts on the right side. */
const flow = (dir: string | undefined, value: unknown) => (dir === 'auto' && !value ? undefined : dir);

type InputProps = Shell & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> };
export function TextField({ label, hint, error, optional, className, ...rest }: InputProps) {
  const id = useId();
  return (
    <Frame id={id} {...{ label, hint, error, optional }}>
      <input {...rest} dir={flow(rest.dir, rest.value)} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, { label, hint, error })} className={cx(control, className)} />
    </Frame>
  );
}

export function PasswordField({ label, hint, error, optional, ...rest }: InputProps) {
  const id = useId();
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const text = t(visible ? 'common.hidePassword' : 'common.showPassword');
  return (
    <Frame id={id} {...{ label, hint, error, optional }}>
      <div className="relative" dir="ltr">
        <input {...rest} id={id} type={visible ? 'text' : 'password'} aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, { label, hint, error })} className={cx(control, 'pe-13 text-start')} />
        <button type="button" onClick={() => setVisible((v) => !v)} aria-label={text} title={text} aria-pressed={visible}
          className="tap absolute inset-y-0.5 end-0.5 grid place-items-center rounded-control text-icon-muted hover:text-icon">
          <SignSwap on={visible}><Eye size={20} /><EyeOff size={20} /></SignSwap>
        </button>
      </div>
    </Frame>
  );
}

export function TextArea({ label, hint, error, optional, className, ...rest }: Shell & TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const id = useId();
  return (
    <Frame id={id} {...{ label, hint, error, optional }}>
      <textarea rows={4} {...rest} dir={flow(rest.dir ?? 'auto', rest.value)} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, { label, hint, error })} className={cx(control, 'resize-y', className)} />
    </Frame>
  );
}

export function SelectField({ label, hint, error, optional, className, children, ...rest }: Shell & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Frame id={id} {...{ label, hint, error, optional }}>
      <span className="relative block">
        <select {...rest} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, { label, hint, error })} className={cx(control, 'appearance-none pe-11', className)}>{children}</select>
        <ChevronDown size={20} aria-hidden className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-icon-muted" />
      </span>
    </Frame>
  );
}

/** A select inside a row. The row names it, so the label is only for assistive technology. */
export function InlineSelect({ label, className, children, ...rest }: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative inline-block min-w-0 max-w-full">
      <select {...rest} aria-label={label} className={cx('field min-h-11 max-w-full appearance-none rounded-control ps-3 pe-9 text-small disabled:opacity-60', className)}>{children}</select>
      <ChevronDown size={16} aria-hidden className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-icon-muted" />
    </span>
  );
}
