import type { ComponentType } from 'react';
import type { SketchName } from '@/ui/sketch';
import type { ThingName } from '@/ui/things';

export type Field = 'kab' | 'linux' | 'access' | 'wan' | 'micro' | 'office' | 'switching' | 'processors' | 'computer' | 'basic' | 'windows' | 'databases' | 'reports';
/** What someone does in it: follows it, changes it, or works something out. */
export type Kind = 'see' | 'do' | 'solve';
export interface Sim {
  id: string;
  kind: Kind;
  /** The same state can also be looked at as an object in space. */
  solid?: true;
  /** The simulation that is best seen before this one. It locks nothing. */
  after?: string;
  field: Field;
  /** The drawing that does what the simulation is about: tiles that slide into a tree, rows that fall through a sieve. */
  sketch: SketchName;
  title: [ar: string, en: string];
  about: [ar: string, en: string];
  minutes: number;
  /** Names of the ideas it shows, as subjects call them, to lead from a concept to it and back. */
  shows: string[];
  load: () => Promise<{ default: ComponentType }>;
}
const from = <K extends string>(file: () => Promise<Record<K, ComponentType>>, name: K) => () => file().then((m) => ({ default: m[name] }));
const switching = () => import('./sims/switching');
const processors = () => import('./sims/processors');
const computer = () => import('./sims/computer');
const windows = () => import('./sims/windows-lab');
const databases = () => import('./sims/databases');

/** Each subject that has labs, by the name that the server calls it. The first six are taught this term. An older one shows its labs to whoever has it, or is offered it. */
export interface Shelf { id: Field; slug: string; title: [ar: string, en: string]; thing: ThingName; old?: true }

export const FIELDS: Shelf[] = [
  { id: 'kab', slug: 'kab', title: ['كاب KAB', 'KAB, know about business'], thing: 'notebook' }, { id: 'linux', slug: 'linux', title: ['نظم تشغيل Linux', 'Linux'], thing: 'system' },
  { id: 'access', slug: 'advanced-databases', title: ['قواعد بيانات متقدمة', 'Advanced databases'], thing: 'database' }, { id: 'wan', slug: 'wan', title: ['شبكات متسعة WAN', 'Wide area networks'], thing: 'switch' },
  { id: 'micro', slug: 'applied-labs', title: ['معامل تطبيقية', 'Applied labs'], thing: 'processor' }, { id: 'office', slug: 'office-apps', title: ['تطبيقات مكتبية وإنترنت', 'Office and internet'], thing: 'report' },
  { id: 'switching', slug: 'switching', title: ['Switching', 'Switching'], thing: 'switch', old: true }, { id: 'processors', slug: 'processors', title: ['المعالجات', 'Processors'], thing: 'processor', old: true },
  { id: 'computer', slug: 'computer-services', title: ['خدمات الحاسب', 'Computer services'], thing: 'computer', old: true }, { id: 'basic', slug: 'visual-basic', title: ['Visual Basic', 'Visual Basic'], thing: 'events', old: true },
  { id: 'windows', slug: 'windows', title: ['Windows', 'Windows'], thing: 'system', old: true }, { id: 'databases', slug: 'databases', title: ['قواعد البيانات', 'Databases'], thing: 'database', old: true },
  { id: 'reports', slug: 'technical-reports', title: ['التقارير الفنية', 'Technical reports'], thing: 'report', old: true },
];
/** The shelves that somebody sees, by the subjects that the server lists for them. Until it has answered, they are those of this term. */
export const fieldsFor = (slugs: readonly string[]): Shelf[] => FIELDS.filter((f) => !f.old || slugs.includes(f.slug));

/** Every simulation, by the name a lesson calls it. Each is fetched when it is first opened. */
export const SIMS: Sim[] = [
  { id: 'workshop', kind: 'do', field: 'kab', sketch: 'basket', title: ['الورشة بتقف فين؟', 'Where does the workshop stop?'], about: ['قفل معرفة أو مهارة أو سمة، وشوف المشروع هيقف عند إيه.', 'Take away knowledge, skills or traits, and see what stops the business.'], minutes: 4, shows: ['لو ناقصه واحدة من التلاتة', 'المعرفة والمهارات والسمات'], load: from(() => import('./sims/workshop'), 'Workshop') },
  { id: 'shell-tree', kind: 'do', field: 'linux', sketch: 'rail', title: ['ابني الشجرة بالأوامر', 'Build the tree with commands'], about: ['اكتب mkdir وcd وcat، والمجلدات تتبني قدامك.', 'Run mkdir, cd and cat, and watch the folders grow.'], minutes: 4, shows: ['mkdir', 'touch', 'pwd', 'قواعد كتابة الأوامر'], load: from(() => import('./sims/shell-tree'), 'ShellTree') },
  { id: 'macro-run', kind: 'do', field: 'access', sketch: 'query', title: ['الماكرو سطر بسطر', 'A macro, row by row'], about: ['غيّر الشرط والترتيب، وشوف أنهي صف هيتنفذ.', 'Change the condition and the order, and see which rows run.'], minutes: 3, shows: ['الشرط في الماكرو', 'تشغيل الماكرو', 'تعقب أخطاء الماكرو', 'إجراءات النافذة والرسائل والسجلات'], load: from(() => import('./sims/macro-run'), 'MacroRun') },
  { id: 'serial-line', kind: 'solve', field: 'wan', sketch: 'router', title: ['شغّل الخط', 'Bring the line up'], about: ['راوترين بينهم غلطة. لاقيها من تحت لفوق، طبقة طبقة.', 'Two routers and a fault between them. Find it from the bottom up, layer by layer.'], minutes: 4, shows: ['وفي أنهي طبقة', 'إعداد PPP', 'clock rate'], load: from(() => import('./sims/serial-line'), 'SerialLine') },
  { id: 'port-b', kind: 'do', field: 'micro', sketch: 'plot', title: ['لوحة الـ 8 ليدات', 'A board of 8 LEDs'], about: ['اقلب بتات TRISB وPORTB، والليد ينوّر أو يطفي.', 'Flip the bits of TRISB and PORTB, and the LEDs light or go out.'], minutes: 4, shows: ['الأطراف والمنافذ', 'توصيل الليد'], load: from(() => import('./sims/port-b'), 'PortB') },
  { id: 'formula-table', kind: 'do', field: 'office', sketch: 'terrain', title: ['سؤال الجدول', 'The formula table'], about: ['غيّر الدالة أو النقطتين، وشوف أنهي خلايا بتدخل الحساب.', 'Change the function or the colon, and see which cells count.'], minutes: 4, shows: ['دوال SUM', 'النقطتين والفاصلة المنقوطة', 'دالة الشرط IF', 'الصيغة وترتيب الحساب'], load: from(() => import('./sims/formula-table'), 'FormulaTable') },
  { id: 'mac-learning', kind: 'do', field: 'switching', sketch: 'patch', title: ['السويتش بيتعلّم', 'A switch learning'], about: ['ابعت إطارات وشوف جدول MAC بيتملي.', 'Send frames and watch the MAC table fill.'], minutes: 4, shows: ['mac', 'جدول mac', 'السويتش', 'switch', 'flooding', 'الإغراق'], load: from(switching, 'MacLearning') },
  { id: 'frame', kind: 'see', field: 'switching', sketch: 'stack', title: ['جوه الإطار', 'Inside a frame'], about: ['كل حقل وحجمه، ووسم 802.1Q بيغيّر إيه.', 'Each field and its size, and what an 802.1Q tag changes.'], minutes: 5, shows: ['frame', 'الإطار', 'ethernet', 'fcs', '802.1q', 'trunk', 'منفذ trunk'], load: from(switching, 'FrameAnatomy') },
  { id: 'vlan', kind: 'do', after: 'mac-learning', field: 'switching', sketch: 'relay', title: ['بث جوه VLAN', 'A broadcast in a VLAN'], about: ['مين بيسمع البث، ومين لأ.', 'Who hears a broadcast, and who does not.'], minutes: 3, shows: ['vlan', 'الشبكة الافتراضية', 'broadcast', 'منفذ access'], load: from(switching, 'VlanBroadcast') },
  { id: 'stp', kind: 'do', after: 'topology', field: 'switching', sketch: 'settle', title: ['شجرة الامتداد STP', 'Spanning tree'], about: ['غيّر الأولويات واقطع كابل، والشجرة تتبني من جديد.', 'Change priorities, cut a cable, and the tree is built again.'], minutes: 5, shows: ['stp', 'شجرة الامتداد', 'بروتوكول شجرة الامتداد', 'root bridge', 'أدوار المنافذ'], load: from(switching, 'SpanningTree') },
  { id: 'port-states', kind: 'see', after: 'stp', field: 'switching', sketch: 'padlock', title: ['حالات المنفذ', 'Port states'], about: ['من لحظة تركيب الكابل لحد ما البيانات تعدّي.', 'From plugging in a cable until data passes.'], minutes: 3, shows: ['port states', 'حالات المنفذ', 'portfast', 'listening', 'learning', 'forwarding'], load: from(switching, 'PortLife') },
  { id: 'topology', kind: 'do', solid: true, after: 'mac-learning', field: 'switching', sketch: 'hub', title: ['شبكة توصّلها بنفسك', 'A network to wire'], about: ['تلات سويتشات، وصّلهم زي ما تحب، وشوف الحلقة بتعمل إيه.', 'Three switches to connect as you like. See what a ring does.'], minutes: 6, shows: ['topology', 'loop', 'الحلقة', 'عاصفة البث', 'broadcast storm'], load: () => import('./sims/topology').then((m) => ({ default: m.Topology })) },
  { id: 'cpu-cycle', kind: 'see', field: 'processors', sketch: 'turntable', title: ['دورة التعليمة', 'The instruction cycle'], about: ['جلب، فك شفرة، تنفيذ.', 'Fetch, decode, execute.'], minutes: 3, shows: ['دورة التعليمة', 'instruction cycle', 'fetch', 'pc', 'program counter'], load: from(processors, 'CpuCycle') },
  { id: 'cpu-lab', kind: 'do', solid: true, after: 'cpu-cycle', field: 'processors', sketch: 'keyboard', title: ['معالج تبرمجه بنفسك', 'A processor to program'], about: ['اكتب تعليمات وشوف المسجلات وALU والنواقل التلاتة.', 'Write instructions and watch the registers, the ALU and the three buses.'], minutes: 10, shows: ['alu', 'cu', 'registers', 'المسجلات', 'وحدة التحكم', 'وحدة الحساب والمنطق', 'bus', 'النواقل', 'data bus', 'address bus', 'control bus', 'cpu', 'المعالج'], load: from(processors, 'CpuLab') },
  { id: 'chip-layers', kind: 'see', solid: true, field: 'processors', sketch: 'exploded', title: ['المعالج من جوه', 'Inside a processor'], about: ['أربع طبقات، وست وحدات على الشريحة. فكّه وشوف كل واحدة بتعمل إيه.', 'Four layers and six units on the die. Take it apart and see what each one does.'], minutes: 5, shows: ['cache', 'الكاش', 'clock', 'الساعة', 'cu', 'alu', 'مكونات المعالج', 'socket', 'cores'], load: () => import('./sims/chip').then((m) => ({ default: m.ChipLayers })) },
  { id: 'inside-computer', kind: 'see', solid: true, field: 'computer', sketch: 'laptop', title: ['جوه الكمبيوتر', 'Inside the computer'], about: ['ست قطع، وظيفتها، وعلامة عطلها.', 'Six parts, their jobs, and the sign each leaves when it fails.'], minutes: 5, shows: ['motherboard', 'اللوحة الأم', 'ram', 'psu', 'storage', 'مزوّد الطاقة'], load: () => import('./sims/inside-computer').then((m) => ({ default: m.InsideComputer })) },
  { id: 'assembly', kind: 'do', solid: true, after: 'inside-computer', field: 'computer', sketch: 'phone', title: ['ركّب كمبيوتر', 'Put a computer together'], about: ['ركّب بأي ترتيب ينفع، ودوس الزرار في أي وقت.', 'In any order that works. Press the button whenever you like.'], minutes: 6, shows: ['pc assembly', 'تجميع', 'cpu', 'cooler', 'gpu', 'تركيب'], load: from(computer, 'Assembly') },
  { id: 'faults', kind: 'solve', after: 'assembly', field: 'computer', sketch: 'plug', title: ['الجهاز فيه إيه؟', 'What is wrong with it?'], about: ['أربع أعطال، والأسهل الأول.', 'Four faults, and the easy checks first.'], minutes: 7, shows: ['troubleshooting', 'تشخيص الأعطال', 'صيانة', 'الأعطال', 'beep'], load: from(computer, 'FaultFinder') },
  { id: 'vb-lab', kind: 'do', field: 'basic', sketch: 'terminal', title: ['برنامج سطر بسطر', 'A program, line by line'], about: ['متغيرات وشروط وحلقات وفورم، ونقط توقف تلاقي بيها الغلطة.', 'Variables, conditions, loops and a form, with breakpoints to find a mistake.'], minutes: 10, shows: ['variables', 'المتغيرات', 'if', 'الشروط', 'for', 'الحلقات', 'loop', 'events', 'الأحداث', 'debugging', 'visual basic', 'أنواع البيانات'], load: () => import('./sims/vb-lab').then((m) => ({ default: m.VbLab })) },
  { id: 'paths', kind: 'do', field: 'windows', sketch: 'drawer', title: ['المسار كلمة كلمة', 'A path, word by word'], about: ['مطلق ونسبي، ونقطتين معناهم إيه.', 'Absolute and relative, and what two dots mean.'], minutes: 4, shows: ['file system', 'نظام الملفات', 'path', 'المسار', 'folder', 'ntfs'], load: from(windows, 'PathWalk') },
  { id: 'processes', kind: 'do', field: 'windows', sketch: 'elevator', title: ['كذا برنامج ومعالج واحد', 'Several programs, one processor'], about: ['الأدوار، والطابور، ومين يخلص الأول.', 'Turns, the line, and who finishes first.'], minutes: 4, shows: ['process', 'العمليات', 'task manager', 'مدير المهام', 'scheduling'], load: from(windows, 'Processes') },
  { id: 'permissions', kind: 'do', after: 'paths', field: 'windows', sketch: 'lockers', title: ['مين مسموح له بإيه؟', 'Who may do what?'], about: ['سماح ومنع، مباشر وموروث، ومشاركة على الشبكة.', 'Allow and deny, direct and inherited, and a share.'], minutes: 5, shows: ['permissions', 'الصلاحيات', 'ntfs', 'المستخدمون', 'user account'], load: from(windows, 'Permissions') },
  { id: 'sql-lab', kind: 'do', field: 'databases', sketch: 'sieve', title: ['استعلام خطوة بخطوة', 'A query, step by step'], about: ['اكتب SELECT وشوف الجدول بعد كل جزء.', 'Write a SELECT and see the table after each part.'], minutes: 8, shows: ['sql', 'select', 'where', 'group by', 'الاستعلام', 'having', 'null'], load: from(databases, 'SqlLab') },
  { id: 'sql-join', kind: 'see', after: 'sql-lab', field: 'databases', sketch: 'branches', title: ['JOIN صف صف', 'JOIN, row by row'], about: ['مين بيدخل النتيجة، ومين بياخد NULL.', 'Who enters the result, and who gets NULL.'], minutes: 3, shows: ['join', 'الربط', 'inner join', 'left join'], load: from(databases, 'SqlJoin') },
  { id: 'erd', kind: 'do', field: 'databases', sketch: 'rebuild', title: ['من الرسم للجداول', 'From a drawing to tables'], about: ['1:1 و\u20661:N\u2069 و\u2066N:M\u2069، والمفتاح الأجنبي بيروح فين.', '1:1, 1:N and N:M, and where the foreign key goes.'], minutes: 4, shows: ['erd', 'العلاقات', 'relations', 'primary key', 'foreign key', 'المفتاح الأساسي', 'المفتاح الأجنبي', 'الكيان'], load: from(databases, 'ErdLab') },
  { id: 'normal-forms', kind: 'see', after: 'erd', field: 'databases', sketch: 'format', title: ['التطبيع لحد 3NF', 'Normalisation, up to 3NF'], about: ['جدول بيكرر نفسه، بيتفكك قدامك.', 'A table that repeats itself, taken apart before your eyes.'], minutes: 5, shows: ['normalization', 'التطبيع', '1nf', '2nf', '3nf'], load: from(databases, 'NormalForms') },
  { id: 'transactions', kind: 'see', after: 'sql-lab', field: 'databases', sketch: 'vault', title: ['معاملتين في نفس الوقت', 'Two transactions at once'], about: ['COMMIT وROLLBACK، ولو العزل مقفول يحصل إيه.', 'COMMIT, ROLLBACK, and what happens without isolation.'], minutes: 5, shows: ['transactions', 'المعاملات', 'acid', 'commit', 'rollback', 'lock'], load: from(databases, 'TwoSessions') },
  { id: 'report-parts', kind: 'solve', field: 'reports', sketch: 'cabinet', title: ['كل جملة مكانها فين؟', 'Where does each sentence belong?'], about: ['سبع جمل من تقرير واحد، ومعاهم السبب.', 'Seven sentences of one report, with the reasons.'], minutes: 4, shows: ['أجزاء التقرير', 'النتائج والمناقشة', 'الملخص', 'report', 'توثيق المراجع'], load: () => import('./sims/reports').then((m) => ({ default: m.ReportParts })) },
];
export const simOf = (id: string): Sim | undefined => SIMS.find((s) => s.id === id);

const plain = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
const SIGN = /[\p{L}\p{N}]/u;
/** Whether a name stands in a text as a whole, so "VLAN" does not bring "LAN". An expression for each name would say the same, and building 140 of them kept a slow phone busy for 0.4 s. */
function stands(want: string, text: string): boolean {
  for (let i = text.indexOf(want); i >= 0; i = text.indexOf(want, i + 1)) if (!SIGN.test(text.charAt(i - 1)) && !SIGN.test(text.charAt(i + want.length))) return true;
  return false;
}
/** Names of this term's ideas with the name of an older one inside: Frame Relay is no Ethernet frame, and a VPN is no VLAN. */
const ELSEWHERE = ['frame relay', 'الشبكة الافتراضية الخاصة', 'clock rate', 'dlci', 'حالة المسار', 'risc', 'دالة الشرط'].map(plain);
const older = new Set(FIELDS.filter((f) => f.old).map((f) => f.id));
const wanted = new WeakMap<Sim, string[]>();
/** Whether a simulation shows this idea. */
export function showsIdea(sim: Sim, title: string): boolean {
  let names = wanted.get(sim);
  if (!names) wanted.set(sim, names = sim.shows.map(plain));
  const text = plain(title);
  if (older.has(sim.field) && ELSEWHERE.some((name) => stands(name, text))) return false;
  return names.some((name) => stands(name, text));
}
export const simsFor = (title: string): Sim[] => SIMS.filter((s) => showsIdea(s, title));
