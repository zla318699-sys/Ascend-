import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { useLook } from '@/ade/theme';
import { ar } from './ar';
import { makeFormatter, translate, type Formatter, type Keys, type Locale, type Tree, type Values } from './core';

export type Key = Keys<typeof ar>;
export interface I18n extends Formatter {
  t: (key: Key, values?: Values) => string;
  /** For codes that come from the server. Falls back instead of showing a raw code. */
  tx: (prefix: string, code: string | null | undefined, fallback?: string) => string;
}

const Context = createContext<I18n | null>(null);

const trees: Partial<Record<Locale, Tree>> = { ar: ar as unknown as Tree };
/** English is a separate file, so an Arabic visit does not download it. */
export async function loadLocale(locale: Locale): Promise<void> {
  if (!trees[locale]) trees[locale] = (await import('./en')).en as unknown as Tree;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const { locale: wanted, digits } = useLook();
  const [, arrived] = useReducer((n: number) => n + 1, 0);
  const locale = trees[wanted] ? wanted : 'ar';
  useEffect(() => { if (!trees[wanted]) void loadLocale(wanted).then(arrived, () => undefined); }, [wanted]);
  const value = useMemo<I18n>(() => {
    const format = makeFormatter(locale, digits);
    const tree = trees[locale]!;
    return {
      ...format,
      t: (key, values) => translate(tree, key, values, format),
      tx: (prefix, code, fallback = '') => {
        const key = `${prefix}.${code ?? ''}`;
        const text = translate(tree, key, undefined, format);
        return text === key ? fallback : text;
      },
    };
  }, [locale, digits]);
  return <Context value={value}>{children}</Context>;
}

export function useI18n(): I18n {
  const value = useContext(Context);
  if (!value) throw new Error('useI18n needs I18nProvider');
  return value;
}
