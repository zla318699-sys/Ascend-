/**
 * One spelling for comparison, by the same rules as the server (apps/api/ascend/core/arabic.py), so that a word finds
 * the same things with and without a connection.
 */
const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const LETTERS: Record<string, string> = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ة: 'ه', ؤ: 'و', ئ: 'ي', ک: 'ك', ی: 'ي', گ: 'ك' };
const LETTER = /[أإآٱىةؤئکیگ]/g;
const DIGIT = /[\u0660-\u0669\u06f0-\u06f9]/g;

export const normalise = (text: string): string =>
  text.normalize('NFKC').replace(MARKS, '').replace(LETTER, (c) => LETTERS[c]!).replace(DIGIT, (c) => String(c.charCodeAt(0) & 15)).toLowerCase();

const WORD = /[a-z]+[a-z0-9]*(?:[._/+#-][a-z0-9]+)*|\d+(?:[.,:/]\d+)*[a-z]*|[\u0621-\u064a]+/g;
export const wordsOf = (text: string): string[] => normalise(text).match(WORD) ?? [];

const BEFORE = ['وبال', 'فبال', 'وكال', 'ولل', 'وال', 'بال', 'كال', 'فال', 'لل', 'ال'];
const AFTER = ['اتها', 'اتهم', 'ياتها', 'تهما', 'ات', 'ان', 'ون', 'ين', 'ها', 'هم', 'نا', 'كم', 'يه', 'ته', 'ه', 'ي'];
/** The part of an Arabic word that its forms share: السويتشات, سويتش and بالسويتش meet at one. English plurals lose their s. */
export function stem(word: string): string {
  if (/^[a-z]/.test(word)) return word.length > 4 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word;
  const before = BEFORE.find((p) => word.startsWith(p) && word.length - p.length >= 3);
  const bare = before ? word.slice(before.length) : word;
  const after = AFTER.find((x) => bare.endsWith(x) && bare.length - x.length >= 3);
  return after ? bare.slice(0, -after.length) : bare;
}

const bare = (word: string) => (/^ال[\u0621-\u064a]{2}/.test(word) ? word.slice(2) : word);
/** Whether some texts have every word that was typed, by any form of it and from its beginning. Nothing typed fits everything. */
export function fits(query: string): (...texts: string[]) => boolean {
  const asked = wordsOf(query).map((w) => [w, stem(w), bare(w)]);
  return (...texts) => { const there = texts.flatMap(wordsOf).flatMap((w) => [w, stem(w), bare(w)]); return asked.every((forms) => there.some((x) => forms.some((f) => x.startsWith(f)))); };
}
