/** Putting a computer together, and finding out why one does not work. */
export const PIECES = ['cpu', 'cooler', 'ram', 'board', 'psu', 'storage', 'gpu', 'cables'] as const;
export type Piece = (typeof PIECES)[number];
/** What must be there before a piece can go in. */
export const NEEDS: Record<Piece, Piece[]> = { cpu: [], cooler: ['cpu'], ram: [], board: ['cpu'], psu: [], storage: [], gpu: ['board'], cables: ['board', 'psu', 'storage'] };
export const missing = (done: Piece[], next: Piece): Piece[] => NEEDS[next].filter((n) => !done.includes(n));

export type Boot = 'dead' | 'spin' | 'beep' | 'hot' | 'blank' | 'nodisk' | 'good';
/** What happens when the button is pressed now. The first thing that stops a real computer is the one that shows. */
export function boot(done: Piece[]): Boot {
  const has = (p: Piece) => done.includes(p);
  if (!has('psu') || !has('board') || !has('cables')) return 'dead';
  if (!has('cpu')) return 'spin';
  if (!has('ram')) return 'beep';
  if (!has('cooler')) return 'hot';
  if (!has('gpu')) return 'blank';
  return has('storage') ? 'good' : 'nodisk';
}

export type Clue = 'far' | 'near' | 'found';
export interface Look { id: string; ar: string; en: string; finds: { ar: string; en: string }; clue: Clue; /** 1 is quick and safe, 3 means parts come out. */ cost: 1 | 2 | 3 }
export interface Trouble { id: string; sign: { ar: string; en: string }; cause: string; causes: { id: string; ar: string; en: string }[]; looks: Look[]; lesson: { ar: string; en: string } }
export const TROUBLES: Trouble[] = [
  {
    id: 'dead', sign: { ar: 'بتدوس الزرار ومفيش أي حاجة: لا نور ولا صوت ولا مروحة.', en: 'You press the button and nothing happens: no light, no sound, no fan.' }, cause: 'psu',
    causes: [{ id: 'psu', ar: 'مزوّد الطاقة PSU', en: 'The power supply' }, { id: 'ram', ar: 'الرامات RAM', en: 'The memory' }, { id: 'gpu', ar: 'كارت الشاشة GPU', en: 'The graphics card' }],
    looks: [
      { id: 'socket', ar: 'جرّب جهاز تاني في نفس الفيشة', en: 'Try another device in the same socket', finds: { ar: 'الجهاز التاني اشتغل، فالكهربا واصلة.', en: 'It works, so there is power at the wall.' }, clue: 'far', cost: 1 },
      { id: 'switch', ar: 'اتأكد من زرار المزوّد والكابل ورا', en: 'Check the switch and cable at the back', finds: { ar: 'الزرار على I والكابل راكب كويس.', en: 'The switch is on I and the cable is firm.' }, clue: 'far', cost: 1 },
      { id: 'test', ar: 'جرّب مزوّد طاقة سليم مكانه', en: 'Try a power supply that works', finds: { ar: 'الجهاز اشتغل على طول بالمزوّد التاني.', en: 'The computer starts at once with the other one.' }, clue: 'found', cost: 2 },
      { id: 'reseat', ar: 'شيل الرامات وركّبها تاني', en: 'Take the memory out and put it back', finds: { ar: 'مفيش فرق. رام بايظة كانت هتخلّي المراوح تلف على الأقل.', en: 'No difference. With bad memory the fans would at least turn.' }, clue: 'far', cost: 3 },
    ], lesson: { ar: 'مفيش كهربا خالص يعني ابدأ من الفيشة، وامشي مع مسار الكهربا لحد البورد. الأسهل والأرخص الأول.', en: 'No sign of power means: start at the socket and follow the power to the board. The easy and cheap checks come first.' },
  },
  {
    id: 'beep', sign: { ar: 'المراوح بتلف، الشاشة سودا، وفيه صفارات متكررة.', en: 'The fans turn, the screen is black, and it beeps again and again.' }, cause: 'ram',
    causes: [{ id: 'psu', ar: 'مزوّد الطاقة PSU', en: 'The power supply' }, { id: 'ram', ar: 'الرامات RAM', en: 'The memory' }, { id: 'disk', ar: 'وحدة التخزين', en: 'The storage drive' }],
    looks: [
      { id: 'code', ar: 'عدّ الصفارات وقارنها بكتيّب البورد', en: 'Count the beeps and look them up in the board’s manual', finds: { ar: 'النمط ده في الكتيّب معناه: مشكلة ذاكرة.', en: 'In the manual, this pattern means a memory problem.' }, clue: 'near', cost: 1 },
      { id: 'screen', ar: 'جرّب شاشة وكابل تانيين', en: 'Try another screen and cable', finds: { ar: 'سودا برضه. المشكلة قبل ما الصورة تطلع أصلًا.', en: 'Still black. The trouble comes before any picture is made.' }, clue: 'far', cost: 1 },
      { id: 'reseat', ar: 'ركّب شريحة رام واحدة في منفذ تاني', en: 'Put one memory stick in another slot', finds: { ar: 'اشتغل بالشريحة الأولى، وصفّر بالتانية.', en: 'It starts with the first stick and beeps with the second.' }, clue: 'found', cost: 2 },
      { id: 'disk', ar: 'افصل وحدة التخزين', en: 'Unplug the storage drive', finds: { ar: 'لسه بيصفّر. غياب القرص بيدي رسالة على الشاشة، مش صفارات.', en: 'It still beeps. A missing drive gives a message on the screen, not beeps.' }, clue: 'far', cost: 2 },
    ], lesson: { ar: 'الصفارات رسالة من BIOS قبل ما الشاشة تشتغل. اقراها الأول، وبعدين جرّب قطعة واحدة كل مرة.', en: 'Beeps are a message from the BIOS before the screen works. Read them first, then change one part at a time.' },
  },
  {
    id: 'hot', sign: { ar: 'الجهاز بيشتغل كويس، وبعد عشر دقايق شغل تقيل بيفصل لوحده.', en: 'It works well, and after ten minutes of heavy work it turns itself off.' }, cause: 'heat',
    causes: [{ id: 'heat', ar: 'المعالج بيسخن: التبريد', en: 'The processor overheats: its cooling' }, { id: 'virus', ar: 'فيروس', en: 'A virus' }, { id: 'disk', ar: 'وحدة التخزين مليانة', en: 'A full drive' }],
    looks: [
      { id: 'temp', ar: 'شوف حرارة المعالج من BIOS أو برنامج قياس', en: 'Read the processor’s temperature', finds: { ar: 'وصلت ٩٨ درجة قبل ما يفصل بثواني.', en: 'It reaches 98 °C seconds before it turns off.' }, clue: 'near', cost: 1 },
      { id: 'space', ar: 'شوف المساحة الفاضية', en: 'Look at the free space', finds: { ar: 'فاضي ٢٠٠ جيجا. وقرص مليان بيبطّأ، مش بيفصل.', en: '200 GB are free. And a full drive slows a computer, it does not turn it off.' }, clue: 'far', cost: 1 },
      { id: 'fan', ar: 'افتح العلبة وشوف مروحة المعالج', en: 'Open the case and look at the processor’s fan', finds: { ar: 'المروحة مليانة تراب وواقفة تقريبًا.', en: 'The fan is full of dust and hardly turns.' }, clue: 'found', cost: 2 },
      { id: 'scan', ar: 'اعمل فحص فيروسات كامل', en: 'Run a full virus scan', finds: { ar: 'مفيش حاجة، والجهاز فصل أثناء الفحص.', en: 'Nothing is found, and the computer turns off during the scan.' }, clue: 'far', cost: 2 },
    ], lesson: { ar: 'فصل مفاجئ مع الشغل التقيل غالبًا حماية من السخونة. القياس الأول بيوفّر عليك تغيير قطع سليمة.', en: 'Turning off under heavy work is usually protection from heat. Measuring first saves you from replacing good parts.' },
  },
  {
    id: 'nodisk', sign: { ar: 'الشاشة بتكتب No bootable device found.', en: 'The screen says No bootable device found.' }, cause: 'cable',
    causes: [{ id: 'cable', ar: 'كابل وحدة التخزين مفصول', en: 'The cable of the drive is loose' }, { id: 'gpu', ar: 'كارت الشاشة', en: 'The graphics card' }, { id: 'ram', ar: 'الرامات', en: 'The memory' }],
    looks: [
      { id: 'usb', ar: 'شيل أي فلاشة وأعد التشغيل', en: 'Remove any USB stick and restart', finds: { ar: 'نفس الرسالة.', en: 'The same message.' }, clue: 'far', cost: 1 },
      { id: 'bios', ar: 'ادخل BIOS وشوف القرص ظاهر ولا لأ', en: 'Enter the BIOS and see whether the drive is listed', finds: { ar: 'القرص مش ظاهر خالص، فالمشكلة قبل Windows.', en: 'It is not listed at all, so the trouble comes before Windows.' }, clue: 'near', cost: 1 },
      { id: 'cable', ar: 'ركّب كابل البيانات والكهربا للقرص من تاني', en: 'Refit the data and power cables of the drive', finds: { ar: 'كابل SATA كان نص مفصول. القرص ظهر وWindows فتح.', en: 'The SATA cable was half out. The drive appears and Windows starts.' }, clue: 'found', cost: 2 },
      { id: 'windows', ar: 'نزّل Windows من جديد', en: 'Install Windows again', finds: { ar: 'برنامج التثبيت نفسه مش لاقي قرص ينزّل عليه.', en: 'The installer itself finds no drive to install on.' }, clue: 'far', cost: 3 },
    ], lesson: { ar: 'اسأل BIOS: شايف القرص؟ لو لأ، المشكلة كابل أو قرص. لو آه، المشكلة في ترتيب الإقلاع أو Windows.', en: 'Ask the BIOS whether it sees the drive. If not, it is a cable or the drive. If it does, it is the boot order or Windows.' },
  },
];
