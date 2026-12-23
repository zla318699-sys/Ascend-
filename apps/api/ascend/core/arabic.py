"""Arabic text utilities used by search, grading and extraction. No external service."""

from __future__ import annotations

import re
import unicodedata
from functools import lru_cache

_MARKS = re.compile(
    r"[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]"
)
_LETTERS = str.maketrans(
    {
        "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي", "ک": "ك", "ی": "ي", "گ": "ك",
        **{chr(0x0660 + i): str(i) for i in range(10)},
        **{chr(0x06F0 + i): str(i) for i in range(10)},
    }
)  # fmt: skip
_WORD = re.compile(r"[a-z]+[a-z0-9]*(?:[._/+#-][a-z0-9]+)*|\d+(?:[.,:/]\d+)*[a-z]*|[\u0621-\u064a]+")
_SPACE = re.compile(r"\s+")
# "1. First" is a list number, "the value is 300. Then" ends a sentence.
_SENTENCE = re.compile(r"(?<=[.!?؟])(?<!^\d\.)(?<!\s\d\.)(?<!\s\d\d\.)\s+|\n{2,}")

STOPWORDS = frozenset(
    """
    في من علي الي عن مع هو هي هم هن انا انت نحن هذا هذه ذلك تلك الذي التي الذين كان كانت يكون تكون ان انه انها لان لكن او
    ثم قد كل بعض غير بين عند عندما اذا لو كما حتي ايضا اي ما ماذا كيف متي اين لم لن لا ليس به بها له لها فيه فيها منه منها
    عليه عليها اليه اليها هنا هناك بعد قبل خلال حول ضد فقط جدا مثل وهو وهي ولا فان وان يتم تم ده دي اللي عشان بس كمان
    بتاع بتاعه علشان لما احنا دول كده زي فيه مش يعني هل اذكر عرف اشرح وضح اكتب
    the a an of to in on at for and or is are was were be been it its this that these those with by from as which who what
    how when where why do does did can could will would may might must not no than then so if into about each
    """.split()  # noqa: SIM905
)
_PREFIXES = ("وبال", "فبال", "وكال", "ولل", "وال", "بال", "كال", "فال", "لل", "ال", "و", "ف", "ب", "ك", "ل")
_SUFFIXES = (
    "اتها",
    "اتهم",
    "ياتها",
    "تهما",
    "ات",
    "ان",
    "ون",
    "ين",
    "ها",
    "هم",
    "هن",
    "نا",
    "كم",
    "يه",
    "ته",
    "ه",
    "ي",
)
_NEGATION = re.compile(
    r"(?<!\S)(?:لا|لم|لن|ليس|ليست|غير|مش|مو|بدون|عدم|ممنوع|مفيش|ما|not|no|never|without|cannot|isn't|doesn't)(?!\S)"
)
_MA_SH = re.compile(r"(?<!\S)(?:ما\S+|م[\u0621-\u064a]{3,})ش(?!\S)")


@lru_cache(maxsize=20_000)
def normalize(text: str) -> str:
    """One spelling for comparison: no diacritics, unified letters, ASCII digits, single spaces."""
    text = unicodedata.normalize("NFKC", text)
    text = _MARKS.sub("", text).translate(_LETTERS).lower()
    text = re.sub(r"[^\w\s.\-/+#:%]", " ", text)
    text = re.sub(r"(?<!\w)[.\-/+#:%]+|[.\-/+:]+(?!\w)", " ", text)
    return _SPACE.sub(" ", text).strip()


def digits(text: str) -> str:
    """Arabic-Indic digits and separators as ASCII, everything else untouched."""
    return text.translate(_LETTERS).replace("٫", ".").replace("٬", ",").replace("−", "-")


def words(text: str) -> list[str]:
    return _WORD.findall(normalize(text))


@lru_cache(maxsize=50_000)
def stem(word: str) -> str:
    """Light stemmer: removes common attached particles and endings, never the root."""
    token = normalize(word)
    if not token or not ("\u0621" <= token[0] <= "\u064a"):
        return token[:-1] if len(token) > 4 and token.endswith("s") and not token.endswith("ss") else token
    for prefix in _PREFIXES:
        keep = 3 if len(prefix) > 1 else 4
        if token.startswith(prefix) and len(token) - len(prefix) >= keep:
            token = token[len(prefix) :]
            break
    for suffix in _SUFFIXES:
        if token.endswith(suffix) and len(token) - len(suffix) >= 3:
            token = token[: -len(suffix)]
            break
    return token


def keywords(text: str) -> list[str]:
    """Stems of the words that carry meaning, in order, with repeats."""
    return [stem(w) for w in words(text) if w not in STOPWORDS and (len(w) > 1 or w.isdigit())]


def sentences(text: str) -> list[str]:
    parts = (_SPACE.sub(" ", p).strip() for p in _SENTENCE.split(text.replace("\r", "")))
    return [p for p in parts if p]


def has_negation(text: str) -> bool:
    plain = normalize(text)
    return bool(_NEGATION.search(plain) or _MA_SH.search(plain))


def negated_words(text: str) -> list[str]:
    """The words a negation applies to: the next word, or the verb inside ما...ش."""
    tokens = normalize(text).split()
    result = []
    for i, token in enumerate(tokens):
        if _NEGATION.fullmatch(token):
            result += tokens[i + 1 : i + 2]
        elif _MA_SH.fullmatch(token):
            result += [token, token.removeprefix("ما").removeprefix("م")[:-1]]
    return result


def distance(a: str, b: str) -> int:
    if len(a) < len(b):
        a, b = b, a
    previous = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        current = [i]
        for j, cb in enumerate(b, 1):
            current.append(min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (ca != cb)))
        previous = current
    return previous[-1]


def ratio(a: str, b: str) -> float:
    """1.0 for the same text, 0.0 for nothing in common."""
    a, b = normalize(a), normalize(b)
    longest = max(len(a), len(b))
    return 1.0 if longest == 0 else 1 - distance(a, b) / longest


def alike(a: str, b: str, at_least: float) -> bool:
    """`ratio(a, b) >= at_least`, without comparing texts whose lengths already rule it out."""
    a, b = normalize(a), normalize(b)
    longest, shortest = max(len(a), len(b)), min(len(a), len(b))
    if longest and shortest / longest < at_least:
        return False
    return ratio(a, b) >= at_least


def overlap(a: str, b: str) -> float:
    """Share of the meaningful words of `a` that also appear in `b`."""
    left, right = set(keywords(a)), set(keywords(b))
    return len(left & right) / len(left) if left else 0.0


# Egyptian words and borrowed terms (normalised), mapped to the wording and spelling study books use.
_DIALECT = {
    "ازاي": "كيف", "ايه": "ما", "اللي": "الذي", "عايز": "أريد", "عاوز": "أريد", "عايزه": "أريد", "عاوزه": "أريد", "ليه": "لماذا",
    "امتي": "متى", "فين": "أين", "مين": "من", "عشان": "لكي", "علشان": "لكي", "جوه": "داخل", "بره": "خارج", "جنب": "بجانب",
    "دلوقتي": "الآن", "لسه": "ما زال", "برضه": "أيضًا", "كمان": "أيضًا", "بس": "فقط", "كده": "هكذا", "زي": "مثل", "مش": "ليس",
    "مفيش": "لا يوجد", "بتاع": "الخاص بـ", "بتاعت": "الخاصة بـ", "ده": "هذا", "دي": "هذه", "دول": "هؤلاء", "لما": "عندما",
    "حته": "جزء", "حتت": "أجزاء", "لحتت": "إلى أجزاء", "حاجه": "شيء", "حاجات": "أشياء", "شغل": "عمل", "الشغل": "العمل",
    "ادوس": "أضغط", "دوس": "اضغط", "زرار": "زر", "الزرار": "الزر", "يلف": "يدور", "تلف": "تدور", "بيلف": "يدور", "بتلف": "تدور",
    "دايره": "حلقة", "ورقه": "مستند", "اجيب": "أستخرج", "هات": "استخرج", "احط": "أضع", "اشيل": "أحذف", "بيحصل": "يحدث",
    "بيشغل": "ينفّذ", "يشغل": "ينفّذ", "الداتا": "البيانات", "داتا": "بيانات", "الكمبيوتر": "الحاسب", "كمبيوتر": "حاسب",
    "الرامات": "الذاكرة", "الرام": "الذاكرة", "البروسيسور": "المعالج", "الويندوز": "ويندوز", "الهارد": "القرص الصلب",
    "السيرفر": "الخادم", "سيرفر": "خادم", "الراوتر": "الموجه", "راوتر": "موجه", "اليوزر": "المستخدم", "الباسورد": "كلمة المرور",
    "الفايل": "الملف", "فايل": "ملف", "الايرور": "الخطأ", "ايرور": "خطأ", "الفورم": "النموذج",
}  # fmt: skip
_PRESENT = re.compile(r"^ب(?=[يتن][\u0621-\u064a]{3})(?!\S*(?:ات|اء|ة|ه|ية|ان)$)")


def bridge_dialect(text: str) -> str:
    """A question as a book would phrase it. Used for searching, never shown to the learner.

    Only spoken words change. The rest keeps its spelling, which matters to the
    meaning model.
    """
    result = []
    for token in text.split():
        core = token.strip(".,،؛:؟?!\"'()")
        mapped = _DIALECT.get(normalize(core))
        if mapped is not None:
            token = token.replace(core, mapped)
        elif normalize(core) not in STOPWORDS:
            token = _PRESENT.sub("", token)
        result.append(token)
    return " ".join(result)
