import { useState } from 'react';
import type { Key } from '@/i18n';

type Checks<T> = Partial<Record<keyof T, (value: string) => Key | null>>;

/** Enough form state for short forms: values, blur-first errors, focus on the first problem. */
export function useForm<T extends Record<string, string>>(initial: T, checks: Checks<T>) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const errorOf = (name: keyof T) => checks[name]?.(values[name] ?? '') ?? null;
  return {
    values,
    set: (name: keyof T, value: string) => setValues((v) => ({ ...v, [name]: value })),
    error: (name: keyof T) => (touched[name] ? errorOf(name) : null),
    bind: (name: keyof T & string) => ({
      name, value: values[name] ?? '',
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
      onBlur: () => { if (values[name]) setTouched((s) => ({ ...s, [name]: true })); },
    }),
    /** Returns false and moves focus when something is missing. */
    ready: (form: HTMLFormElement) => {
      const names = Object.keys(checks) as (keyof T & string)[];
      setTouched(Object.fromEntries(names.map((n) => [n, true])) as Partial<Record<keyof T, boolean>>);
      const bad = names.find((n) => errorOf(n));
      if (bad) (form.elements.namedItem(bad) as HTMLElement | null)?.focus();
      return !bad;
    },
  };
}
