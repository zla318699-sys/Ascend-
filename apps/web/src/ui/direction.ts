/**
 * Which way a text runs. `dir="auto"` looks at the first letter alone, so an Arabic sentence that opens with an English
 * term ("Root Bridge هو...") would run left to right and leave its full stop on the wrong side. An Arabic sentence is
 * one where Arabic letters are a fair share of all letters.
 */
export function dirOf(text: string | null | undefined): 'rtl' | 'ltr' {
  const arabic = text?.match(/[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/g)?.length ?? 0;
  const latin = text?.match(/[A-Za-z\u00c0-\u024f]/g)?.length ?? 0;
  if (arabic + latin === 0) return document.documentElement.dir === 'ltr' ? 'ltr' : 'rtl';
  return arabic / (arabic + latin) >= 0.25 ? 'rtl' : 'ltr';
}

/** The same for a field, while somebody writes in it. An empty one has no letters: it follows the page, and the caret starts on the right side. */
export const dirWritten = (value: unknown) => (typeof value === 'string' && value !== '' ? dirOf(value) : undefined);
