import { words } from '@/i18n/words';

const days = { zero: 'النهارده', one: 'بكرة', two: 'بعد يومين', few: 'بعد {count} أيام', other: 'بعد {count} يوم' };
export const studentWords = words({
  title: 'الطلبة', count: '{count} طالب من {limit}', waiting: 'مستني موافقتك', all: 'كل الطلبة',
  newPhone: '{title}، موبايل جديد', newIs: 'الجديد:', oldIs: 'آخر مرة على القديم:', oldPhone: 'القديم:', same: 'غالبًا نفس الموبايل، والتطبيق اتمسح واتسطّب تاني. اتأكد منه الأول.',
  allow: 'اسمح', refuse: 'ارفض', allowFor: 'اسمح لموبايل {title} الجديد', refuseFor: 'ارفض موبايل {title} الجديد', allowed: 'اتسمحله، والموبايل القديم خرج.', refusedDone: 'اترفض، والموبايل القديم شغال زي ما هو.',
  is: { in: 'شغال', waiting: 'مستني موافقتك', new: 'لسه ما اتفتحش', closed: 'الكود قفل', stopped: 'موقوف' },
  under: { in: 'آخر مرة {when}', waiting: 'طلب موبايل جديد {when}', new: 'الكود بيقفل {when}', closed: 'ما دخلش في 7 أيام. اعمله كود جديد.', stopped: 'وقّفت الكود {when}' }, closesIn: days,
  make: 'اعمل كود لطالب جديد', full: 'العدد كمل. وقّف كود حد عشان تضيف غيره.', none: 'لسه مفيش طلبة', noneHint: 'اعمل كود لكل طالب، وابعتهوله. هيدخل بيه لوحده من غير إيميل.',
  phone: 'الموبايل: {title}', replace: 'اعمل كود بداله', replaceHint: 'لو الكود ضاع أو حد تاني عرفه. القديم بيقف، والتقدم كله يفضل.', stop: 'وقّف الكود', stopTitle: 'توقّف كود {title}؟', stopHint: 'هيخرج من التطبيق حالًا، والكود مش هيفتح تاني. اللي ذاكره هيفضل محفوظ، وتقدر تعمله كود جديد في أي وقت.', stopYes: 'أيوه، وقّفه',
  newTitle: 'كود جديد', newHint: 'لطالب واحد وموبايل واحد', name: 'اسم الطالب', nameHint: 'إنت بس اللي بتشوف الاسم ده.', makeIt: 'اعمل الكود', codeOf: 'كود {title}',
  once: 'هيظهر المرة دي بس، فابعته دلوقتي.', lost: 'لو ضاع، وقّفه واعمل غيره، والتقدم يفضل.', closes: 'لو ما اتفتحش خلال 7 أيام، الكود بيقفل لوحده.',
  copy: 'انسخه', copied: 'اتنسخ', notCopied: 'النسخ ما تمّش. علّم على الكود وانسخه بإيدك.', send: 'ابعته لـ{title}', message: 'الكود بتاعك في ASCEND: {code}\nافتح التطبيق واكتبه. بيفتح على موبايل واحد، وما تديهوش لحد.', another: 'كود لطالب تاني', back: 'ارجع للطلبة',
}, {
  title: 'Learners', count: '{count} of {limit}', waiting: 'Waiting for you', all: 'Everybody',
  newPhone: '{title}, a new phone', newIs: 'New:', oldIs: 'Last on the old one:', oldPhone: 'Old:', same: 'Most likely the same phone, with the app removed and put back. Ask first.',
  allow: 'Allow', refuse: 'Refuse', allowFor: 'Allow the new phone of {title}', refuseFor: 'Refuse the new phone of {title}', allowed: 'Allowed. The old phone is signed out.', refusedDone: 'Refused. The old phone works as before.',
  is: { in: 'In', waiting: 'Waiting for you', new: 'Not opened yet', closed: 'Closed unused', stopped: 'Stopped' },
  under: { in: 'Last here {when}', waiting: 'Asked for a new phone {when}', new: 'The code closes {when}', closed: 'Did not come in within 7 days. Make a new code.', stopped: 'You stopped the code {when}' }, closesIn: { zero: 'today', one: 'tomorrow', other: 'in {count} days' },
  make: 'Make a code for a new learner', full: 'There is no room left. Stop a code to add somebody else.', none: 'No learners yet', noneHint: 'Make a code for each learner and send it. They come in with it alone, without an email.',
  phone: 'Phone: {title}', replace: 'Make another code', replaceHint: 'If the code was lost, or somebody else has it. The old one stops, and all progress stays.', stop: 'Stop the code', stopTitle: 'Stop the code of {title}?', stopHint: 'They are signed out at once, and the code opens nothing any more. What they studied is kept, and you can make them a new code any time.', stopYes: 'Yes, stop it',
  newTitle: 'A new code', newHint: 'For one learner and one phone', name: 'Name of the learner', nameHint: 'Only you see this name.', makeIt: 'Make the code', codeOf: 'Code of {title}',
  once: 'It is shown this once, so send it now.', lost: 'If it is lost, stop it and make another. The progress stays.', closes: 'If it is not opened within 7 days, it closes by itself.',
  copy: 'Copy it', copied: 'Copied', notCopied: 'It was not copied. Select the code and copy it yourself.', send: 'Send it to {title}', message: 'Your code for ASCEND: {code}\nOpen the app and type it. It opens on one phone, so give it to nobody.', another: 'A code for another learner', back: 'Back to the learners',
});
