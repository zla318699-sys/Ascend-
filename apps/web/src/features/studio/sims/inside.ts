/** One set of numbers for the drawing and for the 3D object, so both always show the same computer. */
export type PartId = 'power' | 'board' | 'cpu' | 'ram' | 'disk' | 'gpu';
export interface Part {
  id: PartId;
  /** Seen from above, in tenths of the board. x and z are the middle, w and d the size, h how tall it stands. */
  x: number; z: number; w: number; d: number; h: number;
  name: [ar: string, en: string];
  job: [ar: string, en: string];
  /** What you notice when it fails. */
  sign: [ar: string, en: string];
}

export const PARTS: Part[] = [
  { id: 'power', x: 5.5, z: 1.7, w: 2.4, d: 3, h: 1.5, name: ['مزوّد الطاقة', 'Power supply'], job: ['بيحوّل كهربا الحيطة للجهد اللي القطع محتاجاه.', 'turns mains power into what the parts need.'], sign: ['الجهاز ميت خالص: لا نور ولا مروحة.', 'Nothing happens at all: no light, no fan.'] },
  { id: 'board', x: 0, z: 0, w: 8, d: 7, h: 0.18, name: ['اللوحة الأم', 'Motherboard'], job: ['بتوصّل كل القطع ببعض.', 'connects all the parts.'], sign: ['قطع سليمة ومش بتتعرف، أو منافذ بطّلت.', 'Healthy parts are not seen, or ports have stopped.'] },
  { id: 'cpu', x: -0.9, z: -1.7, w: 2, d: 2, h: 1.2, name: ['المعالج والمروحة', 'Processor and fan'], job: ['المعالج بينفّذ التعليمات، والمروحة بتبرّده.', 'the processor runs the instructions, and the fan cools it.'], sign: ['الجهاز بيسخن ويفصل فجأة.', 'The computer gets hot and switches off suddenly.'] },
  { id: 'ram', x: 1.9, z: -1.7, w: 0.9, d: 3, h: 0.95, name: ['الرامات', 'Memory (RAM)'], job: ['فيها الشغل المفتوح دلوقتي، وبتفضى مع القفل.', 'holds the work that is open now, and empties when you switch off.'], sign: ['الجهاز بيصفّر ومفيش صورة.', 'The computer beeps and shows no picture.'] },
  { id: 'disk', x: -1, z: 0.35, w: 2.2, d: 0.6, h: 0.22, name: ['القرص', 'Disk'], job: ['بيحفظ ويندوز وملفاتك حتى بعد القفل.', 'keeps Windows and your files after you switch off.'], sign: ['الجهاز بيفتح، ويقول مش لاقي نظام تشغيل.', 'The computer starts and says it finds no operating system.'] },
  { id: 'gpu', x: -0.6, z: 2, w: 5.6, d: 1.1, h: 1.1, name: ['كارت الشاشة', 'Graphics card'], job: ['بيرسم الصورة ويبعتها للشاشة.', 'draws the picture and sends it to the screen.'], sign: ['خطوط ومربعات غريبة على الشاشة.', 'Strange lines and blocks on the screen.'] },
];

/** The order of the questions: never the order of the parts, so the place in the list gives nothing away. */
export const ASKED: PartId[] = ['ram', 'power', 'disk', 'gpu', 'cpu', 'board'];
export const partOf = (id: PartId): Part => PARTS.find((p) => p.id === id)!;

/** Where a part stands in the drawing. The board lies under the others, so it is drawn first. */
export const VIEW = { x: -4.4, z: -3.9, w: 11.6, d: 7.8 };
export const flatRect = (p: Part) => ({ x: p.x - p.w / 2, y: p.z - p.d / 2, width: p.w, height: p.d });
