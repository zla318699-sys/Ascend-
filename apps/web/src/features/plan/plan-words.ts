import { words } from '@/i18n/words';

export const planWords = words({
  days: 'أيام الأسبوع', noExam: 'مفيش امتحان متسجّل لسه.', free: 'متاح {time}', planned: 'متخطط {time}', left: 'فاضل {time}', full: 'مفيش وقت فاضل', off: 'مفيش وقت مذاكرة', nothing: 'مفيش حاجة متخططة', outside: '{time} منهم برّه مواعيدك', done: 'خلصت {time}',
  more: '+{count}', emptyDay: 'اليوم ده فاضي في الخطة.', offDay: 'اليوم ده من غير وقت مذاكرة، ومش هنحط فيه حاجة.', ready: 'مدى استعدادك', focusKept: 'الوقت بيتقاس على السيرفر، فلو قفلت الصفحة مش هيضيع.', focusOpen: 'افتح وضع التركيز',
  // What was missed.
  behind: { one: 'فاتتك جلسة واحدة', two: 'فاتتك جلستين', few: 'فاتتك {count} جلسات', many: 'فاتتك {count} جلسة', other: 'فاتتك {count} جلسة' },
  offerHint: 'ما ضاعتش. ده اقتراحنا، ومفيش حاجة هتتحرك غير لما توافق.', was: 'كانت {when}', to: 'تبقى {when}', onDay: { one: 'جلسة واحدة {day}', two: 'جلستين {day}', few: '{count} جلسات {day}', many: '{count} جلسة {day}', other: '{count} جلسة {day}' },
  whyFree: 'أول وقت فاضي يكفيها', whyExam: 'أول وقت يكفيها قبل {exam}', dayAfter: 'اليوم يبقى متخطط فيه {planned} من {free}', include: 'انقل {title}', other: 'وقت تاني', rest: { one: 'وكمان واحدة', two: 'وكمان اتنين', few: 'وكمان {count}', many: 'وكمان {count}', other: 'وكمان {count}' }, gone: { one: 'جلسة من اليوم ده فاتت، واقتراحها فوق.', two: 'جلستين من اليوم ده فاتوا، واقتراحهم فوق.', few: '{count} جلسات من اليوم ده فاتت، واقتراحها فوق.', many: '{count} جلسة من اليوم ده فاتت، واقتراحها فوق.', other: '{count} جلسة من اليوم ده فاتت، واقتراحها فوق.' },
  covered: { one: 'المراجعة اللي فاتت داخلة في المراجعة الجاية.', two: 'مراجعتين فايتين داخلين في المراجعة الجاية.', few: '{count} مراجعات فايتة داخلة في المراجعة الجاية.', many: '{count} مراجعة فايتة داخلة في المراجعة الجاية.', other: '{count} مراجعة فايتة داخلة في المراجعة الجاية.' },
  noPlace: 'مالهاش وقت يكفيها في الأسبوعين الجايين:', noPlaceExam: 'مالهاش وقت يكفيها قبل الامتحان:',
  accept: { one: 'انقل الجلسة', two: 'انقل الجلستين', few: 'انقل الـ{count} جلسات', many: 'انقل الـ{count} جلسة', other: 'انقل الـ{count} جلسة' }, tidy: 'تمام، شيل الفايتة', later: 'مش دلوقتي', show: 'شوف الاقتراح',
  moved: { zero: 'اتظبطت', one: 'اتنقلت جلسة واحدة', two: 'اتنقلت جلستين', few: 'اتنقلت {count} جلسات', many: 'اتنقلت {count} جلسة', other: 'اتنقلت {count} جلسة' }, undo: 'رجّع', back: 'رجعت زي ما كانت.',
  // One block.
  fits: 'أوقات فاضية تكفيها', outsideHours: 'الوقت ده برّه مواعيد مذاكرتك. ينفع، بس اليوم هيزيد عن اللي حطيته.', movedTo: 'اتنقلت لـ {when}، ومش هنحركها من مكانها.', skipped: 'عدّيتها.', finished: 'اتعلّمت إنها خلصت.', removed: 'اتشالت من الخطة.',
}, {
  days: 'The days of the week', noExam: 'No exam is written down yet.', free: '{time} free', planned: '{time} planned', left: '{time} left', full: 'No time left', off: 'No study time', nothing: 'Nothing planned', outside: '{time} of it outside your hours', done: '{time} done',
  more: '+{count}', emptyDay: 'Nothing is planned on this day.', offDay: 'This day has no study time, and nothing will be put into it.', ready: 'How ready you are', focusKept: 'The server keeps the time, so closing the page loses nothing.', focusOpen: 'Open focus mode',
  behind: { one: 'You missed one session', other: 'You missed {count} sessions' },
  offerHint: 'Nothing is lost. This is a suggestion, and nothing moves until you agree.', was: 'Was {when}', to: 'now {when}', onDay: { one: 'One session on {day}', other: '{count} sessions on {day}' },
  whyFree: 'The first free time that is long enough', whyExam: 'The first time that is long enough before {exam}', dayAfter: 'the day would have {planned} planned of {free}', include: 'Move {title}', other: 'Another time', rest: { one: 'And one more', other: 'And {count} more' }, gone: { one: 'One session of this day was missed. See the suggestion above.', other: '{count} sessions of this day were missed. See the suggestion above.' },
  covered: { one: 'The missed review is part of the next one.', other: '{count} missed reviews are part of the next one.' },
  noPlace: 'No free time is long enough in the coming two weeks:', noPlaceExam: 'No free time is long enough before the exam:',
  accept: { one: 'Move the session', other: 'Move the {count} sessions' }, tidy: 'Fine, clear what is past', later: 'Not now', show: 'See the suggestion',
  moved: { zero: 'Done', one: 'Moved one session', other: 'Moved {count} sessions' }, undo: 'Undo', back: 'Back where it was.',
  fits: 'Free times that are long enough', outsideHours: 'This time is outside your study hours. It is allowed, but the day will hold more than you set.', movedTo: 'Moved to {when}, and it will stay there.', skipped: 'Skipped.', finished: 'Marked as done.', removed: 'Taken out of the plan.',
});
