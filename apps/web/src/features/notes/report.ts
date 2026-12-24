import { commaOf } from '@/i18n/core';
import type { NoteTree } from '@/store/shelf';

/** The parts of a technical report, in the order of ASCEND's own lessons on Technical Reports. */
export const PARTS = ['abstract', 'intro', 'method', 'results', 'discussion', 'advice', 'sources'] as const;
export type Part = (typeof PARTS)[number];
interface Said { title: string; ask: string }
export const SAID: Record<'ar' | 'en', Record<Part, Said>> = {
  ar: {
    abstract: { title: 'الملخص', ask: 'الهدف والطريقة وأهم نتيجة وتوصية، في فقرة واحدة. اكتبه في الآخر.' },
    intro: { title: 'المقدمة', ask: 'إيه المشكلة؟ مين هيقرا التقرير؟ وعايز توصل لإيه؟' },
    method: { title: 'الطريقة', ask: 'عملت إيه بالظبط، وبأدوات إيه؟ بحيث حد غيرك يقدر يعيده.' },
    results: { title: 'النتائج', ask: 'إيه اللي اتقاس؟ أرقام وجداول من غير رأيك.' },
    discussion: { title: 'المناقشة', ask: 'النتائج معناها إيه؟ وليه طلعت كده؟ وإيه حدودها؟' },
    advice: { title: 'التوصيات', ask: 'اللي القارئ يعمله بعد ما يقفل التقرير.' },
    sources: { title: 'المراجع', ask: 'كل معلومة أو صورة مش بتاعتك، ومصدرها.' },
  },
  en: {
    abstract: { title: 'Abstract', ask: 'The aim, the method, the main result and one recommendation, in one paragraph. Write it last.' },
    intro: { title: 'Introduction', ask: 'What is the problem? Who will read this? What do you want to reach?' },
    method: { title: 'Method', ask: 'What did you do, and with which tools? Someone else should be able to repeat it.' },
    results: { title: 'Results', ask: 'What was measured? Numbers and tables, without your opinion.' },
    discussion: { title: 'Discussion', ask: 'What do the results mean? Why did they come out this way? Where do they stop being true?' },
    advice: { title: 'Recommendations', ask: 'What the reader should do after closing the report.' },
    sources: { title: 'References', ask: 'Every fact or picture that is not yours, and where it comes from.' },
  },
};

interface Node { type: string; attrs?: Record<string, unknown>; content?: Node[]; text?: string; marks?: { type: string; attrs?: Record<string, unknown> }[] }
const text = (value: string, italic = false): Node => ({ type: 'text', text: value, ...(italic ? { marks: [{ type: 'italic' }] } : {}) });

/** Seven headings, each with the question it answers. The questions are there to be written over. */
export const template = (locale: 'ar' | 'en'): NoteTree => ({
  type: 'doc',
  content: PARTS.flatMap((p) => [
    { type: 'heading', attrs: { level: 2 }, content: [text(SAID[locale][p].title)] },
    { type: 'paragraph', content: [text(SAID[locale][p].ask, true)] },
  ]),
});

const NAMES: Record<Part, RegExp> = {
  abstract: /ملخص|خلاصه|abstract|summary/, intro: /مقدمه|introduction/, method: /طريقه|منهج|خطوات|method/, results: /نتائج|نتيجه|results?|findings/,
  discussion: /مناقشه|تحليل|discussion|analysis/, advice: /توصيات|توصيه|خاتمه|recommendation|conclusion/, sources: /مراجع|مصادر|references?|bibliography/,
};
const plain = (value: string) => value.normalize('NFKC').replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').toLowerCase();
export const wordsIn = (node: Node | NoteTree | undefined): string => (!node ? '' : 'text' in node && typeof node.text === 'string' ? node.text : ((node as Node).content ?? []).map(wordsIn).join((node as Node).type === 'doc' || (node as Node).type.startsWith('table') ? ' ' : ''));
const count = (value: string) => value.split(/\s+/).filter(Boolean).length;

export type CheckId = 'parts' | 'order' | 'unwritten' | 'abstract' | 'short' | 'opinion' | 'tables' | 'sources' | 'long';
export interface Check { id: CheckId; state: 'good' | 'todo' | 'look'; values: Record<string, string | number> }
interface Written { part: Part | null; title: string; nodes: Node[] }

/** The report cut at its headings. */
export function partsOf(tree: NoteTree): Written[] {
  const found: Written[] = [];
  for (const node of ((tree as unknown as Node).content ?? [])) {
    if (node.type === 'heading' && Number(node.attrs?.level ?? 1) <= 2) {
      const title = wordsIn(node).trim();
      const named = plain(title);
      found.push({ part: PARTS.find((p) => NAMES[p].test(named)) ?? null, title, nodes: [] });
    } else found.at(-1)?.nodes.push(node);
  }
  return found;
}

const OPINION = /(?:^|\s)[وف]?(?:اعتقد|اظن|في راي|رايي|جميل|رائع|سيي|i think|i believe|in my opinion|amazing|great|terrible)(?=\s|[.,،!]|$)/;
const REFERS = /جدول|شكل|table|figure/;

/**
 * What a careful reader would point at, from the report alone. It checks the shape of the writing, never whether what
 * it says is true, and it says so where it can only suggest.
 */
export function review(tree: NoteTree, locale: 'ar' | 'en'): Check[] {
  const parts = partsOf(tree);
  const named = parts.filter((p): p is Written & { part: Part } => p.part !== null);
  const said = SAID[locale];
  const missing = PARTS.filter((p) => !named.some((n) => n.part === p));
  const order = named.map((n) => PARTS.indexOf(n.part));
  const asks = new Set([...Object.values(SAID.ar), ...Object.values(SAID.en)].map((x) => plain(x.ask)));
  const own = (p: Written) => p.nodes.filter((n) => !asks.has(plain(wordsIn(n)).trim()));
  const unwritten = named.filter((p) => count(own(p).map(wordsIn).join(' ')) === 0);
  const words = (p: Part) => { const x = named.find((n) => n.part === p); return x ? own(x).map(wordsIn).join(' ').trim() : ''; };
  const list = (names: Part[]) => names.map((p) => said[p].title).join(commaOf(locale));
  const checks: Check[] = [
    { id: 'parts', state: missing.length === 0 ? 'good' : 'todo', values: { list: list(missing) } },
    { id: 'order', state: order.every((v, i) => i === 0 || v > order[i - 1]!) ? 'good' : 'look', values: {} },
    { id: 'unwritten', state: unwritten.length === 0 ? 'good' : 'todo', values: { list: list(unwritten.map((p) => p.part)) } },
  ];
  const abstract = count(words('abstract'));
  if (abstract > 0) checks.push({ id: 'abstract', state: abstract > 250 ? 'todo' : 'good', values: { count: abstract } });
  const thin = named.filter((p) => p.part !== 'sources' && p.part !== 'abstract' && !unwritten.includes(p) && count(own(p).map(wordsIn).join(' ')) < 25);
  if (named.length > unwritten.length) checks.push({ id: 'short', state: thin.length === 0 ? 'good' : 'look', values: { list: list(thin.map((p) => p.part)) } });
  if (words('results')) checks.push({ id: 'opinion', state: OPINION.test(plain(words('results'))) ? 'look' : 'good', values: {} });
  const everything = parts.flatMap((p) => p.nodes);
  const tables = everything.filter((n) => n.type === 'table').length;
  if (tables > 0) checks.push({ id: 'tables', state: REFERS.test(plain(everything.filter((n) => n.type === 'paragraph').map(wordsIn).join(' '))) ? 'good' : 'todo', values: { count: tables } });
  const sources = named.find((p) => p.part === 'sources');
  if (sources) checks.push({ id: 'sources', state: count(words('sources')) >= 4 ? 'good' : 'todo', values: {} });
  const long = everything.filter((n) => n.type === 'paragraph').map((n) => count(wordsIn(n))).filter((n) => n > 150).length;
  if (named.length > unwritten.length) checks.push({ id: 'long', state: long === 0 ? 'good' : 'look', values: { count: long } });
  return checks;
}
