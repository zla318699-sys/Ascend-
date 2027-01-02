/**
 * The objects of ASCEND: photographs of models written in art/. Each stands in the colours of all six rooms, at two
 * widths, on the same line, with its own shadow. `things.test.ts` checks that every file is there.
 */
export const THINGS = [
  'seed', 'book', 'cabinet', 'cards', 'hourglass', 'sundial', 'lens', 'rings', 'bench', 'swatches', 'key', 'chest',
  'switch', 'processor', 'computer', 'events', 'system', 'database', 'report', 'notebook', 'palace',
] as const;
export type ThingName = (typeof THINGS)[number];

/** The object that stands for a subject. The learner's own subjects are known by their names, or get the notebook. */
const known: [RegExp, ThingName][] = [
  [/متحكم|microcontroller|معامل تطبيقية/i, 'processor'],
  [/مكتبية|office|power ?point|باور ?بوينت/i, 'report'],
  [/switch|network|cisco|سويتش|سويتشات|شبك/i, 'switch'],
  [/process|cpu|architecture|معالج|بروسيسور/i, 'processor'],
  [/visual ?basic|\bvb\b|program|coding|برمج|فيجوال/i, 'events'],
  [/windows|operating|\bos\b|ويندوز|تشغيل/i, 'system'],
  [/data ?base|\bsql\b|قواعد|بيانات/i, 'database'],
  [/report|writing|تقرير|تقارير|كتابة/i, 'report'],
  [/computer|hardware|pc\b|صيانة|حاسب|كمبيوتر/i, 'computer'],
];
export const thingFor = (title: string): ThingName => known.find(([words]) => words.test(title))?.[1] ?? 'notebook';
