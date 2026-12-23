"""Words that mean the same, or the opposite, in study answers.

Each line is one meaning: book Arabic, spoken Egyptian and the English term. It
lets a learner answer in their own words. It never adds facts to a text.
"""

from __future__ import annotations

import re
from functools import lru_cache

from .arabic import normalize, stem, words

_SAME = """
يرسل يبعت يبعث يوجه يوصل send forward
يحمل ينقل يشيل يمرر يعدي carry transfer
يربط يوصل يتصل connect link join
وصل جه جاء جاي ورد دخل arrive
يجد يلاقي لقي ملقاش ملقيش يعثر find
يمنع يوقف يحمي prevent stop avoid
يسمح يخلي يتيح يقدر allow
يسجل يحفظ يخزن يكتب save store record
يحذف يمسح يشيل delete remove
ينشئ يعمل يبني create make
يختار ينتخب ينتقي select choose elect
يحسب يعد calculate count
يقرأ يشوف read
يغير يعدل يبدل change edit update modify
يبدأ يشغل يفتح start run open
ينفذ يشغل execute run
يقسم تقسيم قسم اجزاء مجموعات divide split
منفصل مستقل لوحده لوحدها معزول separate isolated
جزء قطعة حتة قسم part piece
حلقة حلقات لوب دوران loop cycle
مسار طريق سكة path route
اقل اصغر ادني اوطي lowest least smallest minimum
اكبر اعلي اقصي highest largest biggest maximum
اكثر اكتر كذا عدة كتير متعدد many several multiple more
واحد واحدة وحيد مفرد one single only
جهاز device machine
منفذ بورت port
اطار فريم frame
سويتش محول switch
راوتر موجه router
شبكة نتورك network
افتراضية فيلان vlan virtual
عنوان ادرس ماك mac address
جدول table
بيانات داتا معلومات data information
بروتوكول protocol
مستخدم يوزر user
خادم سيرفر server
عميل كلاينت client
ملف فايل file
مجلد فولدر folder directory
قرص هارد disk drive
ذاكرة رام ram memory
معالج بروسيسور processor cpu
عملية بروسيس process operation
امر تعليمة instruction command
برنامج تطبيق program application software
نظام سيستم system
صف سجل ريكورد row record
عمود حقل column field
مفتاح key
استعلام كويري query
علاقة ربط relation relationship
متغير variable
دالة function
شرط condition
حدث event
زر زرار button
نموذج فورم form
خطا ايرور عطل مشكلة error fault problem
سبب علة cause reason
حل اصلاح تصليح solution fix repair
سرعة سريع speed fast
حرارة سخونة سخن heat temperature
طاقة كهرباء باور power
شاشة عرض screen display monitor
تقرير ريبورت report
مقدمة introduction
نتيجة نتائج result findings
توصية recommendation
مرجع مصدر reference source
قيمة رقم value number
قديم سابق old previous
جديد حديث new
يحتاج عايز محتاج يتطلب need require
مطلوب مقصود محتاجها محتاجه required target destination
وجهة مقصد هدف destination target
صاحب عنده له لديه ذو has having
يعتمد يستند depend based
يتاكد يتحقق يراجع verify check
يحول يترجم convert translate compile
مؤقت temporary
دائم ثابت permanent fixed static
تلقائي اوتوماتيك لوحده automatic
يدوي بايد manual
"""

_OPPOSITE = """
اقل اصغر ادني / اكبر اعلي اقصي
قبل / بعد
داخل جوه / خارج بره
يمنع يوقف / يسمح يتيح
يزيد يكبر / ينقص يقلل يصغر
يفتح / يغلق يقفل
اسرع / ابطا
مؤقت / دائم
اول / اخير
متطاير / دائم
يرسل يبعت / يستقبل
تلقائي / يدوي
فقط بس واحد واحدة / كل جميع لكل بكل وكل لجميع بجميع
"""


def root(word: str) -> str:
    """The stem without the letters that mark person and tense. For comparing only."""
    token = stem(word)
    while len(token) > 3 and token[0] in "يتنا":
        token = token[1:]
    return token


def _index(lines: str) -> dict[str, frozenset[int]]:
    table: dict[str, set[int]] = {}
    for number, line in enumerate(filter(None, lines.strip().split("\n"))):
        for word in line.split():
            table.setdefault(root(word), set()).add(number)
    return {k: frozenset(v) for k, v in table.items()}


_MEANINGS = _index(_SAME)
_EXCEPT = re.compile(r"(?<!\S)(?:ما\s?عدا|ماعدا|الا|غير|except)(?!\S)")


@lru_cache(maxsize=50_000)
def meanings(token: str) -> frozenset[int]:
    return _MEANINGS.get(token, frozenset())


def _pairs() -> list[tuple[frozenset[str], frozenset[str]]]:
    result = []
    for line in filter(None, _OPPOSITE.strip().split("\n")):
        left, right = line.split("/")
        result.append((frozenset(map(root, left.split())), frozenset(map(root, right.split()))))
    return result


_PAIRS = _pairs()


def opposed(phrase: str, clause: str) -> bool:
    """The clause says the opposite of a word the phrase depends on, and never says the word itself."""
    a, b = {root(w) for w in words(phrase)}, {root(w) for w in words(clause)}
    return any(
        (a & one and not a & other and b & other and not b & one)
        for left, right in _PAIRS
        for one, other in ((left, right), (right, left))
    )


def without_exceptions(text: str) -> str:
    """ "All except the first" is not a negation."""
    return _EXCEPT.sub(" ", normalize(text))
