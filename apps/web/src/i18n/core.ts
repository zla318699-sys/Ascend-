/** Small typed translator. Arabic is the source; English must have the same shape. */
export type Locale = 'ar' | 'en';
export type Digits = 'arab' | 'latn';
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Leaf = string | Plural;
export interface Tree { [key: string]: Leaf | Tree }
export type Values = Record<string, string | number | undefined | null>;

/** Same keys, any text. */
export type Shape<T> = { [K in keyof T]: T[K] extends string ? string : T[K] extends Plural ? Plural : Shape<T[K]> };
type Join<P extends string, K extends string> = P extends '' ? K : `${P}.${K}`;
export type Keys<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string | Plural ? Join<P, K> : Keys<T[K], Join<P, K>>;
}[keyof T & string];

const isPlural = (node: Leaf | Tree): node is Plural => typeof node === 'object' && 'other' in node && typeof node.other === 'string';

export interface Formatter {
  locale: Locale;
  dir: 'rtl' | 'ltr';
  tag: string;
  /** What stands between two values in a row. */
  comma: string;
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  percent: (ratio: number) => string;
  date: (value: string | Date, options?: Intl.DateTimeFormatOptions) => string;
  time: (minuteOfDay: number) => string;
  minutes: (total: number) => string;
  clock: (seconds: number) => string;
  relativeDay: (value: string | Date, from?: Date) => string;
}

export const commaOf = (locale: Locale) => (locale === 'ar' ? '، ' : ', ');
export const tagFor = (locale: Locale, digits: Digits) => (locale === 'en' ? 'en-GB' : `ar-EG-u-nu-${digits}`);

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Making a formatter costs a hundred times what using it does, and a page formats hundreds of values: each kind is made once. */
function once<O extends object, F>(make: (options?: O) => F): (options?: O) => F {
  const made = new Map<string, F>();
  return (options) => {
    const kind = options ? JSON.stringify(options) : '';
    let one = made.get(kind);
    if (!one) made.set(kind, (one = make(options)));
    return one;
  };
}
const plural = once((of?: { locale: Locale }) => new Intl.PluralRules(of!.locale));

export function makeFormatter(locale: Locale, digits: Digits): Formatter {
  const tag = tagFor(locale, digits);
  const numbers = once((options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(tag, options));
  const dates = once((options?: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(tag, options));
  const days = once((options?: Intl.RelativeTimeFormatOptions) => new Intl.RelativeTimeFormat(tag, options));
  const number = (value: number, options?: Intl.NumberFormatOptions) => numbers(options).format(value);
  // The browser writes the formal words. The app speaks as its reader does.
  const spoken = (text: string) => (locale === 'ar' ? text.replace('ساعتان', 'ساعتين').replace('دقيقتان', 'دقيقتين').replace('دقائق', 'دقايق') : text);
  const unit = (value: number, name: 'hour' | 'minute') => spoken(number(value, { style: 'unit', unit: name, unitDisplay: 'long' }));
  return {
    locale, dir: locale === 'ar' ? 'rtl' : 'ltr', tag, comma: commaOf(locale), number,
    percent: (ratio) => number(ratio, { style: 'percent', maximumFractionDigits: 0 }),
    date: (value, options) => dates(options ?? { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(value)),
    time: (minute) => dates({ hour: 'numeric', minute: '2-digit' }).format(new Date(2026, 0, 1, Math.floor(minute / 60), minute % 60)),
    minutes: (total) => {
      const hours = Math.floor(total / 60);
      const rest = Math.round(total % 60);
      if (hours === 0) return unit(rest, 'minute');
      return rest === 0 ? unit(hours, 'hour') : `${unit(hours, 'hour')}${locale === 'ar' ? ' و' : ' '}${unit(rest, 'minute')}`;
    },
    clock: (seconds) => {
      const two = (n: number) => number(n, { minimumIntegerDigits: 2, useGrouping: false });
      const s = Math.max(0, Math.floor(seconds));
      const h = Math.floor(s / 3600);
      return `${h > 0 ? `${two(h)}:` : ''}${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
    },
    relativeDay: (value, from = new Date()) => {
      const away = Math.round((startOfDay(new Date(value)) - startOfDay(from)) / 86_400_000);
      return days({ numeric: 'auto' }).format(away, 'day');
    },
  };
}

export function translate(tree: Tree, key: string, values: Values | undefined, format: Formatter): string {
  let node: Leaf | Tree | undefined = tree;
  for (const part of key.split('.')) node = typeof node === 'object' ? (node as Tree)[part] : undefined;
  if (node === undefined) return key;
  let text: string;
  if (typeof node === 'string') text = node;
  else if (isPlural(node)) {
    const count = Number(values?.count ?? 0);
    const rule = plural({ locale: format.locale }).select(count);
    text = (count === 0 && node.zero) || node[rule] || node.other;
  } else return key;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values?.[name];
    if (value === undefined || value === null) return whole;
    return typeof value === 'number' ? format.number(value) : value;
  });
}
