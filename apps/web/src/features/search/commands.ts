import { useWords, words } from '@/i18n/words';
import type { Entry } from './engine';

/** Places and actions, with the words people use for them. `text` is searched and never shown. */
export const places = words({
  today: { title: 'اليوم', text: 'الرئيسية البداية home today' }, study: { title: 'ذاكر', text: 'درس مذاكرة شرح كمل study lesson' }, studio: { title: 'استوديو التعلّم', text: 'محاكاة تجربة رسم متحرك simulation interactive' }, library: { title: 'المكتبة', text: 'مواد ملفات pdf مذكرة library' }, review: { title: 'المراجعة', text: 'بطاقات كروت مستحق review cards' }, palace: { title: 'قصر الذاكرة', text: 'حفظ اماكن memory palace' },
  exams: { title: 'الامتحانات', text: 'اختبار استعداد جاهز exam readiness' }, mistakes: { title: 'دفتر الأخطاء', text: 'غلط اخطائي mistakes' }, plan: { title: 'الخطة', text: 'جدول مواعيد اسبوع plan schedule' }, focus: { title: 'وضع التركيز', text: 'مؤقت تايمر بومودورو focus timer' }, ask: { title: 'اسأل', text: 'سؤال مدرس tutor ask' }, notes: { title: 'ملاحظاتك', text: 'كتابة نوتة notes' }, insights: { title: 'مستواك', text: 'تحليل احصائيات تقدم progress analytics' }, classes: { title: 'الفصول', text: 'فصل مدرس كود class' },
  settings: { title: 'الشكل', text: 'اعدادات ثيم غرفة ستايل الوان داكن فاتح لغة theme style dark appearance' }, lab: { title: 'معمل الأشكال', text: 'ستايل تصميم style lab' }, studySettings: { title: 'إعدادات المذاكرة', text: 'هدف تذكير مراجعة ايام goal reminders' }, account: { title: 'حسابك', text: 'كلمة السر اجهزة خروج password account devices' }, data: { title: 'بياناتك', text: 'نسخة تصدير مسح export delete' },
  newNote: { title: 'اكتب ملاحظة جديدة', text: 'نوتة جديدة new note' }, newReport: { title: 'ابدأ تقرير فني', text: 'تقرير تقني technical report' }, newExam: { title: 'اعمل امتحان', text: 'امتحان جديد new exam' }, addExam: { title: 'ضيف ميعاد امتحان', text: 'ميعاد موعد تاريخ exam date' }, recovery: { title: 'ابدأ جلسة علاج', text: 'صلح اخطائي recovery' }, practice: { title: 'اتدرّب على أسئلة', text: 'اسئلة تدريب practice questions' },
  dark: { title: 'شغّل الداكن', text: 'ليلي dark mode' }, light: { title: 'شغّل الفاتح', text: 'نهاري light mode' }, quiet: { title: 'الوضع الهادي', text: 'هدوء quiet' }, loud: { title: 'اقفل الوضع الهادي', text: 'quiet off' },
}, {
  today: { title: 'Today', text: 'home start' }, study: { title: 'Study', text: 'lesson learn continue' }, studio: { title: 'Learning Studio', text: 'simulation interactive animation' }, library: { title: 'Library', text: 'subjects files pdf' }, review: { title: 'Review', text: 'cards due flashcards' }, palace: { title: 'Memory palace', text: 'loci places' },
  exams: { title: 'Exams', text: 'test readiness ready' }, mistakes: { title: 'Mistake notebook', text: 'errors wrong' }, plan: { title: 'Plan', text: 'schedule week calendar' }, focus: { title: 'Focus mode', text: 'timer pomodoro' }, ask: { title: 'Ask', text: 'question tutor' }, notes: { title: 'Your notes', text: 'write notebook' }, insights: { title: 'Progress', text: 'analytics statistics mastery' }, classes: { title: 'Classes', text: 'teacher code' },
  settings: { title: 'Appearance', text: 'settings theme room style colours dark light language' }, lab: { title: 'Style Lab', text: 'styles design compare' }, studySettings: { title: 'Study settings', text: 'goal reminders review days' }, account: { title: 'Your account', text: 'password devices sign out' }, data: { title: 'Your data', text: 'export download delete' },
  newNote: { title: 'Write a new note', text: 'create note' }, newReport: { title: 'Start a technical report', text: 'create report' }, newExam: { title: 'Make an exam', text: 'create test' }, addExam: { title: 'Add an exam date', text: 'schedule exam' }, recovery: { title: 'Start a recovery session', text: 'fix mistakes' }, practice: { title: 'Practise questions', text: 'mixed quiz' },
  dark: { title: 'Switch to dark', text: 'night mode' }, light: { title: 'Switch to light', text: 'day mode' }, quiet: { title: 'Quiet mode', text: 'calm no numbers' }, loud: { title: 'Leave quiet mode', text: 'quiet off' },
});
export type PlaceId = keyof typeof places.ar;

export const WHERE: Partial<Record<PlaceId, string>> = {
  today: '/', study: '/study', studio: '/studio', library: '/library', review: '/review', palace: '/review/palace', exams: '/exams', mistakes: '/mistakes', plan: '/plan', focus: '/focus', ask: '/ask', notes: '/notes', insights: '/insights', classes: '/classes',
  settings: '/settings', lab: '/lab', studySettings: '/settings/study', account: '/settings/account', data: '/settings/data', newExam: '/exams?new', addExam: '/plan?add=exam', recovery: '/practice?focus=mistakes', practice: '/practice',
};
/** What each place asks of the person. The rest is open to everyone. */
const LEARN: PlaceId[] = ['study', 'studio', 'review', 'palace', 'exams', 'mistakes', 'plan', 'focus', 'ask', 'notes', 'insights', 'newNote', 'newReport', 'newExam', 'addExam', 'recovery', 'practice'];

export function usePlaceEntries(learns: boolean, dark: boolean, quiet: boolean): Entry[] {
  const say = useWords(places);
  return (Object.keys(places.ar) as PlaceId[])
    .filter((id) => (learns || !LEARN.includes(id)) && id !== (dark ? 'dark' : 'light') && id !== (quiet ? 'quiet' : 'loud'))
    .map((id) => ({ key: `page:${id}`, kind: 'page', id, title: say(`${id}.title`), text: '', words: `${say(`${id}.text`)}`, subject_id: null, lesson_id: null }));
}
