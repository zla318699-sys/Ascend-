import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { useI18n } from '@/i18n';
import { cx } from './cx';

const control =
  'w-full rounded-control border border-field-line bg-field px-3.5 py-2.5 text-body text-ink placeholder:text-subtle min-h-12 aria-invalid:border-error aria-invalid:border-2 disabled:opacity-60';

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

type InputProps = Shell & InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> };
export function TextField({ label, hint, error, optional, className, ...rest }: InputProps) {
  const id = useId();
  return (
    <Frame id={id} {...{ label, hint, error, optional }}>
      <input {...rest} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, { label, hint, error })} className={cx(control, className)} />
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
          {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
        </button>
      </div>
    </Frame>
  );
}

export function TextArea({ label, hint, error, optional, className, ...rest }: Shell & TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const id = useId();
  return (
    <Frame id={id} {...{ label, hint, error, optional }}>
      <textarea rows={4} dir="auto" {...rest} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, { label, hint, error })} className={cx(control, 'resize-y', className)} />
    </Frame>
  );
}

export function SelectField({ label, hint, error, optional, className, children, ...rest }: Shell & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Frame id={id} {...{ label, hint, error, optional }}>
      <select {...rest} id={id} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, { label, hint, error })} className={cx(control, className)}>{children}</select>
    </Frame>
  );
}
